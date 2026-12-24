# Brewwithjo

Official website for **Brew with Jo** (`brewwithjo`) — Beer, Wine, Mead & Home Brewing gear showcase and ABV calculator.

## Recommended Product Links
- **Fermentation Kit:** https://amzn.in/d/0eM5aHkw
- **Airlock:** https://amzn.in/d/0gxArI4C
- **Carboy Fermentation:** https://amzn.in/d/0gxArI4C
- **Lalvin EC-1118 Yeast:** https://brewnation.in/products/ec-1118-lalvin

## Vercel CI/CD Pipeline

This repository includes a GitHub Actions workflow (`.github/workflows/vercel-deploy.yml`) that validates the site and deploys to Vercel:
- **Pull requests to `main`** create a Vercel Preview deployment.
- **Pushes to `main`** deploy directly to Production.

### Required GitHub Repository Secrets
Add these three secrets under **Settings → Secrets and variables → Actions** in GitHub:
1. `VERCEL_TOKEN` — Vercel Personal Access Token
2. `VERCEL_ORG_ID` — Found in `.vercel/project.json` after running `vercel link`
3. `VERCEL_PROJECT_ID` — Found in `.vercel/project.json` after running `vercel link` (name the project `brewwithjo`)

### Required Vercel Environment Variable (MongoDB Tracking)
Add this environment variable in **Vercel Dashboard → `brewwithjo` → Settings → Environment Variables** (for Production & Preview):
- `MONGODB_URI` — Your MongoDB Atlas connection string (see `.env.example`).

The `/api/stats` serverless function stores site visits (starting from `1,003`) and per-product link opens in the `brewwithjo.stats` MongoDB collection.
