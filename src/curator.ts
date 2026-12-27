// Owner guidance only. Public profiles retain their chosen artwork.
export function curatorHeading(base: string) {
  return `<div class="curator-heading">
    <img src="${base}/brand/linkarooie-art-20261018-480.webp" width="480" height="480" alt="">
    <div><h1>Collection studio</h1>
    <p>Choose, order and publish up to 64 cards.</p>
    <nav aria-label="Cards"><a href="#manual">Add a link</a><a href="#arrange">Arrange cards</a></nav></div>
  </div>`;
}

export function guide(base: string) {
  return `<div class="curator-guide">
    <img loading="lazy" src="${base}/brand/linkarooie-icon-20261018-96.png" width="48" height="48" alt="">
    <p>Add a draft, then open <strong>Edit this link</strong> to preview it. Save your changes and choose <strong>Publish</strong> when you want visitors to see the card.</p>
  </div>`;
}

export const curatorStyle = `
  .curator-heading,.curator-guide {display:flex;align-items:center;gap:clamp(14px,3vw,32px);max-width:54rem;margin-block:24px}
  .curator-heading img {width:clamp(80px,20vw,168px);height:auto;flex:none;border-radius:34% 34% 34% 6%}
  .curator-heading h1 {font:600 clamp(2rem,5vw,4rem)/1.06 Space,system-ui;letter-spacing:-.035em;margin:0;max-width:none;overflow-wrap:anywhere}
  .curator-heading p {margin:8px 0}
  .curator-heading nav {display:flex;flex-wrap:wrap;gap:0 20px}
  .curator-heading a,.curator-credit {display:inline-block;padding:10px 0;text-decoration:underline;text-underline-offset:3px}
  .curator-guide {gap:14px;margin-block:12px}
  .curator-guide img {flex:none;width:48px;height:48px}
  .curator-guide p {margin:0}
  [data-moment-preview] figure {display:flex;flex-wrap:wrap;align-items:center;gap:16px;margin:16px 0}
  [data-moment-preview] img {width:min(100%,20rem);height:auto;max-height:22rem;object-fit:contain;border-radius:8px}
  [data-moment-preview] figcaption {flex:1 1 14rem;overflow-wrap:anywhere}
  [data-moment-preview] a {display:block;padding:12px 0;text-decoration:underline;text-underline-offset:3px}
  .heading-check {margin:16px 0 24px}
  .heading-check summary {font-weight:600;cursor:pointer;min-height:44px;padding-block:10px}
  .heading-check>div {display:grid;gap:16px;grid-template-columns:repeat(auto-fit,minmax(min(15rem,100%),1fr))}
  .heading-check section {padding:16px;background:var(--field);border:1px solid var(--border);border-radius:8px;overflow-wrap:anywhere}
  .heading-check section:last-child {border-inline-start:4px solid var(--accent)}
  .heading-check h3 {font-size:1.45rem;letter-spacing:-.02em;margin:12px 0 0}
  .heading-check p {white-space:pre-wrap;margin:8px 0}
  #arrange,#manual {scroll-margin-top:16px}
  @media(max-width:560px) {
    .curator-heading {display:grid;grid-template-columns:minmax(0,1fr) 76px;gap:8px}
    .curator-heading img {grid-column:2;grid-row:1;width:76px}
    .curator-heading>div {display:contents}
    .curator-heading p,.curator-heading nav {grid-column:1/-1}
    .curator-guide {align-items:flex-start}
  }
`;
