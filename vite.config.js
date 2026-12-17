import fs from 'node:fs';
import path from 'node:path';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

/**
 * Automatically generates dist/sitemap.xml during production builds,
 * including all static routes and published Markdown articles in content/blog/.
 */
function generateSitemapPlugin() {
  return {
    name: 'wopede-sitemap-generator',
    closeBundle() {
      const siteUrl = 'https://www.wopedecbo.org';
      const today = new Date().toISOString().split('T')[0];

      const staticRoutes = [
        { path: '/', priority: '1.0', changefreq: 'weekly' },
        { path: '/about', priority: '0.9', changefreq: 'monthly' },
        { path: '/programs', priority: '0.9', changefreq: 'monthly' },
        { path: '/blog', priority: '0.9', changefreq: 'weekly' },
        { path: '/impact', priority: '0.8', changefreq: 'monthly' },
        { path: '/products', priority: '0.9', changefreq: 'monthly' },
        { path: '/gallery', priority: '0.8', changefreq: 'monthly' },
        { path: '/partners', priority: '0.9', changefreq: 'monthly' },
        { path: '/contact', priority: '0.9', changefreq: 'monthly' },
      ];

      const blogDir = path.resolve(process.cwd(), 'content/blog');
      const blogRoutes = [];

      if (fs.existsSync(blogDir)) {
        for (const file of fs.readdirSync(blogDir)) {
          if (!file.endsWith('.md')) continue;
          const raw = fs.readFileSync(path.join(blogDir, file), 'utf8');
          const slugMatch = raw.match(/^slug:\s*["']?([^"'\r\n]+)["']?/m);
          const dateModMatch = raw.match(/^dateModified:\s*["']?([^"'\r\n]+)["']?/m);
          const dateMatch = raw.match(/^date:\s*["']?([^"'\r\n]+)["']?/m);
          const publishedMatch = raw.match(/^published:\s*(true|false)/m);

          if (publishedMatch && publishedMatch[1] === 'false') continue;

          const slug = slugMatch ? slugMatch[1].trim() : file.replace(/\.md$/, '');
          const lastmod = (dateModMatch ? dateModMatch[1] : dateMatch ? dateMatch[1] : today).trim();
          blogRoutes.push({
            path: `/blog/${slug}`,
            lastmod,
            priority: '0.8',
            changefreq: 'monthly',
          });
        }
      }

      const urls = [...staticRoutes, ...blogRoutes]
        .map(
          (r) => `  <url>
    <loc>${siteUrl}${r.path}</loc>
    <lastmod>${r.lastmod || today}</lastmod>
    <changefreq>${r.changefreq}</changefreq>
    <priority>${r.priority}</priority>
  </url>`
        )
        .join('\n');

      const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;

      const outDir = path.resolve(process.cwd(), 'dist');
      if (fs.existsSync(outDir)) {
        fs.writeFileSync(path.join(outDir, 'sitemap.xml'), xml, 'utf8');
      }
    },
  };
}

export default defineConfig({
  plugins: [react(), generateSitemapPlugin()],
  base: process.env.VITE_BASE_URL || '/',
  build: {
    outDir: 'dist',
    assetsDir: 'assets',
  },
});
