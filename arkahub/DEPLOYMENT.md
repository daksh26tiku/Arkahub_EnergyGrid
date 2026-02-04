# Deployment Guide

## Architecture

```
┌─────────────────┐      ┌─────────────────┐
│   Vercel        │      │   Render        │
│   (Dashboard)   │ ───► │   (Mock API)    │
│   Port: 443     │      │   Port: 3000    │
└─────────────────┘      └─────────────────┘
```

---

## 1. Deploy Mock API to Render

### Steps:
1. Push code to GitHub
2. Go to [render.com](https://render.com) → New Web Service
3. Connect your GitHub repo
4. Configure:

| Setting | Value |
|---------|-------|
| **Root Directory** | `arkahub` |
| **Build Command** | `npm install` |
| **Start Command** | `node server.js` |
| **Environment** | Node |

### Environment Variables:
| Key | Value |
|-----|-------|
| `NODE_ENV` | `production` |
| `PORT` | `3000` (auto-set by Render) |

After deploy, note your URL: `https://your-api.onrender.com`

---

## 2. Deploy Dashboard to Vercel

### Option A: Vercel CLI
```bash
cd arkahub/client
npm i -g vercel
vercel
```

### Option B: Vercel Dashboard
1. Go to [vercel.com](https://vercel.com) → New Project
2. Import GitHub repo
3. Configure:

| Setting | Value |
|---------|-------|
| **Root Directory** | `arkahub/client` |
| **Framework** | Other |
| **Build Command** | (leave empty) |
| **Output Directory** | `public` |

### Environment Variables:
| Key | Value |
|-----|-------|
| `ENERGYGRID_API_URL` | `https://your-api.onrender.com` |
| `ENERGYGRID_TOKEN` | `interview_token_123` |

---

## 3. Update Dashboard API URL

After deploying to Render, update the dashboard to point to your API:

```javascript
// In dashboard.html, update fetch URLs:
const API_BASE = 'https://your-api.onrender.com';
```

Or use environment variable in Vercel serverless functions.

---

## Quick Deploy Summary

### Render (Backend API):
```
Root: arkahub
Build: npm install
Start: node server.js
```

### Vercel (Frontend Dashboard):
```
Root: arkahub/client
Build: (none)
Output: public
```

### Environment Variables:
```
ENERGYGRID_API_URL=https://your-api.onrender.com
ENERGYGRID_TOKEN=interview_token_123
NODE_ENV=production
```
