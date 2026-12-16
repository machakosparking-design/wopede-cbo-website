# WOPEDE CBO Website — Source Code, Blog & `/admin` CMS

Modernized React 18 + Vite + Tailwind CSS codebase for **Women for Peace and Development CBO (WOPEDE)**, configured for zero-cost global hosting on **Cloudflare Pages** with a **GitHub-backed `/admin` Blog CMS**.

## Features Included
* **Full Website Pages**: Home, About, Programs, Products, Blog (`/blog`, `/blog/:slug`), Impact, Gallery, Partners, Contact.
* **Built-in Blog & SEO Engine**: Markdown posts stored in `content/blog/*.md` with dynamic Open Graph meta tags (`SeoHead.jsx`), automatic `sitemap.xml` generation on build, and social share buttons (Facebook, X, LinkedIn, WhatsApp).
* **Free `/admin` CMS**: Sveltia CMS (`public/admin/`) backed by GitHub + Cloudflare Pages Functions (`functions/api/auth.js`, `functions/api/callback.js`) — **KES 0/month server cost**.
* **Cloudflare Performance & Security**: Security headers and asset caching via `public/_headers`, SPA routing via `public/_redirects`, lazy-loaded images, and ARIA accessibility fixes.

## Deploying on Cloudflare Pages
1. Connect repository `machakosparking-design/wopede-cbo-website` in **Cloudflare Workers & Pages**.
2. Set **Production branch**: `source`
3. Set **Build command**: `npm run build`
4. Set **Build output directory**: `dist`

## Enabling `/admin` GitHub Login (100% Free, 2-Minute Setup)
1. On GitHub, go to **Settings > Developer settings > OAuth Apps > New OAuth App**:
   * **Application name**: `WOPEDE CMS`
   * **Homepage URL**: `https://www.wopedecbo.org`
   * **Authorization callback URL**: `https://www.wopedecbo.org/api/callback` *(or your `*.pages.dev/api/callback` URL if testing first)*
2. Copy the **Client ID** and generate a **Client Secret**.
3. In **Cloudflare Pages > Settings > Environment variables**, add:
   * `GITHUB_CLIENT_ID`
   * `GITHUB_CLIENT_SECRET`
4. Redeploy once, then visit `https://www.wopedecbo.org/admin` and click **Sign in with GitHub** to write and publish blogs directly!
