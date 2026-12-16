import { requireAuth, jsonResponse } from './_auth.js';
import { githubRequest, getGitHubConfig } from './_github.js';

const ALLOWED_EXT = new Set(['jpg', 'jpeg', 'png', 'webp', 'gif']);
const MAX_BASE64_LENGTH = 6 * 1024 * 1024; // ~4.5 MB raw image limit

export async function onRequestPost(context) {
  const { request, env } = context;
  const auth = await requireAuth(request, env);
  if (!auth.ok) return jsonResponse({ error: auth.error }, auth.status);

  let body;
  try {
    body = await request.json();
  } catch {
    return jsonResponse({ error: 'Invalid JSON upload payload.' }, 400);
  }

  const rawName = String(body?.filename || '').trim().toLowerCase();
  const contentBase64 = String(body?.contentBase64 || '').replace(/^data:image\/[a-z0-9+.-]+;base64,/, '');

  if (!rawName || !contentBase64) {
    return jsonResponse({ error: 'Filename and base64 image data are required.' }, 400);
  }

  if (contentBase64.length > MAX_BASE64_LENGTH) {
    return jsonResponse({ error: 'Image is too large. Please keep uploads under 4 MB.' }, 413);
  }

  const ext = rawName.split('.').pop();
  if (!ext || !ALLOWED_EXT.has(ext)) {
    return jsonResponse({ error: 'Only JPG, PNG, WebP, and GIF images are supported.' }, 400);
  }

  const baseName = rawName
    .replace(/\.[^.]+$/, '')
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'blog-image';

  const safeFilename = `${Date.now()}-${baseName}.${ext}`;
  const filePath = `public/assets/blog/${safeFilename}`;

  try {
    const { branch } = getGitHubConfig(env);
    await githubRequest(`/contents/${filePath}`, env, {
      method: 'PUT',
      body: JSON.stringify({
        message: `Upload blog image: ${safeFilename}`,
        content: contentBase64,
        branch,
      }),
    });

    return jsonResponse(
      {
        uploaded: true,
        url: `/assets/blog/${safeFilename}`,
        filename: safeFilename,
      },
      200
    );
  } catch (err) {
    return jsonResponse({ error: err.message || 'Failed to upload image to GitHub.' }, err.status || 500);
  }
}
