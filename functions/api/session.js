import { requireAuth, jsonResponse } from './_auth.js';

export async function onRequestGet(context) {
  const { request, env } = context;
  const auth = await requireAuth(request, env);
  if (!auth.ok) {
    return jsonResponse({ authenticated: false }, auth.status === 500 ? 500 : 200);
  }
  return jsonResponse({ authenticated: true, email: auth.session.email }, 200);
}
