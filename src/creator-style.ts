export const creatorStyle=`
@font-face{font-family:Inter;src:url('/brand/Inter-Regular.woff2') format('woff2');font-weight:400;font-display:swap}@font-face{font-family:Inter;src:url('/brand/Inter-Bold.woff2') format('woff2');font-weight:600 900;font-display:swap}
:root{--bg:#11151b;--fg:#f5f5f6;--muted:#adb3bf;--surface:#1c232d;--field:#151c25;--border:#343d49;--control:#768296;--accent:#a5fd0e}:root[data-theme=light]{--bg:#fff;--fg:#202432;--muted:#596276;--surface:#f2f2f2;--field:#fff;--border:#d2d2d2;--control:#777;--accent:#7e22ce}
body,h1,h2,h3{font-family:Inter,system-ui,sans-serif}header .linkarooie-brand{display:inline-flex;align-items:center;gap:9px;font:750 24px/1 Inter,system-ui;letter-spacing:-1px}header .linkarooie-brand img{height:40px;width:40px;object-fit:contain;border-radius:7px}header .linkarooie-brand em{color:var(--accent);font-style:normal}a:hover{color:var(--accent)}.composer-return:hover{color:inherit}main{padding-top:24px}.creator-hero{position:relative}.creator-banner{display:block;width:100%;height:auto;aspect-ratio:3/1;object-fit:cover;object-position:center 48%;border-radius:12px}.creator-identity{position:relative;padding:28px 24px 24px;max-width:850px}.creator-identity--bare{padding-top:20px}.creator-identity--bare .creator-avatar{margin-top:0}.creator-avatar{display:block;width:138px;height:138px;object-fit:cover;border:6px solid var(--bg);border-radius:50%;margin:-104px 0 18px;background:var(--surface)}.creator-heading{display:flex;flex-wrap:wrap;align-items:baseline;gap:8px 20px}.creator-heading h1{font-size:clamp(36px,5vw,58px);letter-spacing:-.035em;line-height:1.05;margin:0;max-width:none;text-wrap:pretty;overflow-wrap:anywhere}.creator-handle{color:var(--accent);font-size:18px;margin:0}.creator-bio{font-size:18px;line-height:1.65;max-width:55ch;color:var(--muted);margin:20px 0 16px}.creator-identity .profile-social{gap:8px 22px;margin:8px 0}.creator-identity .profile-social a{font-size:14px;min-height:44px;display:inline-flex;align-items:center;gap:6px}.profile-social svg{width:16px;height:16px}.creator-identity .profile-share{margin-top:16px}.profile-share button{font-size:13px;min-height:44px;padding:8px 14px}.profile-share [data-share-status]:empty{display:none}.creator-jump{display:flex;gap:8px 26px;flex-wrap:wrap;padding:10px 0}.creator-jump a{display:inline-flex;align-items:center;min-height:44px;font-size:15px}.creator-search{display:flex;align-items:end;gap:24px;justify-content:space-between;margin:28px 0 12px}.creator-search label{margin:0;font-size:13px;width:min(100%,440px)}.creator-search input{margin:6px 0 0;max-width:none;padding:10px 12px}.creator-search p{font-size:13px;margin-bottom:10px}.creator-section{scroll-margin-top:24px;margin-block:40px}.creator-section-title{display:flex;align-items:baseline;justify-content:space-between;gap:16px;padding-bottom:14px;margin-bottom:16px}.creator-section-title h2{margin:0;font-size:26px;letter-spacing:-.035em;display:flex;align-items:center;gap:10px}.creator-section-symbol{display:inline-flex;flex:none;color:var(--accent)}.creator-section-title>span{font-size:13px;color:var(--muted)}.creator-featured,.creator-links{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px 24px}.creator-link{display:flex;align-items:center;gap:16px;min-height:116px;padding:18px 16px;border:1px solid transparent;border-bottom-color:var(--border);border-radius:10px;text-decoration:none;transition:background-color .16s ease,border-color .16s ease,color .16s ease;min-width:0;color:inherit}.creator-pick{border-color:var(--border);padding:22px;border-radius:10px;background:var(--surface);height:100%}.creator-link-icon{width:44px;height:44px;display:grid;place-items:center;color:var(--accent);flex:none}.creator-link-icon svg{width:27px;height:27px}.creator-link-image{width:52px;height:52px;object-fit:cover;border-radius:6px;flex:none}.creator-link-copy{display:flex;flex:1;flex-direction:column;min-width:0;gap:5px;overflow-wrap:anywhere}.creator-link-copy strong{font-size:17px;line-height:1.35;letter-spacing:-.015em}.creator-link-copy>span{font-size:14px;font-weight:400;line-height:1.5;color:var(--muted)}.creator-link-copy small{font-size:11px;font-weight:400;color:var(--muted);margin-top:4px}.creator-link-end{display:flex;align-self:stretch;align-items:center;justify-content:space-between;flex-direction:column;gap:20px;color:var(--accent);flex:none}.pick-number{font-size:11px;letter-spacing:.08em;color:var(--muted)}.creator-link-end svg{width:18px;height:18px;transition:transform .16s ease}@media(hover:hover){.creator-link:hover{background:var(--surface);border-color:var(--accent);color:var(--fg)}.creator-link:hover .creator-link-end svg{transform:translateX(3px)}.creator-pick:hover{background:color-mix(in srgb,var(--accent) 8%,var(--surface));border-color:var(--accent)}}.creator-link:focus-visible{outline:2px solid var(--accent);outline-offset:3px;background:var(--surface);border-color:var(--accent);color:var(--fg)}.creator-link:focus-visible .creator-link-end svg{transform:translateX(3px)}.creator-link:active{background:var(--field);border-color:var(--accent);color:var(--fg)}.creator-pick:active{background:color-mix(in srgb,var(--accent) 14%,var(--surface))}.creator-owner{padding-top:24px;margin-top:40px;font-size:13px}.creator-owner a{display:inline-flex;align-items:center;gap:8px;min-height:44px}.creator-owner svg{width:16px}.creator-empty{padding-block:32px}.creator-hero:has(.creator-avatar):not(:has(.creator-banner)) .creator-avatar{margin-top:0}
[hidden]{display:none!important}@media(max-width:700px){.creator-banner{aspect-ratio:2.8/1;object-position:center 42%;border-radius:8px}.creator-identity{padding:14px 4px 18px}.creator-identity--bare{padding-top:16px}.creator-avatar{width:84px;height:84px;border-width:4px;margin-top:-52px;margin-bottom:10px}.creator-heading{gap:4px 12px}.creator-heading h1{font-size:34px}.creator-handle{font-size:15px}.creator-bio{font-size:15px;line-height:1.55;margin-block:12px}.creator-featured,.creator-links{grid-template-columns:1fr;gap:12px}.creator-pick{padding:16px 14px;min-height:112px}.creator-link{gap:12px}.creator-link-icon{width:34px}.creator-jump{flex-wrap:wrap;overflow:visible;gap:4px 18px;padding-block:4px}.creator-jump a{font-size:14px;white-space:nowrap}.creator-search{align-items:start;gap:10px;flex-direction:column}.creator-search p{margin:0}.creator-section{margin-block:24px}.creator-section-title{padding-bottom:10px;margin-bottom:14px}.creator-section-title h2{font-size:21px;gap:8px}.creator-section-symbol svg{width:19px;height:19px}.creator-link-copy strong{font-size:16px}header .linkarooie-brand{font-size:22px}}

header.creator-header{flex-wrap:wrap;align-items:center;gap:10px 16px}
header.creator-header .app-tools{width:auto;flex-wrap:nowrap;margin-left:auto;gap:4px;justify-content:flex-end}
header.creator-header nav{order:3;width:100%;gap:8px 20px}
@media(max-width:700px){header.creator-header{padding-block:12px}header.creator-header .linkarooie-brand{font-size:20px;gap:4px}header.creator-header .linkarooie-brand img{width:30px;height:36px}header.creator-header .app-tools [data-open-apps]{padding-inline:10px}main{padding-top:18px}}

/* A quiet, explicit invitation: the Guestbook owns intake and review, so this
   surface never pretends to be a comment box or an automatic publication. */
.creator-contribution{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:20px clamp(24px,4vw,48px);align-items:center;margin:28px 0 10px;padding:clamp(20px,3vw,28px);border:1px solid var(--border);border-left:4px solid var(--accent);border-radius:10px;background:var(--surface)}
.creator-contribution-kicker{margin:0 0 6px;font:600 12px/1.5 Inter,system-ui;letter-spacing:.08em;text-transform:uppercase;color:var(--accent)}
.creator-contribution h2{margin:0 0 10px;font-size:clamp(22px,2.6vw,28px);line-height:1.15}
.creator-contribution p{margin:0 0 8px;max-width:62ch;color:var(--muted);font-size:15px;line-height:1.6}
.creator-contribution p:last-child{margin-bottom:0}.creator-contribution-state{color:var(--fg)!important;font-weight:600}
.creator-contribution-actions{display:flex;flex-direction:column;align-items:flex-start;gap:10px;min-width:max-content}
.creator-contribution .button{display:inline-flex;align-items:center;gap:8px;min-height:48px}
.creator-contribution-secondary{display:inline-flex;align-items:center;gap:6px;min-height:44px;font-size:14px}
.invitation-studio{margin:32px 0;padding:20px;border:1px solid var(--border);border-radius:8px;background:var(--surface)}
.invitation-studio h2{margin-top:0}
@media(max-width:820px){.creator-contribution{grid-template-columns:1fr;gap:14px;padding:18px;margin-top:22px}.creator-contribution-actions{min-width:0}.creator-contribution-actions .button{width:100%;justify-content:center}}
/* Phone visitors reach a complete featured pick without spending the first
   screen on separate portrait, identity and discovery blocks. */
@media(max-width:700px){
 .creator-identity{display:grid;grid-template-columns:64px minmax(0,1fr);gap:10px 14px;padding:12px 0 16px}
 .creator-avatar{width:64px;height:64px;margin:-36px 0 0;grid-column:1;grid-row:1}
 .creator-heading{grid-column:2;grid-row:1;align-self:center}
 .creator-identity:not(:has(.creator-avatar)) .creator-heading{grid-column:1/-1}
 .creator-identity--bare .creator-avatar{margin:0}
 .creator-heading h1{font-size:30px}
 .creator-bio,.creator-identity .profile-social,.creator-identity .profile-share{grid-column:1/-1;margin:0}
 .creator-search{margin-top:16px}
 .creator-search label{font-size:14px}
 .creator-search input{font-size:16px}
 .creator-section-title{margin-bottom:10px}
}
@media(prefers-reduced-motion:reduce){.creator-link,.creator-link-end svg{transition:none}}

.collection-material{background:var(--surface);border:1px solid var(--control);border-radius:14px;padding:12px 16px}
.collection-find{display:flex;align-items:end;gap:8px 16px;flex-wrap:wrap}
.collection-find>label{flex:1 1 210px;min-width:0}
.collection-find>h2{margin-right:auto}
.collection-material :is(input,select),.collection-material label{margin-bottom:0}
:is(.collection-find,.collection-material)>[data-collection-solid]{min-height:44px;margin:0 0 1px}
[data-collection-solid][aria-pressed=true]{border-color:var(--fg);box-shadow:inset 0 0 0 1px var(--fg)}
.card-actions>[aria-disabled=true]{opacity:.75;cursor:default}
.card-draft-preview:focus{outline:2px solid var(--composer-focus);outline-offset:3px}
.card-draft-preview [data-close-card-preview]{margin-top:16px;min-height:44px}
@supports ((backdrop-filter:blur(12px)) or (-webkit-backdrop-filter:blur(12px))){
  @media(prefers-reduced-transparency:no-preference) and (prefers-contrast:no-preference) and (forced-colors:none){
    :root:not([data-collection-solid]) .collection-material{
      background:color-mix(in srgb,var(--surface) 92%,transparent);
      -webkit-backdrop-filter:blur(12px);backdrop-filter:blur(12px)
    }
  }
}
@media(forced-colors:active){
  [data-collection-solid][aria-pressed=true]{border:2px solid Highlight}
  .card-actions>[aria-disabled=true]{opacity:1;color:GrayText}
  .card-draft-preview:focus{outline-color:Highlight}
}
/* Keep the working surface opaque when the reader requests solid controls. */
@media screen and (forced-colors: none) and (prefers-contrast: no-preference) and (prefers-reduced-transparency: no-preference) {
  :root:not([data-collection-solid]) {
    --lens: rgb(24 32 48 / 68%);
    --shine: rgb(255 255 255 / 30%);
    --edge: rgb(191 221 255 / 14%);
    --drop: rgb(1 9 24 / 26%);
    --light: #17bdbb;
    --sky: radial-gradient(ellipse 65% 33rem at 82% 0, color-mix(in srgb, var(--light) 33%, transparent), transparent),
      radial-gradient(ellipse 46% 31rem at 3% 28rem, #2dd4e022, transparent),
      linear-gradient(157deg, transparent 32%, #82d7ff12 42%, #a4e2ff21 42.15%, transparent 42.45%, transparent 46%, #98abff10 51%, transparent 67%);
    --rim: inset 0 1px 0 var(--shine), inset 1px 0 0 var(--edge), inset -1px -1px 0 var(--edge);
  }
  :root:not([data-collection-solid])[data-theme="light"] {
    --lens: rgb(255 255 255 / 76%);
    --shine: white;
    --edge: rgb(122 152 191 / 23%);
    --drop: rgb(27 57 110 / 11%);
    --light: color-mix(in srgb, #17bdbb 58%, white);
  }
  :root:not([data-collection-solid]) body {
    background-image: var(--sky);
    background-size: 100% 64rem;
    background-repeat: no-repeat;
  }
  :root:not([data-collection-solid]) :is(body > header, .creator-hero, .creator-contribution, .collection-material, .card-draft-preview, .invitation-studio, dialog) {
    background: linear-gradient(122deg, var(--edge), transparent 26%, transparent 76%, rgb(129 195 255 / 8%)), var(--lens);
    box-shadow: var(--rim), 0 14px 38px -9px var(--drop);
    -webkit-backdrop-filter: blur(20px) saturate(145%);
    backdrop-filter: blur(20px) saturate(145%);
  }
  :root:not([data-collection-solid]) :where(header button, .button, .profile-share button, .creator-jump a):not(:disabled, [aria-pressed="true"]) {
    border-radius: 14px;
    background-image: linear-gradient(165deg, rgb(255 255 255 / 17%), transparent 55%, rgb(0 19 48 / 7%));
    box-shadow: var(--rim), 0 5px 11px -3px var(--drop);
  }
  :root:not([data-collection-solid]) :where(header button, .button, .profile-share button, .creator-jump a):enabled:active {
    box-shadow: inset 0 2px 5px var(--drop);
  }
  :root:not([data-collection-solid]) body > header {
    margin-block-start: 12px;
    width: calc(100% - 24px);
    padding-block: 13px;
    border-radius: 24px;
  }
  :root:not([data-collection-solid]) main h1 { letter-spacing: -.04em; text-wrap: balance; }
  :root:not([data-collection-solid]) .creator-hero { border-radius: 24px; padding: 8px; }
  :root:not([data-collection-solid]) .creator-banner { border-radius: 18px; }
  :root:not([data-collection-solid]) .creator-identity { padding-inline: clamp(8px, 2vw, 24px); }
  :root:not([data-collection-solid]) .creator-link {
    background-color: var(--lens);
    box-shadow: var(--rim), 0 9px 24px -9px var(--drop);
    border-radius: 18px;
  }
  :root:not([data-collection-solid]) .creator-link:is(:hover, :focus-visible) { background-color: var(--surface); }
}
`;
