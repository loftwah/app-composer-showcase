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
/* The refraction lives in the interface, outside the artwork and export surfaces. */
@media screen and (forced-colors: none) and (prefers-contrast: no-preference) and (prefers-reduced-transparency: no-preference) {
  :root:not([data-collection-solid]) {
    --lens: #100d29c9;
    --flare: #ff327b;
    --laser: #16faff;
    --glass-ink: #fff;
    --muted: #e2e0f8;
    --veil: linear-gradient(#0c03252b, #0c032554);
    --drop: #0303188c;
    --shine: #ffffffab;
    --sky:
      radial-gradient(ellipse 106% 38% at 16% -10%, transparent 81%, #7223fb6b 93%, #ff2d88a8 98.3%, #ffc595 99%, transparent 99.65%),
      radial-gradient(ellipse 100% 52% at 101% 2%, transparent 64%, #7300fd91 88%, #227fffcc 96%, #40fffbbf 99%, transparent 99.8%),
      radial-gradient(ellipse 66% 52% at -24% 71%, transparent 78%, #a647ff80 94%, #ff47cda8 98%, transparent 99%),
      radial-gradient(ellipse 62% 46% at 96% 46%, #ff288d8c, transparent),
      radial-gradient(ellipse 47% 44% at 3% 13%, #05d6fe80, transparent),
      linear-gradient(145deg, #1e086d, #0d092c 44%, #341074 66%, transparent 98%);
    --refraction:
      radial-gradient(ellipse 66% 145% at -6% -18%, #1ce5ff69, transparent 72%),
      radial-gradient(ellipse 54% 166% at 113% 114%, #ff288568, transparent 83%),
      linear-gradient(117deg, transparent 48%, #a862ff22 66%, #ffffff15 66.35%, transparent 67%);
    --rim: inset 0 1px 0 var(--shine), inset 1px 0 0 #62faffb3, inset -1px -1px 0 #ff74ddba, inset 0 -4px 16px #722bff24;
    --float: -7px 7px 25px -15px #00daffbf, 11px 16px 36px -18px #ff1679ad, 0 21px 35px -14px var(--drop);
  }
  :root:not([data-collection-solid])[data-theme="light"] {
    --lens: #ffffffd9;
    --glass-ink: #160a35;
    --muted: #393254;
    --veil: linear-gradient(#ffffff14, #ffffff55);
    --shine: #fff;
    --drop: #44237343;
    --sky:
      radial-gradient(ellipse 110% 40% at 16% -10%, transparent 86%, #b577ff8f 96%, #ff5cb8b8 98.3%, #ffa566 99%, transparent 99.65%),
      radial-gradient(ellipse 100% 52% at 101% 2%, transparent 75%, #bfaaff80 94%, #00d8f5aa 99%, transparent 99.8%),
      radial-gradient(ellipse 66% 54% at 102% 25%, #ffc7ed, transparent),
      radial-gradient(ellipse 60% 43% at 0 47%, #a2f5ff, transparent),
      linear-gradient(145deg, #ece1ff, #fbfaff 52%, #eddcff 73%, transparent);
    --refraction: linear-gradient(126deg, #5feaff54, transparent 34%, #af70ff1a 68%, #ff46982d);
    --rim: inset 0 2px 0 #fff, inset 1px 0 0 #00c0ff99, inset -1px -1px 0 #f044a387;
  }
  :root:not([data-collection-solid]) body {
    background-image: var(--veil), var(--sky);
    background-size: 100% clamp(60rem, 110vh, 94rem);
    background-repeat: no-repeat;
  }
  :root:not([data-collection-solid]) :is(body > header, .creator-hero, .creator-contribution, .collection-material, .card-draft-preview, .invitation-studio, dialog) {
    background: var(--refraction), var(--lens);
    box-shadow: var(--rim), var(--float);
    -webkit-backdrop-filter: blur(24px) saturate(165%);
    backdrop-filter: blur(24px) saturate(165%);
  }
  :root:not([data-collection-solid]) :where(header button, .button, .profile-share button, .creator-jump a):not(:disabled, [aria-pressed="true"]) {
    border-radius: 14px;
    background-image: linear-gradient(165deg, #fff5, transparent 52%, #d22eff1c);
    box-shadow: var(--rim), 0 6px 14px -4px var(--drop);
  }
  @media (hover: hover) {
    :root:not([data-collection-solid]) :where(header button, .button, .profile-share button, .creator-jump a):not(:disabled):hover {
      box-shadow: var(--rim), -4px 5px 16px -5px var(--laser), 5px 6px 18px -5px var(--flare);
    }
  }
  @media (prefers-reduced-motion: no-preference) {
    :root:not([data-collection-solid]) :where(header button, .button, .profile-share button, .creator-jump a):not(:disabled) {
      transition: translate 180ms ease-out, scale 180ms ease-out, box-shadow 200ms ease-out;
    }
    @media (hover: hover) {
      :root:not([data-collection-solid]) :where(header button, .button, .profile-share button, .creator-jump a):not(:disabled):hover { translate: 0 -2px; }
    }
    :root:not([data-collection-solid]) :where(header button, .button, .profile-share button, .creator-jump a):not(:disabled):active { translate: 0 1px; scale: .97; }
  }
  :root:not([data-collection-solid]) :where(header button, .button, .profile-share button, .creator-jump a):not(:disabled):active {
    box-shadow: inset 0 3px 8px var(--drop);
  }
  :root:not([data-collection-solid]) main h1 {
    color: var(--glass-ink);
    text-shadow: -.035em .03em 0 #00dfff9c, .035em .055em 0 #ff308e92, 0 .16em .35em var(--drop);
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
    background: var(--refraction), var(--lens);
    box-shadow: var(--rim), 0 9px 24px -9px var(--drop);
    border-radius: 18px;
  }
  :root:not([data-collection-solid]) .creator-link:is(:hover, :focus-visible) { background-color: var(--surface); }
}
@media screen {
  main:has(.creator-hero) { padding-top: 18px; }
  :root:not([data-collection-solid]) .creator-hero { border-radius: 30px; padding: 12px; }
  :root:not([data-collection-solid]) .creator-hero .creator-identity { display: grid; grid-template-columns: 88px minmax(0,1fr); gap: 12px 20px; max-width: none; align-items: center; padding: 18px; }
  :root:not([data-collection-solid]) .creator-hero .creator-avatar { width: 88px; height: 88px; margin: 0; border-width: 3px; }
  :root:not([data-collection-solid]) .creator-hero .creator-heading { grid-column: 2; grid-row: 1; }
  :root:not([data-collection-solid]) .creator-hero .creator-heading h1 { font-size: clamp(34px, 5.2vw, 66px); }
  :root:not([data-collection-solid]) .creator-hero :is(.creator-bio,.profile-social,.profile-share) { grid-column: 1/-1; margin: 0; }
  :root:not([data-collection-solid]) .creator-hero .creator-bio { font-size: 17px; line-height: 1.45; }
  :root:not([data-collection-solid]) .creator-hero .profile-social { gap: 0 18px; }
  :root:not([data-collection-solid]) .creator-identity:not(:has(.creator-avatar)) .creator-heading { grid-column: 1/-1; }
  :root:not([data-collection-solid]) .creator-jump { gap: 8px; padding: 18px 0; }
  :root:not([data-collection-solid]) .creator-jump a { padding: 6px 14px; font-size: 14px; color: var(--fg); background-color: var(--lens); }
  :root:not([data-collection-solid]) .creator-jump a:hover { color: var(--accent); }
  .creator-section:has(.creator-featured) { margin-top: 0; }
  @media (min-width: 920px) {
    :root:not([data-collection-solid]) .creator-hero:has(.creator-banner) { display: grid; grid-template-columns: 46% minmax(0,1fr); gap: 18px; }
    :root:not([data-collection-solid]) .creator-hero .creator-banner { align-self: stretch; height: 100%; object-position: 54% center; min-height: 290px; }
    :root:not([data-collection-solid]) .creator-hero .creator-identity { align-content: center; }
  }
  @media (max-width: 919px) {
    :root:not([data-collection-solid]) .creator-hero .creator-identity { grid-template-columns: 66px minmax(0,1fr); gap: 8px 15px; padding: 10px 4px 2px; }
    :root:not([data-collection-solid]) .creator-hero .creator-avatar { width: 62px; height: 62px; margin: -28px 0 7px; }
    :root:not([data-collection-solid]) .creator-hero .creator-identity--bare .creator-avatar { margin: 0; }
    :root:not([data-collection-solid]) .creator-hero .creator-heading { gap: 3px 10px; }
    :root:not([data-collection-solid]) .creator-hero .creator-heading h1 { font-size: clamp(27px,7vw,40px); }
    :root:not([data-collection-solid]) .creator-hero .creator-bio { font-size: 15px; }
    :root:not([data-collection-solid]) .creator-hero .profile-social { gap: 0 13px; }
    :root:not([data-collection-solid]) .creator-hero .profile-social a { font-size: 13px; gap: 3px; }
    :root:not([data-collection-solid]) .creator-jump { display: grid; grid-template-columns: repeat(auto-fit, minmax(76px,1fr)); padding: 12px 0; }
    :root:not([data-collection-solid]) .creator-jump a { justify-content: center; padding: 4px; font-size: 13px; overflow-wrap: anywhere; }
  }
  @media (prefers-reduced-motion:no-preference) and (hover:hover) {
    .creator-link { transition: translate .22s ease-out,box-shadow .22s ease-out; }
    :root:not([data-collection-solid]) .creator-link:is(:hover,:focus-visible) { translate: 0 -4px; box-shadow: var(--rim), 0 7px 0 #93ef18, var(--float); }
  }
}

@media screen and (forced-colors: none) and (prefers-contrast: no-preference) and (prefers-reduced-transparency: no-preference) {
  :root:not([data-collection-solid]) {
    --prism: linear-gradient(102deg, #25fff6, #5a8fff 28%, #f86cff 54%, #b5ff19 81%, #fff1bd);
    --ribbon: radial-gradient(ellipse 94% 84% at 83% 110%, transparent 75%, #45ffbf22 87%, #ff9dda88 88%, transparent 88.6%),
      radial-gradient(ellipse 79% 108% at -25% -55%, transparent 78%, #21ffe43d 92%, #adfffb88 92.6%, transparent 93%);
  }
  :root:not([data-collection-solid]) body {
    background-image: var(--veil), var(--ribbon), var(--sky);
    background-size: 100% clamp(58rem, 110vh, 100rem);
    background-repeat: repeat-y;
  }
  :root:not([data-collection-solid]) :is(.creator-hero) {
    isolation: isolate;
    position: relative;
    background-image: var(--refraction);
    box-shadow: var(--rim), var(--float), inset 0 0 35px #45ffbf22;
  }
  :root:not([data-collection-solid]) :is(.creator-hero)::before {
    content: "";
    position: absolute;
    inset: 0;
    padding: 2px;
    border-radius: inherit;
    pointer-events: none;
    background: var(--prism) 0 0 / 190% 100%;
    mask: linear-gradient(#000 0 0) content-box exclude, linear-gradient(#000 0 0);
  }
  :root:not([data-collection-solid]) :is(.creator-avatar) { box-shadow: 0 0 0 2px #ffffff96, -6px 7px 0 #05eff2, 7px 10px 0 #b5ff19, 0 22px 34px -8px var(--drop); }
  @media (prefers-reduced-motion: no-preference) {
    :root:not([data-collection-solid]) :is(.creator-hero)::before { animation: spectral-edge 2.4s cubic-bezier(.16,.82,.26,1) both; }
    :root:not([data-collection-solid]) :is(.creator-avatar) {
      transition: transform .5s cubic-bezier(.16,.85,.25,1.1), box-shadow .4s;
    }
    @media (hover:hover) {
      :root:not([data-collection-solid]) :is(.creator-hero):is(:hover,:focus-within) :is(.creator-avatar) {
        transform: perspective(55rem) translateY(-5px) rotateY(-6deg) rotateZ(-1.5deg);
        box-shadow: 0 0 0 2px #ffffffb3, -12px 12px 0 #00f5fd, 9px 15px 0 #b5ff19, 0 24px 38px -6px var(--drop);
      }
    }
  }
  @keyframes spectral-edge { from { background-position: 0 0; } to { background-position: 100% 0; } }
}
`;
