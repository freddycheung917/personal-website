// Password lock for the Sneaky Monkey game.
// Every request under this folder goes through here first (the game page and its files).
//
// Setup (one time): Cloudflare dashboard -> Workers & Pages -> this site -> Settings ->
// Variables and Secrets -> add SNEAKY_PASSWORD (type: Secret) for Production, then redeploy.
//
// Once logged in, a device stays logged in: the login cookie lasts 400 days and is renewed
// every time the game is opened. It only asks again after a year without playing, or after
// the password is changed (changing it logs everyone out).

const COOKIE = 'sm_auth';
const MAX_AGE = 400 * 24 * 60 * 60;                 // 400 days, the longest browsers allow
const PUBLIC = /\/(manifest\.webmanifest|icon-192\.png|icon-512\.png|apple-touch-icon\.png|sw\.js)$/;

async function tokenFor(password) {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const sig = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode('sneaky-monkey-v1'));
  return [...new Uint8Array(sig)].map(b => b.toString(16).padStart(2, '0')).join('');
}
function sameText(a, b) {                            // compare without leaking timing
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}
function readCookie(request, name) {
  const m = (request.headers.get('Cookie') || '').match(new RegExp('(?:^|;\\s*)' + name + '=([^;]+)'));
  return m ? m[1] : '';
}
const setCookie = (token) => `${COOKIE}=${token}; Path=/; Max-Age=${MAX_AGE}; HttpOnly; Secure; SameSite=Lax`;

function page(body, status = 200) {
  return new Response(`<!DOCTYPE html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="robots" content="noindex, nofollow"><meta name="apple-mobile-web-app-capable" content="yes">
<title>Sneaky Monkey</title>
<style>
html,body{margin:0;height:100%;font-family:ui-rounded,"SF Pro Rounded",system-ui,sans-serif;background:linear-gradient(#6cc6ee 0%,#a6e0f5 40%,#4caa4f 40.2%,#2f7a3a 100%);color:#3a2414}
.wrap{min-height:100%;display:flex;align-items:center;justify-content:center;padding:16px;box-sizing:border-box}
.card{background:#fff8e8;border:4px solid #3a2414;border-radius:26px;box-shadow:0 10px 0 rgba(58,36,20,.35);padding:24px;width:min(380px,92vw);text-align:center}
h1{margin:6px 0 4px;font-size:34px}.m{font-size:64px}p{font-weight:800;color:#7a5a3c}
input{width:100%;box-sizing:border-box;font:inherit;font-size:22px;padding:12px 14px;border:3px solid #3a2414;border-radius:16px;margin:8px 0 14px;text-align:center}
button{font:inherit;font-size:22px;font-weight:900;color:#fff;background:linear-gradient(#8ee07f,#48b04a);border:3px solid #3a2414;border-radius:18px;padding:12px 26px;box-shadow:0 5px 0 #3a2414;width:100%}
.err{color:#c0392b}
</style></head><body><div class="wrap"><div class="card">${body}</div></div></body></html>`,
    { status, headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' } });
}
function loginPage(base, error = '') {
  return page(`<div class="m">🐒</div><h1>Sneaky Monkey</h1><p>Type the secret password to play.</p>
<form method="POST" action="${base}login">
<input type="password" name="password" autocomplete="current-password" autofocus aria-label="Password">
${error ? `<p class="err">${error}</p>` : ''}<button type="submit">🌲 Play</button></form>`, 401);
}

export async function onRequest(context) {
  const { request, env, next } = context;
  const url = new URL(request.url);
  const base = '/' + url.pathname.split('/')[1] + '/';          // e.g. /sneaky-new/

  if (PUBLIC.test(url.pathname)) return next();
  const password = env.SNEAKY_PASSWORD;
  if (!password) return page('<div class="m">🔒</div><h1>Almost ready</h1><p>The game password has not been set up yet.</p>', 503);
  const good = await tokenFor(password);

  if (url.pathname === base + 'login' && request.method === 'POST') {
    const form = await request.formData().catch(() => null);
    const tried = form ? String(form.get('password') || '') : '';
    if (sameText(await tokenFor(tried), good)) {
      return new Response(null, { status: 303, headers: { Location: base, 'Set-Cookie': setCookie(good), 'Cache-Control': 'no-store' } });
    }
    await new Promise(r => setTimeout(r, 800));                 // slow down guessing
    return loginPage(base, 'Oops! That is not the password. Try again.');
  }

  if (!sameText(readCookie(request, COOKIE), good)) return loginPage(base);

  // Logged in: serve the file and renew the cookie so the login never runs out while used.
  const res = await next();
  const out = new Response(res.body, res);
  out.headers.append('Set-Cookie', setCookie(good));
  out.headers.set('Cache-Control', 'private, no-cache');
  out.headers.set('X-Robots-Tag', 'noindex');
  return out;
}
