# Coldz Zen — 2K26 Script Generator · Deploy Guide

This is a single-page React app (Vite). It runs entirely in the browser —
no backend, no database. Saved builds live in the user's `localStorage`.

---

## Run locally (test it)

```bash
npm install
npm run dev
```

Open the URL it prints (usually http://localhost:5173).

## Build for production

```bash
npm run build
```

Output goes to `dist/`. That folder is the entire site — static files only.

---

## Deploy options

### Option A — Vercel (recommended, gives a link instantly)

1. Push this folder to a GitHub repo.
2. Go to vercel.com → New Project → import the repo.
3. Framework preset: **Vite** (auto-detected). Build command `npm run build`,
   output dir `dist`. Click Deploy.
4. You get a URL like `coldz-zen.vercel.app` — share it in Discord.
5. Custom domain: Project → Settings → Domains → add `tools.coldzzen.com`
   (or whatever) and point a CNAME at Vercel per their instructions.

### Option B — Netlify

Same idea: drag-and-drop the `dist/` folder at app.netlify.com/drop,
or connect the repo. Build command `npm run build`, publish dir `dist`.

### Option C — Any static host

`npm run build`, then upload the contents of `dist/` anywhere that serves
static files (Cloudflare Pages, GitHub Pages, S3, your own server).

---

## VIP-only access

The app itself has no auth. To gate it to VIP members, easiest → hardest:

1. **Unlisted link** — only post the URL in your VIP channel. Lowest effort,
   leak-prone.
2. **Password page** — Vercel/Netlify both offer password protection on
   paid tiers, or add a simple gate in front.
3. **Discord OAuth** — proper role-based access (only members with the VIP
   role can load it). Needs a small serverless function to verify the
   Discord token. More work; do this if the link keeps leaking.

---

## Notes / gotchas

- **localStorage is per-device.** Saved builds don't sync across a user's
  phone and PC. If you want cross-device sync later, that needs a backend.
- **Build codes** (the `CZ…` share strings) work everywhere with no backend —
  they encode the whole build in the string. That's your sharing mechanism.
- **Updating timing for patches:** open `src/App.jsx`, edit `TUNED_FOR_PATCH`
  and `SCRIPT_VERSION` near the top, rebuild, redeploy. The jumpshot offset
  values are in the `JUMPSHOT_DATA` object right below those.
- The app is mobile-first (most users will open it on their phone).

---

## File map

```
coldz-zen-app/
├── index.html          entry page
├── package.json        deps + scripts
├── vite.config.js      build config
└── src/
    ├── main.jsx        boots React
    └── App.jsx         the entire tool (all logic + UI)
```

Everything meaningful is in `src/App.jsx`.
