import { curatorStyle } from "./curator.ts";
import {creatorStyle} from './creator-style.ts';
import {identityFields,socials} from "./profile-identity.ts";
import {profileConfiguration,profileFields} from './profile.ts';
import {replaceCollectionSetting} from './settings-collection.ts';
export interface BaseEnv {
  DB: D1Database;
  OWNER_API_TOKEN: string;
  PUBLIC_ORIGIN: string;
  OWNER_STUDIO_URL?: string;
}
export const escape = (s: unknown) =>
  String(s ?? "").replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ]!,
  );
export const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json",
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
export const error = (message: string, status = 400) =>
  json({ error: message }, status);
const hex = (a: ArrayBuffer) =>
  Array.from(new Uint8Array(a), (b) => b.toString(16).padStart(2, "0")).join(
    "",
  );
async function sign(value: string, key: string) {
  const k = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(key),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  return hex(
    await crypto.subtle.sign("HMAC", k, new TextEncoder().encode(value)),
  );
}
export async function authorised(req: Request, env: BaseEnv, name: string) {
  if (!env.OWNER_API_TOKEN) return false;
  const b = req.headers.get("Authorization");
  if (b?.startsWith("Bearer ")) {
    const lhs = await sign(b.slice(7), env.OWNER_API_TOKEN);
    const rhs = await sign(env.OWNER_API_TOKEN, env.OWNER_API_TOKEN);
    return lhs === rhs;
  }
  const raw = req.headers
    .get("Cookie")
    ?.split(";")
    .map((s) => s.trim())
    .find((s) => s.startsWith(name + "="))
    ?.slice(name.length + 1);
  if (!raw) return false;
  const [expiry, nonce, signature] = raw.split(".");
  return (
    Number(expiry) > Date.now() &&
    Number(expiry) < Date.now() + 86400001 &&
    signature === (await sign(expiry + "." + nonce, env.OWNER_API_TOKEN))
  );
}
export async function sessionCookie(env: BaseEnv, name: string, base: string) {
  const v = Date.now() + 8 * 3600000 + "." + crypto.randomUUID();
  return (
    name +
    "=" +
    v +
    "." +
    (await sign(v, env.OWNER_API_TOKEN)) +
    "; HttpOnly; Secure; SameSite=Strict; Path=" +
    (base || "/") +
    "; Max-Age=28800"
  );
}
export async function limited(
  req: Request,
  env: BaseEnv,
  action: string,
  max = 15,
) {
  const ip = req.headers.get("CF-Connecting-IP") ?? "local";
  const bucket = Math.floor(Date.now() / 900000);
  const key =
    action +
    ":" +
    hex(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(ip))) +
    ":" +
    bucket;
  const row = await env.DB.prepare(
    "INSERT INTO rate_limits (id,n,expires) VALUES (?,1,?) ON CONFLICT(id) DO UPDATE SET n=n+1 RETURNING n",
  )
    .bind(key, (bucket + 1) * 900000)
    .first<{ n: number }>();
  await env.DB.prepare("DELETE FROM rate_limits WHERE expires < ?")
    .bind(Date.now())
    .run();
  return (row?.n ?? 999) > max;
}
export async function readJSON(req: Request, max = 8192): Promise<any> {
  if (Number(req.headers.get("Content-Length") ?? 0) > max)
    throw new Error("Request is too large");
  const reader = req.body?.getReader();
  let size = 0;
  const chunks = [];
  if (reader) {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      size += value.length;
      if (size > max) {
        await reader.cancel();
        throw new Error("Request is too large");
      }
      chunks.push(value);
    }
  }
  const bytes = new Uint8Array(size);
  let offset = 0;
  for (const c of chunks) {
    bytes.set(c, offset);
    offset += c.length;
  }
  return JSON.parse(new TextDecoder().decode(bytes));
}
export function text(v: unknown, max = 240) {
  if (typeof v !== "string" || v.length > max)
    throw new Error("Text must be at most " + max + " characters");
  return v.trim();
}
export function safeURL(v: unknown) {
  const u = new URL(String(v));
  if (u.protocol !== "https:" || u.username || u.password || u.href.length>2048)
    throw new Error("Use a public HTTPS destination");
  return u.href;
}
export function basePath(url: URL, app: string) {
  return url.pathname === "/" + app || url.pathname.startsWith("/" + app + "/")
    ? "/" + app
    : "";
}
export async function settings(
  env: BaseEnv,
  defaults: Record<string, unknown>,
) {
  const r = await env.DB.prepare(
    "SELECT value FROM settings WHERE id='config'",
  ).first<{ value: string }>();
  return { ...defaults, ...(r ? JSON.parse(r.value) : {}) };
}
export const style = `${curatorStyle}
@font-face{font-family:Space;src:url('/brand/space-latin-20261018.woff2') format('woff2');font-display:swap;font-weight:300 700}*{box-sizing:border-box}body{margin:0;background:#f4f0e7;color:#20241e;font:17px/1.55 system-ui,sans-serif}body.midnight{background:#17201b;color:#f4f0e7}header,main,footer{max-width:1240px;margin:auto;padding:24px 36px}header{display:flex;justify-content:space-between;align-items:center;gap:16px}a{color:inherit;text-decoration:none;font-weight:600}h1,h2,h3{font-family:Space,system-ui;line-height:1.1;letter-spacing:-.025em}h1{font-size:clamp(3rem,7vw,6rem);font-weight:600;margin:32px 0 18px;max-width:14ch}h2{font-size:2rem;margin-top:48px}p{max-width:68ch}.lede{font-size:1.3rem;max-width:42ch;margin-bottom:36px}nav{display:flex;gap:20px;flex-wrap:wrap}.gallery{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:28px;margin:36px 0}.gallery img{width:100%;height:310px;object-fit:cover;border-radius:12px;display:block}.gallery h3{margin:16px 0 8px;font-size:1.4rem}.editorial{grid-template-columns:repeat(2,minmax(0,1fr))}.editorial img{height:430px}button,.button{display:inline-block;cursor:pointer;padding:12px 20px;border:0;border-radius:8px;background:#244c3d;color:#fff;font:inherit;text-decoration:none;min-height:48px}button.secondary{background:#dfdacd;color:#20241e}input,textarea,select{display:block;width:100%;max-width:560px;font:inherit;padding:12px;border:1px solid #728074;border-radius:6px;margin:6px 0 24px;background:#fff;color:#18291e}label{display:block;margin:12px 0}.row{display:flex;gap:12px;align-items:center;flex-wrap:wrap}article{min-width:0}.small{font-size:.88rem}form{margin:28px 0}fieldset{border:1px solid #879183;padding:20px;max-width:650px}legend{padding:0 8px}.message{padding:12px 0;min-height:36px}:focus-visible{outline:3px solid #e85d32;outline-offset:4px}.badge{padding:5px 10px;background:#e3ddcb;color:#31382f;font-size:.83rem;border-radius:5px}.skip{position:absolute;left:-999px}.skip:focus{left:12px;top:12px;background:white;padding:12px;z-index:4}footer{margin-top:48px;font-size:.9rem}dialog{max-width:90vw;border:none;border-radius:12px}dialog img{max-width:75vw;max-height:70vh}img{max-width:100%}@media(max-width:700px){header,main,footer{padding:20px}.gallery,.editorial{grid-template-columns:1fr}.gallery img{height:auto;aspect-ratio:4/3}h1{margin-top:20px}nav{gap:12px}header{align-items:flex-start}h1{font-size:3.2rem}}@media(prefers-reduced-motion:reduce){*{scroll-behavior:auto}}
:root{color-scheme:dark;--bg:#17181b;--fg:#f2f3f5;--muted:#afb3bb;--surface:#23252a;--field:#1d1f23;--border:#444952;--control:#797f8a;--accent:var(--composer-accent)}:root[data-theme=light]{color-scheme:light;--bg:#fff;--fg:#22252b;--muted:#5c616a;--surface:#f2f2f2;--field:#fff;--border:#d2d2d2;--control:#777;--accent:var(--composer-accent)}body,body.midnight{background:var(--bg);color:var(--fg);font-size:16px}header,main,footer{max-width:1248px;padding:24px 32px}header{flex-wrap:wrap;border-color:var(--border)}header>a{text-decoration:none;font-family:Space,sans-serif;font-size:22px}h1{font-size:3.5rem;max-width:18ch;margin:28px 0 18px}h2{font-size:1.6rem}main{padding-top:36px}.lede{font-size:20px;color:var(--muted);max-width:58ch}.small{color:var(--muted)}input::placeholder,textarea::placeholder{color:var(--muted);opacity:1}input,textarea,select{background:var(--field);color:var(--fg);border-color:var(--control)}button,.button{background:var(--accent);color:var(--bg);font-size:15px;font-weight:600}:root[data-theme=light] button:not(.secondary),:root[data-theme=light] .button{color:white}button.secondary{background:var(--surface);color:var(--fg);border:1px solid var(--control)}.badge{background:var(--surface);color:var(--muted)}.gallery{gap:28px;margin:32px 0 40px}.gallery img{height:auto;aspect-ratio:4/3;object-fit:cover;border-radius:8px}.editorial img{aspect-ratio:4/3}.gallery article{padding-bottom:20px;}.gallery h3{font-size:20px}.gallery a{display:block;color:inherit;text-decoration:none}.gallery img{transition:box-shadow .16s ease}.gallery a:hover h3{text-decoration:none}@media(hover:hover){.gallery a:hover h3{color:var(--accent)}.gallery a:hover img{box-shadow:0 10px 20px -9px var(--drop)}.compact-link:hover .compact-title{color:var(--accent)}.compact-link:hover .link-direction svg{transform:translateX(3px)}}.gallery a:active h3,.compact-link:active .compact-title{color:var(--accent)}.link-direction svg{transition:transform .16s ease}footer{border-color:var(--border);color:var(--muted)}:focus-visible{outline-color:var(--accent)}button:hover,.button:hover{filter:brightness(1.1)}.row{gap:12px}.mini-cover{height:auto;display:block;width:100%;max-height:340px;object-fit:cover;aspect-ratio:2.6;border-radius:8px;margin:24px 0 32px}@media(max-width:740px){header,main,footer{padding:20px}h1{font-size:2.5rem;max-width:16ch}main{padding-top:24px}.lede{font-size:18px}.mini-cover{aspect-ratio:1.7;max-height:none}}
header{gap:16px 24px}header nav{gap:8px 20px}header nav a{display:inline-flex;align-items:center;min-height:44px;white-space:nowrap}header nav a[aria-current]{color:var(--accent);text-decoration-thickness:2px}.composition-home{white-space:nowrap;line-height:1.2}.composition-home span{display:block;font:13px/1.5 system-ui;color:var(--muted);margin-top:4px}h1{max-width:24ch;font-size:clamp(2.5rem,4.5vw,3.5rem);text-wrap:balance}header .app-tools{margin-left:auto;flex-wrap:nowrap}.detail-media{display:block;width:100%;height:auto;aspect-ratio:4/3;object-fit:contain;background:var(--surface);border-radius:8px}.app-tools kbd{display:none}@media(max-width:1100px){header{align-items:flex-start}header nav{order:3;width:100%}}@media(max-width:600px){header,main,footer{padding:18px 20px}header{gap:12px}header .app-tools{width:100%;margin-left:0;justify-content:flex-start;gap:8px;flex-wrap:wrap}header .app-tools a{display:none}header>a:not(.composer-return--secondary){width:auto}header nav{gap:8px 18px}header nav a{font-size:14px}main{padding-top:24px}.gallery{gap:24px}}
.about-app{margin:40px 0 12px;padding-top:20px}.about-app summary{cursor:pointer;font-weight:600;min-height:44px;padding:8px 0}.gallery-controls{display:flex;gap:20px;max-width:760px;margin:28px 0 0}.gallery-controls label{flex:1;font-size:14px;margin:0}.gallery-controls input,.gallery-controls select{margin-bottom:12px;max-width:none}.gallery-empty{min-height:40px}.link-preview{min-height:180px;display:flex;flex-direction:column;justify-content:center;gap:12px;padding:28px;background:var(--surface);border-radius:8px;overflow-wrap:anywhere}.link-preview span{font-size:13px;color:var(--muted)}.link-preview strong{font:500 22px/1.3 Space,system-ui}@media(max-width:600px){.gallery-controls{flex-direction:column;gap:8px}}
.collection-section [data-gallery-item],.collection-section .link-preview strong{min-width:0;overflow-wrap:anywhere}
.collection-hero{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.08fr);gap:clamp(28px,5vw,64px);align-items:center;padding:20px 0 48px;}.collection-copy{min-width:0}.collection-kicker{font:600 13px/1.5 Space,system-ui;letter-spacing:.06em;color:var(--accent);margin:0 0 18px}.collection-hero h1{font-size:clamp(2.5rem,4.6vw,4.4rem);line-height:1.04;max-width:14ch;margin:0 0 24px;overflow-wrap:anywhere}.collection-hero .lede{font-size:clamp(18px,1.5vw,21px);margin:0 0 24px;line-height:1.55}.collection-hero figure{margin:0;min-width:0}.collection-art{display:block;width:100%;height:auto;aspect-ratio:1/1;max-width:560px;border:1px solid var(--border);border-radius:6px}.collection-hero figcaption{font-size:12px;color:var(--muted);margin-top:10px}.collection-actions{display:flex;gap:12px 20px;align-items:center;flex-wrap:wrap}.collection-actions>a:not(.button){display:inline-flex;align-items:center;min-height:44px;font-size:14px}.collection-note{font-size:13px;color:var(--muted);margin:16px 0 0}.collection-heading{display:flex;justify-content:space-between;align-items:baseline;gap:20px;margin-top:36px}.collection-heading h2{margin:0;font-size:24px}.collection-heading p{margin:0;font-size:14px;color:var(--muted)}.collection-section{scroll-margin-top:24px}.collection-context{padding:20px 0 0;font-size:14px;color:var(--muted)}.collection-context p{max-width:74ch}.collection-context a{color:var(--fg)}.collection-section .gallery-controls{margin-top:20px}.collection-section .gallery{margin-top:24px}.collection-empty{padding:32px;background:var(--surface);border:1px solid var(--border);border-radius:8px;grid-column:1/-1}.collection-empty h3{margin:0 0 12px}.collection-empty p{margin:0}
@media(max-width:820px){.collection-hero{grid-template-columns:1fr;gap:28px;padding-top:12px;padding-bottom:28px}.collection-hero h1{max-width:20ch;font-size:clamp(2.5rem,7vw,3.8rem)}.collection-hero .lede{max-width:52ch}.collection-hero figure{max-width:560px}.collection-heading{align-items:flex-start;flex-direction:column;gap:8px;margin-top:28px}.collection-empty{padding:24px}}

.profile-tags{max-width:820px;margin-block:48px}.profile-tag-list{display:flex;flex-wrap:wrap;align-items:flex-start;gap:8px 24px;list-style:none;padding:0;margin:16px 0}.profile-tag-list>li{max-width:100%;min-width:0}.profile-tag-plain,.profile-tag-list summary{display:flex;align-items:center;min-height:44px;padding:8px 0;gap:12px;font-weight:600;overflow-wrap:anywhere}.profile-tag-list summary{cursor:pointer;list-style:none;border-bottom:0}.profile-tag-list summary::-webkit-details-marker{display:none}.profile-tag-list summary svg{flex:none;color:var(--accent);transition:transform .18s ease-out}.profile-tag-list details[open]{width:min(30rem,calc(100vw - 80px))}.profile-tag-list details[open] summary svg{transform:rotate(180deg)}.profile-tag-context{padding:4px 0 16px;max-width:65ch;overflow-wrap:anywhere}.profile-tag-context p{margin:12px 0 0}.profile-tag-context .small{display:block;color:var(--muted)}.profile-tag-description{white-space:pre-wrap}.tag-studio{margin-block:48px;padding-top:8px;}.tag-studio>p{max-width:68ch}.tag-studio [data-tag-list]>article{padding:20px 0;}.tag-studio h3{overflow-wrap:anywhere}.tag-studio [data-tag-list] h3{margin:0 0 8px}.tag-studio [data-tag-list] p{margin:0 0 12px}.tag-studio form{margin-top:32px;max-width:680px}.tag-studio form input,.tag-studio form textarea,.tag-studio form select{max-width:none}.tag-studio :is([data-tag-help],[data-tag-reference-error]):empty{display:none}.tag-studio [data-tag-help]{margin-top:4px}.tag-studio [aria-invalid="true"]{border-color:var(--accent)}.tag-studio [data-tag-preview-output] h3{margin-top:0}.tag-studio [data-tag-preview-output] p{white-space:pre-wrap;overflow-wrap:anywhere}.tag-studio .tag-references{margin-block:20px}.tag-studio .tag-references>summary{cursor:pointer;min-height:44px;padding-block:10px}.tag-studio .card-edit-conflict{padding-block:16px}.tag-studio .card-edit-conflict dd{white-space:pre-wrap}@media(prefers-reduced-motion:reduce){.profile-tag-list summary svg{transition:none}}
.achievements{margin-block:48px}.achievement-list{list-style:none;padding:0;max-width:820px;margin:24px 0}.achievement-list>li{display:grid;grid-template-columns:24px minmax(0,1fr);gap:16px;padding:24px 0;}.achievement-list .link-symbol{align-self:start;margin-top:3px}.achievement-list h3{font:600 22px/1.3 Space,system-ui;margin:0;overflow-wrap:anywhere}.achievement-list h3 a{display:inline;overflow-wrap:anywhere}.achievement-list h3 svg{margin-left:8px;vertical-align:middle}.achievement-date{display:block;color:var(--muted);font-size:14px;margin-top:8px}.achievement-list p{max-width:68ch;margin:12px 0 0;white-space:pre-wrap;overflow-wrap:anywhere}.achievement-studio{margin-block:48px;padding-top:8px;}.achievement-studio>p{max-width:68ch}.achievement-studio [data-achievement-list]>article{padding:20px 0;}.achievement-studio h3{overflow-wrap:anywhere}.achievement-studio [data-achievement-list] h3{margin:0 0 8px}.achievement-studio [data-achievement-list] p{margin:0 0 12px}.achievement-studio form{margin-top:32px;max-width:680px}.achievement-studio form input,.achievement-studio form textarea,.achievement-studio form select{max-width:none}.achievement-studio [data-achievement-preview-output] h3{margin-top:0}.achievement-studio [data-achievement-preview-output] p{white-space:pre-wrap;overflow-wrap:anywhere}.achievement-studio .card-edit-conflict{padding-block:16px}.achievement-studio .card-edit-conflict dd{white-space:pre-wrap}
#cards>article{padding:24px 0;}#cards h3{margin:0 0 8px;overflow-wrap:anywhere}.card-editor{max-width:680px;margin:16px 0}.card-editor summary{cursor:pointer;min-height:44px;padding:8px 0;font-weight:600}.card-editor form{margin:12px 0 24px}.card-editor label{font-size:14px}.card-editor input,.card-editor textarea,.card-editor select{max-width:none}.card-edit-conflict{margin-block:20px;overflow-wrap:anywhere}.card-edit-conflict dt{font-weight:600}.card-edit-conflict dd{margin:0 0 16px}.card-actions{margin-top:16px}.card-draft-preview{background:var(--surface);border:1px solid var(--border);padding:24px;margin-top:20px;border-radius:8px}.card-draft-preview p{margin:0 0 16px}.card-draft-preview a{display:flex;flex-direction:column;gap:8px;text-decoration:none;overflow-wrap:anywhere}.card-draft-preview a strong{font:600 22px/1.3 Space,system-ui}.card-draft-preview a small{color:var(--muted)}button:disabled{opacity:.6;cursor:wait}
.profile-handle{color:var(--accent);font-size:16px;margin:-10px 0 20px;overflow-wrap:anywhere}.profile-social{display:flex;gap:8px 20px;flex-wrap:wrap;margin:0 0 22px}.profile-social a{display:inline-flex;align-items:center;gap:6px;min-height:44px;font-size:14px}.profile-social svg{width:15px;height:15px}.profile-share{margin-top:20px;display:flex;gap:10px;align-items:center;flex-wrap:wrap}.profile-share button{font-size:14px;padding:9px 14px;min-height:44px}.profile-share p{flex-basis:100%;margin:0;font-size:14px;color:var(--muted)}.profile-share p:empty{display:none}.profile-share label{width:100%;font-size:14px}.profile-share input{max-width:none}.link-symbol{display:inline-flex;align-items:center;justify-content:center;flex-shrink:0;color:var(--accent)}.gallery.compact{display:flex;flex-direction:column;gap:0;max-width:820px}.gallery.compact article{padding:0}.compact-link{display:flex!important;gap:18px;align-items:center;padding:24px 0;text-decoration:none}.compact-link:hover .compact-title{text-decoration:none;text-underline-offset:5px}.compact-copy{display:flex;flex-direction:column;gap:8px;min-width:0;flex:1;overflow-wrap:anywhere}.compact-title{font:500 24px/1.3 Space,system-ui}.compact-description{font:16px/1.5 system-ui;color:var(--muted)}.compact-destination{font-size:13px;color:var(--muted)}.link-direction{display:flex;flex-shrink:0;color:var(--muted)}.profile-check{display:flex;gap:10px;align-items:center;min-height:44px}.profile-check input{width:20px;height:20px;flex-shrink:0;margin:0;accent-color:var(--accent)}[data-presentation-card]{max-width:440px;margin:18px 0}[data-presentation-card]>label{font-size:14px}[data-presentation-card] select{max-width:220px}[data-presentation-card] p{font-size:14px;color:var(--muted)}[data-presentation-card] p:empty{display:none}@media(max-width:600px){.compact-link{gap:14px;padding:22px 0}.compact-title{font-size:21px}.compact-description{font-size:15px}.profile-social{gap:8px 16px}.profile-share{align-items:flex-start}.profile-share button{flex:none}}


.share-card-comparison{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,280px),1fr));gap:24px;max-width:900px}.share-card-comparison figure{margin:12px 0}.share-card-comparison img{display:block;width:100%;height:auto;aspect-ratio:1200/630;object-fit:contain;background:var(--surface);border:1px solid var(--border)}.share-card-comparison figcaption{font-size:14px;margin-bottom:8px}#share-card-studio{padding-block:16px;margin-block:32px}#share-card-studio code{overflow-wrap:anywhere}#share-card-studio input[type=file]{max-width:100%}
.profile-portability{max-width:820px;margin:32px 0;padding-block:20px;}.profile-portability summary{cursor:pointer;min-height:44px;display:list-item;padding-block:10px;font-weight:600}.profile-portability h3{font-size:22px;margin-top:32px}.profile-portability input[type=file]{max-width:100%;min-width:0}.profile-portability dl{max-width:68ch}.profile-portability dl>div{padding-block:16px;}.profile-portability dt{font-weight:600}.profile-portability dd{margin:8px 0;white-space:pre-wrap;overflow-wrap:anywhere}.profile-portability [data-portability-status]:empty{display:none}
.usage-proof{max-width:820px;margin-block:48px;padding-top:20px;}.usage-proof-totals,.usage-summary{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,180px),1fr));gap:16px;margin:20px 0}.usage-proof-totals div,.usage-summary div{padding:18px;background:var(--surface);border:1px solid var(--border);border-radius:8px}.usage-proof-totals dt,.usage-summary dt{font-size:14px;color:var(--muted)}.usage-proof-totals dd,.usage-summary dd{margin:6px 0 0;font:600 30px/1.1 Space,system-ui}.usage-proof-window,.usage-proof-definition{font-size:14px;color:var(--muted)}.usage-studio{max-width:820px;margin-block:48px;padding-top:8px;}.usage-studio>p{max-width:68ch}.usage-heading{display:flex;justify-content:space-between;align-items:baseline;gap:20px;flex-wrap:wrap}.usage-heading h2{margin-bottom:0}.usage-windows{display:flex;gap:16px;flex-wrap:wrap}.usage-windows a{display:inline-flex;align-items:center;min-height:44px;font-size:14px}.usage-windows a[aria-current]{color:var(--accent);text-decoration:underline}.usage-links{padding-left:22px;max-width:68ch}.usage-links li{padding:6px 0;overflow-wrap:anywhere}.usage-daily summary{cursor:pointer;min-height:44px;padding-block:10px;font-weight:600}.usage-daily table{width:100%;border-collapse:collapse;font-size:14px}.usage-daily caption{text-align:left;color:var(--muted);padding-bottom:12px}.usage-daily th,.usage-daily td{text-align:left;padding:10px 8px;border-bottom:1px solid var(--border);vertical-align:middle}.usage-daily thead th{color:var(--muted);font-weight:600}.usage-bar{display:block;height:5px;background:var(--accent);border-radius:2px;margin-bottom:5px}.usage-studio [data-usage-status]{min-height:1.4em}.usage-studio [data-usage-status]:empty{display:none}
`;
export function html(
  title: string,
  body: string,
  base: string,
  kind: string,
  theme = "daylight",
  description = "Independent mini-app. Original source, your configuration.",
  publicOrigin = "https://example.invalid",
  pagePath = "/",
  mediaOrigin = publicOrigin,
  profile:Record<string,any> = {},
) {
  const origin = new URL(publicOrigin).origin;
  const imageURL=(value:unknown,fallback:string)=>{try{const u=new URL(String(value));if(u.protocol==='https:'&&!u.username&&!u.password&&u.href.length<=2048&&/^[a-zA-Z0-9.:/\[\]-]+$/.test(u.origin))return u.href;}catch{}return fallback;};
  const defaultShareImage=origin+base+'/brand/linkarooie-share-20261018.jpg';
  const generated=profile._shareCard?.image;
  const generatedActive=generated&&/^\/brand\/generated\/profile-[a-f0-9]{64}\.png$/.test(generated.path)&&(profile.shareImage===origin+generated.path||profile.shareImage===profile._shareCardOrigin+generated.path);
  const shareImage=generatedActive?origin+base+(pagePath.startsWith('/p/')?pagePath.slice(0,-1):'')+generated.path:imageURL(profile.shareImage,defaultShareImage);
  const socialTitle=profile.shareTitle||title,socialDescription=profile.shareDescription||description;
  const imageAlt=generatedActive?String(generated.alt):profile.shareImage?(profile.shareAlt||title+' · '+description):'Linkarooie: a lime kangaroo selects an orange cassette in a purple workshop. Keep the good stuff together.';
  const shareImageMeta=generatedActive?'<meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta property="og:image:type" content="image/png">':shareImage===defaultShareImage?'<meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta property="og:image:type" content="image/jpeg">':'';
  const imageOrigins=[...new Set(['avatar','banner','shareImage'].map(key=>imageURL(profile[key],origin)).map(value=>new URL(value).origin))].join(' ');
  const canonical = origin + base + (pagePath === "/" ? "/" : pagePath);
  const themeKey = base ? "composer-theme" : kind + ":reader-theme";
  const mountedReader = Boolean(base) && pagePath !== "/owner";
  const linkarooieBrand = `<a class="linkarooie-brand" href="${base}/"><img src="${base}/brand/linkarooie-icon-20261018-96.png" width="40" height="40" alt=""><span>Link<em>arooie</em></span></a>`;
  const headerBrand = base && !mountedReader
    ? `<a class="composer-return composition-home" href="/"><img src="${base}/brand/composer-icon-20261022b-96.png" width="28" height="28" alt=""><span><span class="composer-name">App Composer</span><span class="composer-context">Linkarooie</span></span></a>`
    : linkarooieBrand;
  const nonce = btoa(
    String.fromCharCode(...crypto.getRandomValues(new Uint8Array(16))),
  );
  return new Response(
    `<!doctype html><html lang="en" data-app="${kind}" data-profile-accent="${escape(profile.accent||"")}" data-theme-key="${themeKey}" data-theme="${theme === "midnight" ? "dark" : "light"}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><title>${escape(title)}</title><meta name="description" content="${escape(description)}"><link rel="canonical" href="${escape(canonical)}">${pagePath === "/owner" ? '<meta name="robots" content="noindex,nofollow">' : ""}<meta name="theme-color" content="#17181b"><script nonce="${nonce}">if(${theme==="system"}&&matchMedia("(prefers-color-scheme:dark)").matches)document.documentElement.dataset.theme="dark";try{const saved=localStorage.getItem(${JSON.stringify(themeKey)});if(saved==="light"||saved==="dark")document.documentElement.dataset.theme=saved;}catch{}</script><link rel="preload" href="${base}/brand/space-latin-20261018.woff2" as="font" type="font/woff2" crossorigin><link rel="icon" type="image/png" sizes="32x32" href="${base}/brand/linkarooie-icon-20261018-32.png"><link rel="icon" type="image/png" sizes="48x48" href="${base}/brand/linkarooie-icon-20261018-48.png"><link rel="apple-touch-icon" sizes="180x180" href="${base}/brand/linkarooie-icon-20261018-180.png"><meta property="og:type" content="website"><meta property="og:url" content="${escape(canonical)}"><meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${escape(socialTitle)}"><meta name="twitter:description" content="${escape(socialDescription)}"><meta name="twitter:image" content="${escape(shareImage)}"><meta name="twitter:image:alt" content="${escape(imageAlt)}"><meta property="og:title" content="${escape(socialTitle)}"><meta property="og:description" content="${escape(socialDescription)}"><meta property="og:image" content="${escape(shareImage)}"><meta property="og:image:alt" content="${escape(imageAlt)}">${shareImageMeta}<link rel="stylesheet" href="${base}/brand/navigation.css"><link rel="stylesheet" href="${base}/brand/launcher.css"><link rel="stylesheet" href="${base}/brand/page-share.css"><style>${(style+creatorStyle).replaceAll("url('/brand/", `url('${base}/brand/`)}</style><link rel="stylesheet" href="${base}/brand/theme-control.css"></head><body class="${escape(theme)}"><a class="skip" href="#main">Skip to content</a><header${pagePath === "/owner" ? "" : ' class="creator-header"'}>${headerBrand}${base || pagePath !== "/owner" ? "" : `<a class="composer-return composer-return--secondary" href="https://composer.loftwah.com/"><img src="${base}/brand/composer-icon-20261022b-96.png" width="28" height="28" alt=""><span>App Composer</span></a>`}${base || pagePath === "/owner" ? `<nav aria-label="${base ? "Collection navigation" : "App navigation"}">${base ? `<a href="/guestbook/" ${kind === "guestbook" ? 'aria-current="page"' : ""}>Guestbook</a><a href="/showcase/" ${kind === "showcase" ? 'aria-current="page"' : ""}>Linkarooie</a>${mountedReader ? '<a href="/">App Composer</a>' : ""}` : '<a href="https://composer.loftwah.com/">App Composer</a>'}${pagePath === "/owner" ? `<a href="${base}/owner" aria-current="page">Owner studio</a>` : ""}</nav>` : ""}<div class="app-tools"><button type="button" class="secondary" data-open-apps aria-haspopup="dialog" title="Apps and shortcuts (Ctrl/Cmd+K)"><svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect width="18" height="18" x="3" y="3" rx="2"/><path d="M3 9h18M3 15h18M9 3v18M15 3v18"/></svg>Apps <kbd>⌘K / Ctrl K</kbd></button><button type="button" class="theme-control secondary" id="reader-theme" aria-label="Dark theme" aria-pressed="true" title="Switch to light theme"><svg data-theme-glyph="dark" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79Z"/></svg><svg data-theme-glyph="light" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42M4.93 19.07l1.42-1.42m11.3-11.3 1.42-1.42"/></svg></button></div></header><dialog data-composer-home="https://composer.loftwah.com/" id="app-navigation" aria-labelledby="app-navigation-title"><div class="dialog-heading"><h2 id="app-navigation-title">Apps and shortcuts</h2><button type="button" data-close-apps autofocus>Close</button></div><label>Find an app or task<input type="search" placeholder="Search by name or task" autocomplete="off"></label><div class="launcher-feedback"><div class="launcher-filters" role="group" aria-label="Filter results"><button type="button" data-scope="all">All</button><button type="button" data-scope="apps">Apps</button></div><p class="small" role="status" aria-live="polite"></p><button type="button" data-reset-search hidden>Clear search</button></div><ul><li data-destination data-local-launcher-group="apps" data-catalogue="guestbook" data-keywords="guestbook photos postcards contribute moderation"><a href="${base ? "/guestbook/" : "https://guestbook.loftwah.com"}"><img src="${base}/brand/apps/herethere-small-20261018.webp" width="40" height="40" alt=""><span>Here / there<small>Photo guestbook</small></span></a></li><li data-destination data-local-launcher-group="apps" data-catalogue="showcase" data-keywords="showcase profile links collection"><a href="${base ? "/showcase/" : "https://showcase.loftwah.com"}"><img src="${base}/brand/apps/linkarooie-small-20261018.webp" width="40" height="40" alt=""><span>Linkarooie<small>Curated collection</small></span></a></li><li data-destination><a href="https://share.loftwah.com"><img src="${base}/brand/apps/linkcheck-small-20261018.webp" width="40" height="40" alt=""><span>Link Check<small>SEO and sharing</small></span></a></li><li data-destination><a href="https://ready.loftwah.com"><img src="${base}/brand/apps/hello-small-20261018.webp" width="40" height="40" alt=""><span>Hello World<small>Deployment reference</small></span></a></li><li data-destination><a href="https://ai.loftwah.com"><img src="${base}/brand/apps/carryforward-small-20261018.webp" width="40" height="40" alt=""><span>Carry / forward<small>Portable assistant memory</small></span></a></li><li data-destination><a href="https://ldraw.loftwah.com/"><img src="${base}/brand/apps/ldraw-tile-c9c2339a1296-d2e0dc4b-r2-96.webp" width="40" height="40" alt=""><span>LDraw<small>Editable diagrams</small></span></a></li><li data-destination><a href="https://composer.loftwah.com/ready">Get Ready<small>Composer task</small></a></li><li data-destination><a href="https://composer.loftwah.com/init">Init<small>Composer task</small></a></li></ul></dialog><main id="main">${body.replaceAll("<script>", '<script nonce="' + nonce + '">')}${pagePath === "/" ? '<details class="about-app"><summary>About Linkarooie</summary><p>A curated page for projects, favourite links and approved community photos. Search the collection when there is more than one item, or show just photos or links. Each featured photo opens its original guestbook entry.</p><p>Where the owner links a Guestbook, <strong>Leave a note</strong> opens the independent Guestbook short postcard form only while it accepts guest postcards. Every note waits there for owner review. Approval makes it public in the Guestbook; featuring it here is a separate choice, and hiding it at the source removes it from both views.</p><p>An invited owner uses the studio to add cards, choose approved photos, arrange the collection and change its title, introduction, theme and layout. Linked photos are checked against their source on every request; private or unavailable contributions stay hidden.</p><a href="https://composer.loftwah.com/init">Prepare your own configuration in Init</a></details>' : ""}</main><footer><a href="https://composer.loftwah.com/">App Composer</a> · Linkarooie by Loftwah · <a href="https://github.com/loftwah/app-composer-${kind}">Own the source</a></footer><script nonce="${nonce}" src="${base}/brand/navigation.js"></script><script nonce="${nonce}" src="${base}/brand/launcher.js"></script><script type="module" src="${base}/brand/page-performance.mjs"></script></body></html>`,
    {
      headers: {
        "Content-Type": "text/html; charset=utf-8",
        "Cache-Control": "no-store",
        "X-Content-Type-Options": "nosniff",
        "Referrer-Policy": "strict-origin-when-cross-origin",
        "Content-Security-Policy": `default-src 'self'; script-src 'self' 'nonce-${nonce}' https://static.cloudflareinsights.com/beacon.min.js; style-src 'self' 'unsafe-inline'; img-src 'self' ${pagePath==='/owner'?'blob:':''} ${new URL(mediaOrigin).origin} ${imageOrigins}; connect-src 'self'; font-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'`,
      },
    },
  );
}
export function client(base: string, _cookie: string) {
  return `<script type="module" data-owner-client data-base="${escape(base)}" src="${base}/brand/owner.js"></script>`;
}

export async function identityRevision(config:Record<string,unknown>){
 const bytes=new TextEncoder().encode(JSON.stringify(config,Object.keys(config).sort()));
 return Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",bytes)),n=>n.toString(16).padStart(2,"0")).join("");
}
export function configForm(c: Record<string, any>,revision="") {
  return `<form id="config" data-identity-revision="${escape(revision)}"><fieldset><legend>Make it yours</legend><label>Title<input name="title" maxlength="80" value="${escape(c.title)}" required></label><label>Introduction<textarea name="intro" maxlength="240">${escape(c.intro)}</textarea></label><details class="heading-check" hidden><summary>Compare title and introduction</summary><div><section><strong>Saved at page load</strong><h3>${escape(c.title)}</h3><p>${escape(c.intro)}</p></section><section><strong>In the form</strong><h3 data-preview-name></h3><p data-preview-intro></p></section></div><p class="small">Choose <strong>Save configuration</strong> to update the public page. Card drafts stay private until you publish them.</p></details><label>Theme<select name="theme"><option ${c.theme === "daylight" ? "selected" : ""}>daylight</option><option ${c.theme === "midnight" ? "selected" : ""}>midnight</option><option ${c.theme==="system"?"selected":""}>system</option></select></label><label>Layout<select name="layout"><option ${c.layout === "grid" ? "selected" : ""}>grid</option><option ${c.layout === "editorial" ? "selected" : ""}>editorial</option><option ${c.layout === "compact" ? "selected" : ""}>compact</option><option ${c.layout === "profile" ? "selected" : ""}>profile</option></select></label><details><summary>Profile &amp; social links</summary><p class="small">The introduction appears first. Add a longer bio if you need it.</p>${profileFields.map(field=>`<label>${field.label}<input name="${field.key}" ${field.key==='handle'?'':'type="url" pattern="https://.*"'} maxlength="${field.maxLength}" value="${escape(c[field.key]??'')}" ${field.key==='handle'?'placeholder="your-handle"':'placeholder="https://"'}></label>`).join('')}<label>Bluesky<input type="url" name="bluesky" value="${escape(c.bluesky||'')}" maxlength="2048"></label>${Object.entries(identityFields).map(([key,[label,max]])=>`<label>${label}${key==='accent'?`<select name="accent">${['','lagoon','orchid','sunset'].map(v=>`<option value="${v}" ${c.accent===v?'selected':''}>${v||'Linkarooie'}</option>`).join('')}</select>`:key==='bio'?`<textarea name="bio" maxlength="1000">${escape(c.bio||'')}</textarea>`:`<input type="${max===2048?'url':'text'}" name="${key}" maxlength="${max}" value="${escape(c[key]||'')}">`}</label>`).join('')}<p class="small">List visible links in order with commas. Choose from ${Object.keys(socials).join(', ')}. Leave blank for the usual order without Bluesky. Type none to hide all.</p></details><button>Save configuration</button><p data-config-message role="status" aria-live="polite"></p></fieldset></form>`;
}
export async function commonAPI(
  req: Request,
  env: BaseEnv,
  path: string,
  base: string,
  name: string,
  defaults:Record<string,unknown>={},
) {
  // This instance can use an existing identity-protected management surface.
  // A redirect grants no app session or API authority; independent installs omit it.
  if ((path === "/owner" || path === "/owner/") && env.OWNER_STUDIO_URL && ["GET", "HEAD"].includes(req.method)) {
    let destination: URL;
    try {
      destination = new URL(env.OWNER_STUDIO_URL);
      if (destination.protocol !== "https:" || destination.username || destination.password || destination.hash || destination.href.length > 2048) throw Error();
      if (destination.origin === new URL(req.url).origin && [path, base + path].includes(destination.pathname)) throw Error();
    } catch {
      return error("The owner management destination needs operator review.", 503);
    }
    return new Response(null, {status:302, headers:{Location:destination.href, "Cache-Control":"no-store", "X-Robots-Tag":"noindex, nofollow"}});
  }
  if (req.method !== "POST") return null;
  if (
    req.headers.get("Origin") !== new URL(req.url).origin &&
    !req.headers.get("Authorization")
  )
    return error("Write origin is not authorised", 403);
  if (path === "/api/login") {
    if (await limited(req, env, "login", 10))
      return error("Too many attempts; try again in 15 minutes", 429);
    const b = await readJSON(req);
    if (!env.OWNER_API_TOKEN || b.token !== env.OWNER_API_TOKEN)
      return error("Owner credential was not accepted", 401);
    return new Response(JSON.stringify({ ok: true }), {
      headers: {
        "Content-Type": "application/json",
        "Cache-Control": "no-store",
        "Set-Cookie": await sessionCookie(env, name, base),
      },
    });
  }
  if (path === "/api/logout")
    return new Response("{}", {
      headers: {
        "Content-Type": "application/json",
        "Cache-Control": "no-store",
        "Set-Cookie":
          name +
          "=; HttpOnly; Secure; SameSite=Strict; Max-Age=0; Path=" +
          (base || "/"),
      },
    });
  if (path === "/api/config") {
    if (!(await authorised(req, env, name)))
      return error("Owner sign-in required", 401);
    const b = await readJSON(req,49152);
    let raw:string|null,previous:Record<string,unknown>;
    try{
      const row=await env.DB.prepare("SELECT value FROM settings WHERE id='config'").first<{value:string}>();
      raw=row?.value??null;
      if(raw!==null&&(typeof raw!=='string'||new TextEncoder().encode(raw).byteLength>65536))throw Error();
      previous=raw===null?{}:JSON.parse(raw);
      if(!previous||typeof previous!=='object'||Array.isArray(previous))throw Error();
    }catch{return error('Saved profile settings need owner review or the connection is unavailable. Nothing was changed.',503);}
    if((b.expectedIdentity!==undefined||Object.keys(identityFields).some(key=>Object.hasOwn(b,key)))&&b.expectedIdentity!==await identityRevision({...defaults,...previous}))return error("Profile settings changed. Refresh and compare before saving again.",409);
    const c = profileConfiguration(b,previous),bytes=JSON.stringify(c);
    if(new TextEncoder().encode(bytes).byteLength>65536)return error('Saved profile settings need owner review. Nothing was changed.',503);
    let saved;
    try{saved=await replaceCollectionSetting(env.DB,'config',raw,bytes);}
    catch{return error('The settings save could not be confirmed. Read the saved settings before trying again.',503);}
    if(!saved)return error('Profile settings changed. Refresh and compare before saving again.',409);
    return json({ ok: true, config: c });
  }
  return null;
}
export function login() {
  return `<h1>Owner studio</h1><p>Sign in to manage your profile. The owner credential grants content and configuration access; it stays separate from public profile links and portable settings.</p><form id="login"><label>Owner credential<input name="token" type="password" autocomplete="current-password" required></label><button>Sign in securely</button></form><p role="status" class="message" aria-live="polite"></p>`;
}
