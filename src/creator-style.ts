export const creatorStyle=`
.profile-story{white-space:pre-line;overflow-wrap:anywhere;max-width:65ch;line-height:1.55}
:root[data-profile-accent=lagoon][data-theme=dark]{--accent:#6ae9e3}:root[data-profile-accent=lagoon][data-theme=light]{--accent:#00645c}
:root[data-profile-accent=orchid][data-theme=dark]{--accent:#efafff}:root[data-profile-accent=orchid][data-theme=light]{--accent:#801688}
:root[data-profile-accent=sunset][data-theme=dark]{--accent:#ffba80}:root[data-profile-accent=sunset][data-theme=light]{--accent:#992f0e}

@font-face{font-family:Inter;src:url('/brand/Inter-Regular.woff2') format('woff2');font-weight:400;font-display:swap}@font-face{font-family:Inter;src:url('/brand/Inter-Bold.woff2') format('woff2');font-weight:600 900;font-display:swap}
:root{--bg:#11151b;--fg:#f5f5f6;--muted:#adb3bf;--surface:#1c232d;--field:#151c25;--border:#343d49;--control:#768296;--accent:#a5fd0e}:root[data-theme=light]{--bg:#fff;--fg:#202432;--muted:#596276;--surface:#f2f2f2;--field:#fff;--border:#d2d2d2;--control:#777;--accent:#7e22ce}
body,h1,h2,h3{font-family:Inter,system-ui,sans-serif}header .linkarooie-brand{display:inline-flex;align-items:center;gap:9px;font:750 24px/1 Inter,system-ui;letter-spacing:-1px}header .linkarooie-brand img{height:40px;width:40px;object-fit:contain;border-radius:7px}header .linkarooie-brand em{color:var(--accent);font-style:normal}a:hover{color:var(--accent)}.composer-return:hover{color:inherit}main{padding-top:24px}.creator-hero{position:relative}.creator-banner{display:block;width:100%;height:auto;aspect-ratio:3/1;object-fit:cover;object-position:center 48%;border-radius:12px}.creator-identity{position:relative;padding:28px 24px 24px;max-width:850px}.creator-identity--bare{padding-top:20px}.creator-identity--bare .creator-avatar{margin-top:0}.creator-avatar{display:block;width:138px;height:138px;object-fit:cover;border:0;border-radius:50%;margin:-104px 0 18px;background:var(--surface)}.creator-heading{display:flex;flex-wrap:wrap;align-items:baseline;gap:8px 20px}.creator-heading h1{font-size:clamp(36px,5vw,58px);letter-spacing:-.035em;line-height:1.05;margin:0;max-width:none;text-wrap:pretty;overflow-wrap:anywhere}.creator-handle{color:var(--accent);font-size:18px;margin:0}.creator-bio{font-size:18px;line-height:1.65;max-width:55ch;color:var(--muted);margin:20px 0 16px}.creator-identity .profile-social{gap:8px 22px;margin:8px 0}.creator-identity .profile-social a{font-size:14px;min-height:44px;display:inline-flex;align-items:center;gap:6px}.profile-social svg{width:16px;height:16px}.creator-identity .profile-share{margin-top:16px}.profile-share button{font-size:13px;min-height:44px;padding:8px 14px}.profile-share [data-share-status]:empty{display:none}.creator-jump{display:flex;gap:8px 26px;flex-wrap:wrap;padding:10px 0}.creator-jump a{display:inline-flex;align-items:center;min-height:44px;font-size:15px}.creator-search{display:flex;align-items:end;gap:24px;justify-content:space-between;margin:28px 0 12px}.creator-search label{margin:0;font-size:13px;width:min(100%,440px)}.creator-search input{margin:6px 0 0;max-width:none;padding:10px 12px}.creator-search p{font-size:13px;margin-bottom:10px}.creator-section{scroll-margin-top:24px;margin-block:40px}.creator-section-title{display:flex;align-items:baseline;justify-content:space-between;gap:16px;padding-bottom:14px;margin-bottom:16px}.creator-section-title h2{margin:0;font-size:26px;letter-spacing:-.035em;display:flex;align-items:center;gap:10px}.creator-section-symbol{display:inline-flex;flex:none;color:var(--accent)}.creator-section-title>span{font-size:13px;color:var(--muted)}.creator-featured,.creator-links{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px 24px}.creator-link{display:flex;align-items:center;gap:16px;min-height:116px;padding:18px 16px;border:1px solid transparent;border-bottom-color:var(--border);border-radius:10px;text-decoration:none;transition:background-color .16s ease,border-color .16s ease,color .16s ease;min-width:0;color:inherit}.creator-pick{border-color:var(--border);padding:22px;border-radius:10px;background:var(--surface);height:100%}.creator-link-icon{width:44px;height:44px;display:grid;place-items:center;color:var(--accent);flex:none}.creator-link-icon svg{width:27px;height:27px}.creator-link-image{width:52px;height:52px;object-fit:cover;border-radius:6px;flex:none}.creator-link-copy{display:flex;flex:1;flex-direction:column;min-width:0;gap:5px;overflow-wrap:anywhere}.creator-link-copy strong{font-size:17px;line-height:1.35;letter-spacing:-.015em}.creator-link-copy>span{font-size:14px;font-weight:400;line-height:1.5;color:var(--muted)}.creator-link-copy small{font-size:11px;font-weight:400;color:var(--muted);margin-top:4px}.creator-link-end{display:flex;align-self:stretch;align-items:center;justify-content:space-between;flex-direction:column;gap:20px;color:var(--accent);flex:none}.pick-number{font-size:11px;letter-spacing:.08em;color:var(--muted)}.creator-link-end svg{width:18px;height:18px;transition:transform .16s ease}@media(hover:hover){.creator-link:hover{background:var(--surface);border-color:var(--accent);color:var(--fg)}.creator-link:hover .creator-link-end svg{transform:translateX(3px)}.creator-pick:hover{background:color-mix(in srgb,var(--accent) 8%,var(--surface));border-color:var(--accent)}}.creator-link:focus-visible{outline:2px solid var(--accent);outline-offset:3px;background:var(--surface);border-color:var(--accent);color:var(--fg)}.creator-link:focus-visible .creator-link-end svg{transform:translateX(3px)}.creator-link:active{background:var(--field);border-color:var(--accent);color:var(--fg)}.creator-pick:active{background:color-mix(in srgb,var(--accent) 14%,var(--surface))}.creator-owner{padding-top:24px;margin-top:40px;font-size:13px}.creator-owner a{display:inline-flex;align-items:center;gap:8px;min-height:44px}.creator-owner svg{width:16px}.creator-empty{padding-block:32px}.creator-hero:has(.creator-avatar):not(:has(.creator-banner)) .creator-avatar{margin-top:0}
[hidden]{display:none!important}@media(max-width:700px){.creator-banner{aspect-ratio:2.8/1;object-position:center 42%;border-radius:8px}.creator-identity{padding:14px 4px 18px}.creator-identity--bare{padding-top:16px}.creator-avatar{width:84px;height:84px;margin-top:-52px;margin-bottom:10px}.creator-heading{gap:4px 12px}.creator-heading h1{font-size:34px}.creator-handle{font-size:15px}.creator-bio{font-size:15px;line-height:1.55;margin-block:12px}.creator-featured,.creator-links{grid-template-columns:1fr;gap:12px}.creator-pick{padding:16px 14px;min-height:112px}.creator-link{gap:12px}.creator-link-icon{width:34px}.creator-jump{flex-wrap:wrap;overflow:visible;gap:4px 18px;padding-block:4px}.creator-jump a{font-size:14px;white-space:nowrap}.creator-search{align-items:start;gap:10px;flex-direction:column}.creator-search p{margin:0}.creator-section{margin-block:24px}.creator-section-title{padding-bottom:10px;margin-bottom:14px}.creator-section-title h2{font-size:21px;gap:8px}.creator-section-symbol svg{width:19px;height:19px}.creator-link-copy strong{font-size:16px}header .linkarooie-brand{font-size:22px}}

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

main:has(> #manual) > h1 { overflow-wrap: anywhere; }
@media (max-width: 380px) { main:has(> #manual) > h1 { font-size: 1.875rem; } }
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
/* Solid only changes materials. Keep artwork, links and the toggle in place. */
:root[data-collection-solid] .collection-material { background: var(--surface); }

@media screen {
  main:has(.creator-hero) { padding-top: 18px; }
  :root[data-theme] .creator-hero { border-radius: 30px; padding: 12px; }
  :root[data-theme] .creator-hero .creator-identity { display: grid; grid-template-columns: 88px minmax(0,1fr); gap: 12px 20px; max-width: none; align-items: center; padding: 18px; }
  :root[data-theme] .creator-hero .creator-avatar { width: 88px; height: 88px; margin: 0; }
  :root[data-theme] .creator-hero .creator-heading { grid-column: 2; grid-row: 1; }
  :root[data-theme] .creator-hero .creator-heading h1 { font-size: clamp(34px, 5.2vw, 66px); }
  :root[data-theme] .creator-hero :is(.creator-bio,.profile-social,.profile-share) { grid-column: 1/-1; margin: 0; }
  :root[data-theme] .creator-hero .creator-bio { font-size: 17px; line-height: 1.45; }
  :root[data-theme] .creator-hero .profile-social { gap: 0 18px; }
  :root[data-theme] .creator-identity:not(:has(.creator-avatar)) .creator-heading { grid-column: 1/-1; }
  :root[data-theme] .creator-jump { gap: 8px; padding: 18px 0; }
  :root[data-theme] .creator-jump a { padding: 6px 14px; font-size: 14px; color: var(--fg); background-color: var(--surface); }
  .creator-jump a[data-matches]::after {
    content: attr(data-matches);
    font: 700 13px/1.4 ui-monospace, monospace;
    margin-inline-start: 8px;
    padding-inline-start: 8px;
    border-inline-start: 1px solid var(--control);
  }
  :root[data-theme] .creator-jump a:active { transform: translateY(1px); }
  :root[data-theme] .creator-jump a:hover { color: var(--accent); }
  .creator-section:has(.creator-featured) { margin-top: 0; }
  @media (min-width: 920px) {
    :root[data-theme] .creator-hero:has(.creator-banner) { display: grid; grid-template-columns: 46% minmax(0,1fr); gap: 18px; }
    :root[data-theme] .creator-hero .creator-banner { align-self: stretch; height: 100%; object-position: 54% center; min-height: 290px; }
    :root[data-theme] .creator-hero .creator-identity { align-content: center; }
  }
  @media (max-width: 919px) {
    :root[data-theme] .creator-hero .creator-identity { grid-template-columns: 66px minmax(0,1fr); gap: 8px 15px; padding: 10px 4px 2px; }
    :root[data-theme] .creator-hero .creator-avatar { width: 62px; height: 62px; margin: -28px 0 7px; }
    :root[data-theme] .creator-hero .creator-identity--bare .creator-avatar { margin: 0; }
    :root[data-theme] .creator-hero .creator-heading { gap: 3px 10px; }
    :root[data-theme] .creator-hero .creator-heading h1 { font-size: clamp(27px,7vw,40px); }
    :root[data-theme] .creator-hero .creator-bio { font-size: 15px; }
    :root[data-theme] .creator-hero .profile-social { gap: 0 13px; }
    :root[data-theme] .creator-hero .profile-social a { font-size: 13px; gap: 3px; }
    :root[data-theme] .creator-jump { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%,124px),1fr)); padding: 12px 0; }
    :root[data-theme] .creator-jump a { justify-content: center; padding: 4px; font-size: 13px; overflow-wrap: anywhere; }
  }
  @media (prefers-reduced-motion:no-preference) and (hover:hover) {
    .creator-link { transition: translate .22s ease-out,box-shadow .22s ease-out; }
    :root:not([data-collection-solid]) .creator-link:is(:hover,:focus-visible) { translate: 0 -4px; box-shadow: var(--float); }
  }
}

@media screen and (forced-colors: none) and (prefers-contrast: no-preference) {
  :root[data-theme] {
    --sky-base: #0d1116;
    --wash: #163535;
    --highlight: #beff59;
    --panel: color-mix(in srgb, var(--sky-base) 92%, white);
    --float: 0 16px 38px -18px #0009;
    &[data-theme="light"] {
      --sky-base: #f6f8f9;
      --wash: #daf2eb;
      --highlight: #355d0a;
      --panel: white;
      --float: 0 16px 38px -18px #19274238;
    }
    body {
      background-color: var(--sky-base);
      background-image:
        linear-gradient(transparent 40%, var(--sky-base) 99%),
        radial-gradient(ellipse 78% 88% at 80% 0%, var(--wash), transparent);
      background-size: 100% 48rem;
      background-repeat: no-repeat;
    }
    body > header { background: none; padding-block: 16px; }
    main h1 { text-wrap: balance; letter-spacing: -.04em; }
    main h2 { letter-spacing: -.025em; text-wrap: balance; }
    main :is(button, .button) { border-radius: 10px; }
    main :is(input:not([type=checkbox],[type=radio],[type=range]), textarea) { border-radius: 8px; }
    main summary { cursor: pointer; }
    main :is(button, .button):not(:disabled) { min-height: 42px; }
    @media (max-width: 640px) {
      body > header { padding-block: 12px; }
    }
    main:has(.creator-hero) { max-width: 1240px; }
    .creator-hero { padding: 0; background: none; }
    .creator-hero .creator-banner { width: 100%; border-radius: 14px; object-fit: cover; }
    .creator-hero .creator-identity { padding: 0 4px; }
    .creator-hero .creator-handle { color: var(--highlight); }
    .creator-hero .profile-social { row-gap: 4px; }
    .creator-browse .creator-search { display: block; margin: 0; padding: 8px; }
    .creator-browse .collection-find { width: 100%; gap: 8px; }
    .creator-browse .collection-find label { flex: 1 1 130px; width: auto; }
    .creator-browse input[type=search] { margin: 0; width: 100%; min-height: 46px; font-size: 16px; }
    .creator-browse input[type=search]:focus-visible { outline: 2px solid var(--highlight); outline-offset: 2px; }
    .creator-browse .creator-search p { margin: 8px 0 0; }
    .creator-browse .creator-search p:empty { margin: 0; }
    .creator-section .creator-featured article:first-child .creator-pick {
      background: linear-gradient(110deg, color-mix(in srgb, var(--highlight) 15%, var(--panel)), var(--panel));
    }
    .creator-section .creator-featured article:first-child .creator-pick:is(:hover,:focus-visible) {
      background: color-mix(in srgb, var(--highlight) 20%, var(--panel));
    }
    @media (max-width:1059px) { .creator-browse { margin-top: 18px; } }
    .creator-section:focus-visible { outline: 2px solid var(--highlight); outline-offset: 4px; }
    .creator-jump { padding: 12px 0 22px; gap: 4px 18px; }
    .creator-jump a { background: none; padding: 8px 0; font-weight: 650; }
    .creator-jump a:is(:hover,:focus-visible) { color: var(--highlight); text-decoration: underline; text-underline-offset: .35em; }
    .creator-section .creator-links { gap: 0 24px; }
    .creator-section-title { padding-top: 10px; }
    .creator-section .creator-link { background: none; padding: 15px 4px; border-radius: 8px; translate: none; box-shadow: none; }
    .creator-section .creator-link-icon { color: var(--highlight); }
    .creator-section .creator-featured { gap: 10px; }
    .creator-section .creator-pick { background: var(--panel); padding: 18px; border-radius: 14px; }
    .creator-section .creator-link:is(:hover,:focus-visible) { background: color-mix(in srgb, var(--highlight) 13%, var(--panel)); translate: none; box-shadow: none; }
    .creator-contribution { background: var(--panel); padding: clamp(16px,2vw,28px); border-radius: 14px; }
    @media (min-width: 1060px) {
      main:has(.creator-hero) { display: grid; grid-template-columns: minmax(0,32%) minmax(0,1fr); column-gap: clamp(32px,4vw,64px); align-items: start; padding-top: 36px; }
      main:has(.creator-hero) > :not(.creator-hero) { grid-column: 1 / -1; min-width: 0; }
      main:has(.creator-hero) > :is(.creator-browse, #featured) { grid-column: 2; }
      main:has(.creator-hero) > .creator-contribution { margin-top: 36px; }
      main .creator-hero:has(.creator-banner), main .creator-hero { grid-column: 1; grid-row: 1 / span 2; display: flex; flex-direction: column; align-items: stretch; gap: 22px; }
      main .creator-hero .creator-banner { aspect-ratio: 1.55; min-height: 0; height: auto; }
      main .creator-hero .creator-identity { grid-template-columns: 60px minmax(0,1fr); gap: 16px; }
      main .creator-hero .creator-avatar { width: 60px; height: 60px; }
      main .creator-hero .creator-heading h1 { font-size: clamp(32px,3vw,44px); overflow-wrap: anywhere; }
      main .creator-jump { padding-top: 10px; }
    }
    @media (max-width: 919px) {
      main .creator-browse .creator-jump { display:flex; flex-wrap:wrap; gap:4px; padding:8px 0; }
      main .creator-browse .creator-jump a { min-height: 44px; flex: auto; padding: 4px 6px; background:var(--panel); border-radius:9px; font-size:13px; justify-content:center; }
      main .creator-browse .creator-jump a[data-matches]::after { margin-inline-start:5px; padding-inline-start:5px; }
      main .creator-hero .creator-identity { gap:8px 12px; }
      main .creator-hero .profile-share button { min-height:44px; }
      main .creator-hero .creator-banner { aspect-ratio:3; }
      main .creator-section-title { padding-top:4px; margin-bottom:8px; }
      .creator-section .creator-pick { padding: 14px; }
    }
  }
}

@media screen and (forced-colors: none) and (prefers-contrast: no-preference) {
  :root body :is(.creator-avatar, .creator-link, .creator-contribution, .invitation-studio, .collection-material, .collection-art, .collection-empty, fieldset, .share-card-comparison img, .profile-tag-list a, .card-draft-preview, dialog, kbd),
  :root body button:not([aria-pressed="true"], [aria-selected="true"], [aria-current], .selected, .active),
  #app-navigation button[data-close-apps] {
    border-color: transparent;
  }
}
.creator-device{grid-column:1/-1;margin:0}
.creator-section article[data-gallery-item]{position:relative;min-width:0}
.creator-section .creator-link-end{min-width:32px;justify-content:flex-start;gap:6px;align-items:flex-end}
.creator-section .creator-copy{position:absolute;bottom:6px;right:0;display:grid;place-items:center;color:var(--accent);background:transparent;padding:0;width:44px;height:44px;border:0;border-radius:9px}
.creator-featured .creator-copy{right:5px}
.creator-section .creator-copy:is(:hover,:focus-visible){background:var(--field);outline:2px solid var(--accent)}
.creator-copy-status:not(:empty){position:absolute;bottom:10px;right:50px;background:var(--panel);color:var(--fg);padding:6px 9px;border-radius:6px;font-size:14px;box-shadow:var(--float)}
.creator-section .creator-address{position:absolute;bottom:4px;left:4px;right:56px;font-size:14px;background:var(--panel);border-radius:6px;padding:4px;overflow-wrap:anywhere}
.creator-section .creator-address input{display:block;min-width:0;width:100%;font-size:16px}
#profile-sections{scroll-margin-top:24px}
.creator-section-title{position:relative;flex-wrap:wrap;align-items:center;gap:8px 12px;padding-bottom:0;margin-bottom:6px}
.creator-section-tools{display:flex;margin-left:auto;gap:4px}
.creator-section-tools :is(button,a){display:flex;align-items:center;justify-content:center;min-width:44px;min-height:44px;gap:8px;padding:0 8px;background:none;color:var(--accent);border:0;border-radius:6px;font:inherit;font-size:14px;cursor:pointer}
.creator-section-tools :is(button,a):is(:hover,:focus-visible){background:var(--field);outline:2px solid var(--accent)}
.creator-section-tools svg{width:20px;height:20px}
.creator-section-tools a svg{transform:rotate(-45deg)}
/* Reserve a line below the focus ring so a copy never shifts the links. */
.creator-section-status{flex-basis:100%;min-height:18px;text-align:right;font-size:14px;line-height:18px;color:var(--accent)}
.creator-section-title .creator-address{position:static;flex-basis:100%;min-width:0}
@media(max-width:600px){.creator-section-copy span{display:none}.creator-section-title{column-gap:8px}}
@media(max-width:360px){.creator-section-title h2{font-size:19px;gap:4px}.creator-section-title{column-gap:5px}}
`;
