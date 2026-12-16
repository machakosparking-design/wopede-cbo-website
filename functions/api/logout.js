import { buildSessionCookieHeader, jsonResponse } from './_auth.js';

export async function onRequestPost(context) {
  const { request } = context;
  return jsonResponse(
    { authenticated: false },
    200,
    { 'Set-Cookie': buildSessionCookieHeader(request, '', 0) }
  );
}
