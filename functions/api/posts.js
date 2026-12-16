import { requireAuth, jsonResponse } from './_auth.js';
import { githubRequest, getGitHubConfig, utf8ToBase64, base64ToUtf8 } from './_github.js';

const SLUG_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

function parseFrontmatter(raw) {
  const match = raw.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/);
  if (!match) return { data: {}, content: raw };

  const data = {};
  for (const line of match[1].split(/\r?\n/)) {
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

  return { data, content: match[2] || '' };
}

function escapeYamlString(val) {
  return String(val || '')
    .replace(/\\/g, '\\\\')
    .replace(/"/g, '\\"')
    .replace(/\r?\n/g, ' ');
}

function serializeMarkdownPost(post) {
  return `---
title: "${escapeYamlString(post.title)}"
slug: "${escapeYamlString(post.slug)}"
date: "${escapeYamlString(post.date)}"
author: "${escapeYamlString(post.author)}"
category: "${escapeYamlString(post.category)}"
coverImage: "${escapeYamlString(post.coverImage)}"
excerpt: "${escapeYamlString(post.excerpt)}"
published: ${post.published ? 'true' : 'false'}
---

${(post.content || '').trim()}
`;
}

export async function onRequestGet(context) {
  const { request, env } = context;
  const auth = await requireAuth(request, env);
  if (!auth.ok) return jsonResponse({ error: auth.error }, auth.status);

  try {
    const { branch } = getGitHubConfig(env);
    let entries = [];
    try {
      entries = await githubRequest(`/contents/content/blog?ref=${encodeURIComponent(branch)}`, env);
    } catch (err) {
      if (err.status === 404) {
        return jsonResponse({ posts: [] }, 200);
      }
      throw err;
    }

    const mdFiles = Array.isArray(entries)
      ? entries.filter((item) => item.type === 'file' && item.name.endsWith('.md'))
      : [];

    const posts = await Promise.all(
      mdFiles.map(async (file) => {
        const fileData = await githubRequest(
          `/contents/${file.path}?ref=${encodeURIComponent(branch)}`,
          env
        );
        const raw = base64ToUtf8(fileData.content || '');
        const { data, content } = parseFrontmatter(raw);
        const filenameSlug = file.name.replace(/\.md$/, '');

        return {
          sha: fileData.sha,
          filename: file.name,
          slug: data.slug || filenameSlug,
          title: data.title || 'Untitled Story',
          date: data.date || new Date().toISOString().split('T')[0],
          author: data.author || 'WOPEDE Editorial Team',
          category: data.category || 'Impact Updates',
          coverImage: data.coverImage || '/assets/waving.jpg',
          excerpt: data.excerpt || '',
          published: data.published !== false,
          content: content.trim(),
        };
      })
    );

    posts.sort((a, b) => new Date(b.date) - new Date(a.date));
    return jsonResponse({ posts }, 200);
  } catch (err) {
    return jsonResponse({ error: err.message || 'Failed to load posts from GitHub.' }, err.status || 500);
  }
}

export async function onRequestPost(context) {
  const { request, env } = context;
  const auth = await requireAuth(request, env);
  if (!auth.ok) return jsonResponse({ error: auth.error }, auth.status);

  let body;
  try {
    body = await request.json();
  } catch {
    return jsonResponse({ error: 'Invalid JSON request body.' }, 400);
  }

  const slug = String(body?.slug || '').trim().toLowerCase();
  const title = String(body?.title || '').trim();
  const excerpt = String(body?.excerpt || '').trim();
  const content = String(body?.content || '').trim();

  if (!SLUG_REGEX.test(slug)) {
    return jsonResponse(
      { error: 'Invalid URL slug. Use only lowercase letters, numbers, and hyphens (e.g. women-tailoring-2026).' },
      400
    );
  }
  if (!title || !excerpt || !content) {
    return jsonResponse({ error: 'Title, excerpt, and article content are required.' }, 400);
  }

  const post = {
    title,
    slug,
    date: String(body?.date || new Date().toISOString().split('T')[0]).trim(),
    author: String(body?.author || 'WOPEDE Editorial Team').trim(),
    category: String(body?.category || 'Impact Updates').trim(),
    coverImage: String(body?.coverImage || '/assets/waving.jpg').trim(),
    excerpt,
    published: body?.published !== false,
    content,
  };

  try {
    const { branch } = getGitHubConfig(env);
    const filePath = `content/blog/${slug}.md`;

    let existingSha = body?.sha || undefined;
    if (!existingSha) {
      try {
        const existing = await githubRequest(
          `/contents/${filePath}?ref=${encodeURIComponent(branch)}`,
          env
        );
        existingSha = existing.sha;
      } catch (err) {
        if (err.status !== 404) throw err;
      }
    }

    const markdown = serializeMarkdownPost(post);
    const result = await githubRequest(`/contents/${filePath}`, env, {
      method: 'PUT',
      body: JSON.stringify({
        message: `${existingSha ? 'Update' : 'Publish'} blog post: ${post.title}`,
        content: utf8ToBase64(markdown),
        branch,
        ...(existingSha ? { sha: existingSha } : {}),
      }),
    });

    return jsonResponse(
      {
        saved: true,
        sha: result.content?.sha,
        post: { ...post, sha: result.content?.sha },
      },
      200
    );
  } catch (err) {
    return jsonResponse({ error: err.message || 'Failed to save blog post to GitHub.' }, err.status || 500);
  }
}

export async function onRequestDelete(context) {
  const { request, env } = context;
  const auth = await requireAuth(request, env);
  if (!auth.ok) return jsonResponse({ error: auth.error }, auth.status);

  const url = new URL(request.url);
  const slug = String(url.searchParams.get('slug') || '').trim().toLowerCase();
  let sha = url.searchParams.get('sha') || '';

  if (!SLUG_REGEX.test(slug)) {
    return jsonResponse({ error: 'Invalid post slug.' }, 400);
  }

  try {
    const { branch } = getGitHubConfig(env);
    const filePath = `content/blog/${slug}.md`;

    if (!sha) {
      const existing = await githubRequest(
        `/contents/${filePath}?ref=${encodeURIComponent(branch)}`,
        env
      );
      sha = existing.sha;
    }

    await githubRequest(`/contents/${filePath}`, env, {
      method: 'DELETE',
      body: JSON.stringify({
        message: `Delete blog post: ${slug}`,
        sha,
        branch,
      }),
    });

    return jsonResponse({ deleted: true, slug }, 200);
  } catch (err) {
    return jsonResponse({ error: err.message || 'Failed to delete blog post.' }, err.status || 500);
  }
}
