# Sniplink — URL Shortener (server-side)

A real URL shortener with **short custom codes** like `your-app.vercel.app/osweb`.
Built with **Node.js serverless functions** (the backend) + **Upstash Redis** (the
database) + plain **HTML/CSS/JS** (the frontend). Deploys to Vercel.

```
server-version/
├─ api/
│  ├─ shorten.js     # POST — creates a short code, saves code → URL in Redis
│  └─ redirect.js    # GET  — looks up a code and 302-redirects
├─ public/
│  ├─ index.html     # the page
│  ├─ style.css      # styling (responsive, no gradients)
│  ├─ script.js      # calls /api/shorten
│  └─ favicon.svg
├─ package.json      # one dependency: @upstash/redis
├─ vercel.json       # rewrites /:code → /api/redirect
└─ .gitignore
```

## How it works

1. You paste a long URL (optionally a custom alias) and click **Shorten**.
2. `api/shorten.js` saves `code → long URL` in Redis and returns the short link.
3. When anyone visits `your-app.vercel.app/CODE`, `vercel.json` rewrites it to
   `api/redirect.js`, which finds the URL and redirects (HTTP 302).

Click counts are also stored (`c:CODE`) if you want stats later.

---

# 🟢 Beginner's guide: deploy to Vercel step by step

You need three free accounts: **GitHub**, **Vercel**, and **Upstash** (Vercel sets
Upstash up for you in step 4, so you don't have to sign up separately).

### Step 1 — Put the code on GitHub
1. Create a free account at https://github.com and click **New repository**.
2. Name it `url-shortener`, keep it Public or Private, click **Create repository**.
3. On the new repo page, click **uploading an existing file**.
4. Drag in **everything inside the `server-version` folder** (the `api` folder,
   `public` folder, `package.json`, `vercel.json`, `.gitignore`).
   > ⚠️ Upload the *contents* of `server-version`, not the folder itself — `package.json`
   > must sit at the top level of the repo.
5. Click **Commit changes**.

### Step 2 — Import into Vercel
1. Go to https://vercel.com and **Sign up with GitHub** (easiest).
2. Click **Add New… → Project**.
3. Find your `url-shortener` repo and click **Import**.
4. Leave every setting as default. **Framework Preset** should say *Other*.
   Do **not** click Deploy yet — first add the database (Step 3). If you already
   clicked Deploy, that's fine; just redeploy after Step 4.

### Step 3 — Add the Redis database (Upstash)
1. In your Vercel project, open the **Storage** tab.
2. Click **Create Database → Upstash → Redis** (Serverless).
3. Pick a name and region close to you, choose the **Free** plan, click **Create**.
4. When asked, click **Connect** to link it to this project.

That's it — Vercel automatically adds the database connection keys
(`KV_REST_API_URL` and `KV_REST_API_TOKEN`, or the `UPSTASH_REDIS_REST_*` versions)
to your project as **Environment Variables**. The code already reads both names, so
you don't have to copy anything by hand.

### Step 4 — Deploy
1. Go to the **Deployments** tab → click the **⋯** menu on the latest deployment →
   **Redeploy** (so it picks up the new database keys). If you never deployed, open
   the project's main page and click **Deploy**.
2. Wait ~30 seconds. You'll get a live URL like `https://url-shortener-xxxx.vercel.app`.

### Step 5 — Test it
1. Open your live URL.
2. Paste `https://osweb-seven.vercel.app/`, optionally type an alias like `osweb`,
   click **Shorten**.
3. You get `https://url-shortener-xxxx.vercel.app/osweb`. Open it — it should
   redirect to the original site. 🎉

---

## Optional: run it on your own computer first

```bash
npm i -g vercel        # install Vercel's tool once
cd server-version
npm install            # installs @upstash/redis
vercel dev             # runs locally at http://localhost:3000
```
For local testing you'll need the two Redis env vars in a `.env.local` file — copy
them from your Upstash database's dashboard (the **REST API** section).

## Troubleshooting
- **"Server error — is the Redis database connected?"** → the env vars are missing.
  Redo Step 3, then **Redeploy** (Step 4).
- **Short link shows 404** → make sure `vercel.json` is at the top level of the repo.
- **Alias "already taken"** → that code exists; pick another, or leave alias blank
  for a random one.

## A note on custom domains
The short links are only as short as your Vercel domain. To get something like
`snip.link/osweb`, buy a short domain and add it under **Settings → Domains** in
your Vercel project — the code needs no changes.
