# WOPEDE CBO Website — Source Code, Blog & Custom Email/Password `/admin`

Modernized React 18 + Vite + Tailwind CSS codebase for **Women for Peace and Development CBO (WOPEDE)**, configured for zero-cost hosting on **Cloudflare Pages** with a custom **Email + Password `/admin` Blog Manager** backed by GitHub.

## Features Included
* **Full Website Pages**: Home, About, Programs, Products, Blog (`/blog`, `/blog/:slug`), Admin (`/admin`), Impact, Gallery, Partners, Contact.
* **Custom Email + Password `/admin` Portal**: Built directly in React (`src/pages/Admin.jsx`) and secured by Cloudflare Pages Functions (`functions/api/login.js`, `logout.js`, `session.js`, `posts.js`, `upload.js`) using PBKDF2-SHA256 password hashing and HMAC-SHA256 `HttpOnly` session cookies.
* **Free GitHub Storage**: Creating, editing, deleting blog posts and uploading cover images commits directly to GitHub (`content/blog/*.md` and `public/assets/blog/`) with **KES 0/month server cost**.
* **SEO & Performance**: Dynamic Open Graph meta tags (`SeoHead.jsx`), automatic `sitemap.xml` generation on build, Cloudflare security & caching headers (`public/_headers`), lazy-loaded images, and ARIA accessibility fixes.

---

## Deploying on Cloudflare Pages
1. Connect repository `machakosparking-design/wopede-cbo-website` in **Cloudflare Workers & Pages**.
2. Set **Production branch**: `source`
3. Set **Build command**: `npm run build`
4. Set **Build output directory**: `dist`

---

## Enabling Email + Password `/admin` Login (100% Free, 2-Minute Setup)

### Step 1: Generate Your Password Hash & Session Secret
Run this command locally inside `wopede_source`:
```bash
node scripts/generate-admin-secrets.mjs
```
It will ask for your chosen password and print `ADMIN_EMAIL`, `ADMIN_PASSWORD_HASH`, and `AUTH_SECRET`.

### Step 2: Create a GitHub Fine-Grained Token
1. Go to **GitHub > Settings > Developer settings > Personal access tokens > Fine-grained tokens > Generate new token**.
2. Under **Repository access**, select **Only select repositories** -> choose `machakosparking-design/wopede-cbo-website`.
3. Under **Repository permissions**, set **Contents** to **Read and write**.
4. Generate and copy the token.

### Step 3: Add Environment Variables in Cloudflare Pages
In **Cloudflare Pages > Settings > Environment variables** (Production & Preview), add:
* `ADMIN_EMAIL` = `soudfuad103@gmail.com`
* `ADMIN_PASSWORD_HASH` = *(generated in Step 1)*
* `AUTH_SECRET` = *(generated in Step 1)*
* `GITHUB_TOKEN` = *(created in Step 2)*

Redeploy once in Cloudflare Pages, then visit `/admin` and log in with `soudfuad103@gmail.com` and your password!
