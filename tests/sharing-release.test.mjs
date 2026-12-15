import test from 'node:test';import assert from 'node:assert/strict';import{readFileSync}from'node:fs';
import{sharingMetadata,jpegDimensions,verifySharing}from'../scripts/verify-sharing.mjs';
const origin='https://example.test',path=process.env.APP_SHARE_FIXTURE??'/brand/linkarooie-share-20261018.jpg',image=readFileSync(new URL('../public'+path,import.meta.url)),dimensions=jpegDimensions(image);
const html='<title>Fixture</title>'+Object.entries({description:'A public fixture','og:title':'Fixture','twitter:title':'Fixture','og:description':'A public fixture','twitter:description':'A public fixture','twitter:card':'summary_large_image','og:image':origin+path,'twitter:image':origin+path,'og:image:alt':'Fixture artwork','twitter:image:alt':'Fixture artwork','og:image:type':'image/jpeg','og:image:width':String(dimensions.width),'og:image:height':String(dimensions.height)}).map(([name,content])=>'<meta name="'+name+'" content="'+content+'">').join('');
test('sharing check verifies a complete public card and the actual JPEG without credentials or retries',async()=>{const calls=[];await verifySharing(origin,async(url,options)=>{calls.push({url:String(url),options});return new Response(calls.length===1?html:image,{headers:{'content-type':calls.length===1?'text/html':'image/jpeg'}});});assert.equal(calls.length,2);for(const{options}of calls){assert.equal(options.redirect,'manual');assert.equal(options.headers['X-Composer-Verification'],'1');assert.equal(options.headers.Authorization,undefined);}});
test('missing/inconsistent/duplicate metadata and foreign image URLs fail',async()=>{assert.throws(()=>sharingMetadata(html.replace('name="twitter:title"','name="unused"')));assert.throws(()=>sharingMetadata(html+'<meta name="twitter:title" content="Fixture">'));let calls=0;await assert.rejects(verifySharing(origin,async()=>{calls++;return new Response(html.replaceAll(origin+path,'https://foreign.test/image.jpg'),{headers:{'content-type':'text/html'}});}));assert.equal(calls,1);});
test('redirects and wrong image bytes cannot pass as sharing acceptance',async()=>{let calls=0;await assert.rejects(verifySharing(origin,async()=>{calls++;return new Response(null,{status:302});}));assert.equal(calls,1);assert.throws(()=>jpegDimensions(Buffer.from('not an image')));});

// Actual renderer-produced PNG, independently published through the app-owned path.
const generated=JSON.parse(readFileSync(new URL('../docs/examples/river-publication.json',import.meta.url),'utf8'));
const png=readFileSync(new URL('../public'+generated.image.path,import.meta.url));
const pngHTML=html.replaceAll(path,generated.image.path).replace('content="image/jpeg"','content="image/png"');
const serve=(markup=pngHTML,type='image/png',data=png)=>{let requests=0;return async()=>new Response(++requests===1?markup:data,{headers:{'Content-Type':requests===1?'text/html':type}});};
test('correctly declared renderer PNG and existing manual image without declarations remain supported',async()=>{assert.equal((await verifySharing(origin,serve())).format,'image/png');const manual=pngHTML.replace(/<meta name="og:image:(?:type|width|height)"[^>]+>/g,'');assert.equal((await verifySharing(origin,serve(manual))).declared,false);});
test('a declared format must match both HTTP response and actual bytes; dimensions must match actual image',async()=>{await assert.rejects(verifySharing(origin,serve(pngHTML.replace('content="image/png"','content="image/jpeg"'))),/Declared image type/);await assert.rejects(verifySharing(origin,serve(pngHTML,'image/jpeg')),/bytes disagree/);await assert.rejects(verifySharing(origin,serve(pngHTML.replace('content="1200"','content="1201"'))));await assert.rejects(verifySharing(origin,serve(pngHTML.replace('content="630"','content="631"'))));});

test('repair a stale card title without losing the verified image', () => {
  const stale = html.replace('name="og:title" content="Fixture"', 'name="og:title" content="Old title"');
  assert.throws(() => sharingMetadata(stale), /Title differs: og:title/);
  const repaired = sharingMetadata(stale.replace('content="Old title"', 'content="Fixture"'));
  assert.equal(repaired.title, 'Fixture');
  assert.equal(repaired.image, origin + path);
});
