/**
 * Cloudflare Pages Function: /api/callback
 * Exchanges the GitHub OAuth code for an access token and returns it to the /admin CMS popup.
 */
function renderOAuthResponse(status, payload) {
  const safeMessage = JSON.stringify(`authorization:github:${status}:${JSON.stringify(payload)}`);
  const html = `<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <title>WOPEDE Admin Authentication</title>
  </head>
  <body>
    <p>Completing authentication...</p>
    <script>
      (function () {
        var message = ${safeMessage};
        function receiveMessage(e) {
          window.opener.postMessage(message, e.origin);
          window.close();
        }
        if (window.opener) {
          window.addEventListener('message', receiveMessage, false);
          window.opener.postMessage('authorizing:github', '*');
        }
      })();
    </script>
  </body>
</html>`;

  return new Response(html, {
    status: 200,
    headers: { 'Content-Type': 'text/html; charset=utf-8' },
  });
}

function getCookie(cookieHeader, name) {
  if (!cookieHeader) return null;
  const cookies = cookieHeader.split(';');
  for (const cookie of cookies) {
    const [k, ...v] = cookie.trim().split('=');
    if (k === name) return v.join('=');
  }
  return null;
}

export async function onRequestGet(context) {
  const { request, env } = context;
  const url = new URL(request.url);
  const code = url.searchParams.get('code');
  const state = url.searchParams.get('state');
  const expectedState = getCookie(request.headers.get('Cookie'), 'oauth_state');

  if (!env.GITHUB_CLIENT_ID || !env.GITHUB_CLIENT_SECRET) {
    return renderOAuthResponse('error', {
      error: 'Missing GITHUB_CLIENT_ID or GITHUB_CLIENT_SECRET in Cloudflare Pages.',
    });
  }

  if (!code) {
    return renderOAuthResponse('error', { error: 'Missing OAuth authorization code.' });
  }

  if (!state || !expectedState || state !== expectedState) {
    return renderOAuthResponse('error', { error: 'Invalid OAuth state parameter.' });
  }

  try {
    const tokenRes = await fetch('https://github.com/login/oauth/access_token', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({
        client_id: env.GITHUB_CLIENT_ID,
        client_secret: env.GITHUB_CLIENT_SECRET,
        code,
        redirect_uri: `${url.origin}/api/callback`,
      }),
    });

    const data = await tokenRes.json();

    if (data.error || !data.access_token) {
      return renderOAuthResponse('error', {
        error: data.error_description || data.error || 'Failed to obtain GitHub access token.',
      });
    }

    return renderOAuthResponse('success', {
      token: data.access_token,
      provider: 'github',
    });
  } catch (err) {
    return renderOAuthResponse('error', {
      error: err instanceof Error ? err.message : 'Unexpected OAuth exchange error.',
    });
  }
}
