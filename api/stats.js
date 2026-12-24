const { MongoClient } = require('mongodb');

const BASE_VISITS = 1003;
const DB_NAME = 'brewwithjo';
const COLLECTION_NAME = 'stats';
const DOC_ID = 'site_metrics';

const ALLOWED_PRODUCTS = [
  'fermentation-kit',
  'airlock',
  'carboy-fermentation',
  'lalvin-ec-1118'
];

const DEFAULT_PRODUCTS = {
  'fermentation-kit': 0,
  airlock: 0,
  'carboy-fermentation': 0,
  'lalvin-ec-1118': 0
};

function getMongoClient() {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    throw new Error('MONGODB_URI environment variable is not set');
  }

  if (!globalThis._brewwithjoMongoPromise) {
    const client = new MongoClient(uri, {
      maxPoolSize: 5,
      serverSelectionTimeoutMS: 5000
    });
    globalThis._brewwithjoMongoPromise = client.connect();
  }

  return globalThis._brewwithjoMongoPromise;
}

function formatResponse(doc) {
  const products = { ...DEFAULT_PRODUCTS, ...(doc && doc.products ? doc.products : {}) };
  const totalProductOpens = ALLOWED_PRODUCTS.reduce(
    (sum, id) => sum + (Number(products[id]) || 0),
    0
  );
  const visits = typeof doc?.visits === 'number' ? doc.visits : BASE_VISITS;

  return {
    visits,
    products,
    totalProductOpens
  };
}

async function ensureMetricsDoc(collection) {
  const existing = await collection.findOne({ _id: DOC_ID });
  if (existing) {
    return existing;
  }

  const initialDoc = {
    _id: DOC_ID,
    visits: BASE_VISITS,
    products: { ...DEFAULT_PRODUCTS },
    createdAt: new Date(),
    updatedAt: new Date()
  };

  try {
    await collection.insertOne(initialDoc);
    return initialDoc;
  } catch (err) {
    // Handle concurrent first-insert race condition
    if (err && err.code === 11000) {
      return collection.findOne({ _id: DOC_ID });
    }
    throw err;
  }
}

module.exports = async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');

  if (req.method !== 'GET' && req.method !== 'POST') {
    res.setHeader('Allow', 'GET, POST');
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const client = await getMongoClient();
    const collection = client.db(DB_NAME).collection(COLLECTION_NAME);

    if (req.method === 'GET') {
      const doc = await ensureMetricsDoc(collection);
      return res.status(200).json(formatResponse(doc));
    }

    // Parse POST body safely
    let body = req.body;
    if (typeof body === 'string') {
      try {
        body = JSON.parse(body);
      } catch {
        return res.status(400).json({ error: 'Invalid JSON body' });
      }
    }
    body = body || {};

    await ensureMetricsDoc(collection);

    if (body.type === 'visit') {
      const updated = await collection.findOneAndUpdate(
        { _id: DOC_ID },
        {
          $inc: { visits: 1 },
          $set: { updatedAt: new Date() }
        },
        { returnDocument: 'after' }
      );
      return res.status(200).json(formatResponse(updated));
    }

    if (body.type === 'product_click') {
      const productId = String(body.productId || '');
      if (!ALLOWED_PRODUCTS.includes(productId)) {
        return res.status(400).json({ error: 'Invalid productId' });
      }

      const updated = await collection.findOneAndUpdate(
        { _id: DOC_ID },
        {
          $inc: { [`products.${productId}`]: 1 },
          $set: { updatedAt: new Date() }
        },
        { returnDocument: 'after' }
      );
      return res.status(200).json(formatResponse(updated));
    }

    return res.status(400).json({ error: 'Unsupported event type' });
  } catch (err) {
    console.error('[api/stats] MongoDB error:', err);
    return res.status(500).json({ error: 'Failed to update stats' });
  }
};
