import { marked } from 'marked';

marked.setOptions({
  breaks: true,
  gfm: true,
});

const rawPosts = import.meta.glob('../../content/blog/*.md', {
  query: '?raw',
  import: 'default',
  eager: true,
});

/**
 * Parse YAML-style frontmatter from a Markdown string without Node Buffer dependencies.
 */
function parseFrontmatter(raw) {
  const match = raw.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/);
  if (!match) {
    return { data: {}, content: raw };
  }

  const frontmatterBlock = match[1];
  const content = match[2] || '';
  const data = {};

  for (const line of frontmatterBlock.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const colonIdx = trimmed.indexOf(':');
    if (colonIdx === -1) continue;

    const key = trimmed.slice(0, colonIdx).trim();
    let value = trimmed.slice(colonIdx + 1).trim();

    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    } else if (value === 'true') {
      value = true;
    } else if (value === 'false') {
      value = false;
    }

    data[key] = value;
  }

  return { data, content };
}

function estimateReadTime(text) {
  const words = text.trim().split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.ceil(words / 200));
}

export function getAllBlogPosts() {
  const posts = Object.entries(rawPosts).map(([filepath, rawContent]) => {
    const filenameSlug = filepath.split('/').pop().replace(/\.md$/, '');
    const { data, content } = parseFrontmatter(rawContent);

    return {
      slug: data.slug || filenameSlug,
      title: data.title || 'Untitled Story',
      seoTitle: data.seoTitle || data.title || 'Untitled Story',
      date: data.date || '2026-12-17',
      dateModified: data.dateModified || data.date || '2026-12-17',
      author: data.author || 'WOPEDE CBO',
      category: data.category || 'Impact Updates',
      coverImage: data.coverImage || '/assets/waving.jpg',
      coverImageAlt: data.coverImageAlt || data.title || 'WOPEDE CBO',
      excerpt: data.excerpt || '',
      metaDescription: data.metaDescription || data.excerpt || '',
      keywords: data.keywords || '',
      published: data.published !== false,
      readTime: Number(data.readTime) || estimateReadTime(content),
      content,
      html: marked.parse(content),
    };
  });

  return posts
    .filter((post) => post.published)
    .sort((a, b) => new Date(b.date) - new Date(a.date));
}

export function getBlogPostBySlug(slug) {
  return getAllBlogPosts().find((post) => post.slug === slug) || null;
}
