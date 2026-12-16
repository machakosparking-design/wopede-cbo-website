import {
  verifyPassword,
  timingSafeEqual,
  createSessionToken,
  buildSessionCookieHeader,
  jsonResponse,
} from './_auth.js';

export async function onRequestPost(context) {
  const { request, env } = context;

  const expectedEmail = (env.ADMIN_EMAIL || 'soudfuad103@gmail.com').trim().toLowerCase();
  const passwordHash = env.ADMIN_PASSWORD_HASH;
  const authSecret = env.AUTH_SECRET;

  if (!passwordHash || !authSecret) {
    return jsonResponse(
      {
        error:
          'Admin login is not configured yet. Please add ADMIN_PASSWORD_HASH and AUTH_SECRET in Cloudflare Pages Environment Variables.',
      },
      500
    );
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return jsonResponse({ error: 'Invalid JSON request body.' }, 400);
  }

  const email = String(body?.email || '').trim().toLowerCase();
  const password = String(body?.password || '');

  if (!email || !password) {
    return jsonResponse({ error: 'Email and password are required.' }, 400);
  }

  const emailValid = timingSafeEqual(email, expectedEmail);
  const passwordValid = await verifyPassword(password, passwordHash);

  if (!emailValid || !passwordValid) {
    return jsonResponse({ error: 'Invalid email or password.' }, 401);
  }

  const token = await createSessionToken(email, authSecret);
  return jsonResponse(
    { authenticated: true, email },
    200,
    { 'Set-Cookie': buildSessionCookieHeader(request, token) }
  );
}
