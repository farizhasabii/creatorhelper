# ShortsPublisher Frontend

React + Vite + TypeScript web studio for uploading a vertical video once, optimizing titles and hashtags per platform algorithm with Gemini, scheduling drops, and tracking insights across **YouTube Shorts, Instagram Reels, Facebook Reels, and TikTok**.

## Interactive Demo Screenshots

### Compose Studio (Upload Once, AI Optimize, Presets, Drafts & Scheduling)
![Compose Studio](docs/screenshots/compose.png)

### Video Insights & AI Performance Review
![Video Insights](docs/screenshots/insights.png)

### Publish Queue, Schedule & Retries
![Publish History and Schedule](docs/screenshots/history.png)

### Connected Social Accounts (OAuth 2.0 Handshakes)
![Connected Platforms](docs/screenshots/connections.png)

### Bring Your Own Gemini API Key (BYOK Settings)
![AI and Gemini Settings](docs/screenshots/settings.png)

## Quick Start

### Option A — Interactive Demo Mode (No Backend Needed)
```bash
npm install
echo VITE_DEMO_MODE=true > .env.local
npm run dev
```
Open `http://localhost:5173/login` and click **Sign In** or **Try Interactive Demo (No Backend)**.

### Option B — Connected to Backend API
1. Ensure the backend repo is running on `http://127.0.0.1:4000`.
2. Make sure `.env.local` does not set `VITE_DEMO_MODE=true` (copy `.env.example` if deploying to a separate backend origin).
3. Install and run:
   ```bash
   npm install
   npm run dev
   ```

## Production Build

```bash
npm run build
```

## Security Note
- `.env` and `.env.local` are excluded in `.gitignore`. Never commit API keys or secrets.
