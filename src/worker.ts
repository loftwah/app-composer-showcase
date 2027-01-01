import {visibleSocials} from "./profile-identity.ts";
import { restoreOwner } from "./owner-restore.ts";
import { RestoreError,coverage } from "./collection-restore.ts";
import { curatorHeading, guide } from "./curator.ts";
import {memberProfileBridge,publicMemberProfile} from "./member-profiles.ts";
import {changeUsageSettings,countsAsProfileOpen,publicUsageProof,readUsageSettings,recordProfileOpen,recordUsageAction,usageDefinition,usageReport,usageWindows,UsageError} from './usage.ts';
import {usageProofSection,usageStudio} from './usage-view.ts';
import {launchKitExample,exampleImagePath} from './launch-kit-example.ts';
import {shareCardStudio} from './share-card-view.ts';
import {shareCardSnapshot,changeShareCard,ShareCardError,publicShareCardMetadata,publicCardAsset} from './share-card.ts';
import {cardDestination} from './card-view.ts';
import { collectResourceItem, collectionWriteProof } from "./resource-collection.ts";
import {
  providerItems,
  providerItem,
  resolveCard as resolve,
  resolvePublicCards,
  exportCards,
  sourceSelection,
  querySource,
  SourceSelectionError,
  type ProviderEnvironment,
} from "./item-provider.ts";
import {creatorProfile} from './creator-profile.ts';
import {contributionSection} from './contribution-view.ts';
import {changeInvitation,InvitationConflict,invitationHref,invitationReply,invitationSetting,readGuestbookInvitation,readInvitationSetting,type InvitationSetting} from './guestbook-invitation.ts';
import {profileConfiguration,profileFields,iconNames,decoration,presentation,decorateCards,icon,groupNames,cardLimit} from './profile.ts';
import {achievementStudio,publicAchievements} from './achievement-view.ts';
import {AchievementError,readAchievements,changeAchievements} from './achievements.ts';
import {TagError,readTags,changeTags} from './tags.ts';
import {publicTags,tagStudio} from './tag-view.ts';
import {ProfilePortabilityError,exportProfileSettings,changeProfileSettings} from './profile-portability.ts';
import {profilePortabilityStudio} from './profile-portability-view.ts';
import {health,publish,pageEvent,type PublisherEnv} from "./publisher.mjs";
import {
  authorised,
  basePath,
  client,
  commonAPI,identityRevision,
  configForm,
  error,
  escape,
  html,
  json,
  login,
  readJSON,
  safeURL,
  settings,
  text,
  type BaseEnv,
} from "./common.ts";
interface Env extends BaseEnv, PublisherEnv, ProviderEnvironment {
  ASSETS?: Fetcher;
  PROFILE_ORIGIN?:string;
  COMPOSER_ISSUER?:string;
  COMPOSER_PROFILE_BRIDGE_TOKEN?:string;
}
function isCardOrder(value: unknown): value is string[] {
  return Array.isArray(value)
    && value.length <= cardLimit
    && value.every((id) => typeof id === "string")
    && new Set(value).size === value.length;
}

async function currentCardOrder(env: Env): Promise<string[]> {
  const { results } = await env.DB.prepare("SELECT id FROM cards ORDER BY position,id").all<{ id: string }>();
  return results.map(({ id }) => id);
}

async function orderConflict(env: Env): Promise<Response> {
  return json({
    error: "The collection order changed. Review the saved order before moving a link.",
    currentOrder: await currentCardOrder(env),
  }, 409);
}

const defaults = {
  title: "Linkarooie",
  // Keep these defaults identical to app.manifest.json: Init prefills from the
  // manifest, and an unconfigured instance must render the same introduction.
  intro:
    "A small collection, chosen with care. Feature a moment from the guestbook or add something of your own.",
  bluesky: "",
  theme: "daylight",
  layout: "grid",
  ...Object.fromEntries(profileFields.map(field=>[field.key,field.default])),
};
// A saved invitation is configuration, never a public credential. Invalid saved
// data shows an unavailable state instead of silently offering a dead form.
async function contribution(env:Env){
  let setting:Awaited<ReturnType<typeof readInvitationSetting>>;
  try{setting=await readInvitationSetting(env.DB);}
  catch{return {setting:null,invitation:{state:'unavailable'} as const,problem:true};}
  if(!setting)return {setting:null,invitation:null,problem:false};
  const invitation=await readGuestbookInvitation(env,setting.source).catch(()=>null);
  return {setting,invitation:invitation??{state:'unavailable'} as const,problem:false};
}
async function styles(env:Env){
 const row=await env.DB.prepare("SELECT value FROM settings WHERE id='presentation'").first<{value:string}>();
 return row?presentation(JSON.parse(row.value)):{};
}
function styleForm(card:any){
 return `<form data-presentation-card><label>Link icon<select name="icon">${iconNames.map(name=>`<option value="${name}" ${card.icon===name?'selected':''}>${name}</option>`).join('')}</select></label><label>Link group<select name="group"><option value="">Other links</option>${groupNames.map(group=>`<option ${card.group===group?'selected':''}>${group}</option>`).join('')}</select></label><label class="profile-check"><input name="pinned" type="checkbox" ${card.pinned?'checked':''}>Feature in the top eight</label><button type="submit" class="secondary">Save link style</button><p role="status" aria-live="polite"></p></form>`;
}
const invitationStateText:Record<string,string>={
  none:'Not linked. Linkarooie shows no contribution action.',
  open:'Open. Visitors can send a note for the owner to review.',
  paused:'Paused in the Guestbook. No send action is shown here.',
  closed:'Closed in the Guestbook. No send action is shown here.',
  full:'Open, but the review queue is full. No send action is shown here.',
  unavailable:'The Guestbook cannot be reached. No send action is shown here.'
};
function invitationStudio(
  setting: InvitationSetting | null,
  invitation: {state:string} | null,
  sources: {value:string;label:string}[],
  guestbookStudio: string,
) {
  const state = invitation?.state ?? 'none';
  const control = setting
    ? `<form id="invitation" data-operation="disable"><input type="hidden" name="expected" value="${escape(JSON.stringify(setting ?? null))}"><button class="secondary">Stop inviting notes from this Guestbook</button><p data-invitation-message role="status" aria-live="polite"></p></form>`
    : sources.length
      ? `<form id="invitation" data-operation="enable"><input type="hidden" name="expected" value="${escape(JSON.stringify(setting ?? null))}"><label>Guestbook<select name="source" required>${sources.map(source=>`<option value="${escape(source.value)}">${escape(source.label)}</option>`).join('')}</select></label><button>Use this Guestbook</button><p data-invitation-message role="status" aria-live="polite"></p></form>`
      : `<p class="small">Feature an approved Guestbook moment first, or open this studio from Composer with a visitor book selected.</p>`;
  return `<section class="invitation-studio" aria-labelledby="invitation-title"><h2 id="invitation-title">Invite a note</h2>
    <p>Guestbook is where a visitor writes a short postcard. The owner reviews it privately before it can appear anywhere. Linkarooie links to that real form only while the Guestbook says it accepts postcards; this page never becomes a second comment feed.</p>
    <p><strong>Current:</strong> ${invitationStateText[state] ?? invitationStateText.unavailable}</p>
    ${setting?`<p class="small">Linked resource ${escape(setting.source.resource)}, configuration ${setting.source.configuration}.</p>`:''}
    ${control}
    <p class="small"><a href="${escape(guestbookStudio)}">Review and approve notes in the Guestbook studio</a>. Featuring is a separate choice: an approved note still appears here only when you select it under “Feature an approved moment”.</p>
  </section>`;
}
const app = {
  async fetch(req: Request, env: Env): Promise<Response> {
    try {
      const u = new URL(req.url),
        base = basePath(u, "showcase"),
        path = u.pathname.slice(base.length) || "/";
      if(path.startsWith('/brand/generated/')){
        const permitted=path===exampleImagePath?path:publicShareCardMetadata(await settings(env,defaults))._shareCard?.image.path;
        return publicCardAsset(req,env,path,permitted);
      }
      if(path==='/api/member-profiles')return memberProfileBridge(req,env,base,BUILD_SHA);
      if(path.startsWith('/p/')||path==='/directory/')return publicMemberProfile(req,env,base,path);
      const providerOrigin = env.ITEM_PROVIDER && env.PROVIDER_ID ? env.PROVIDER_ORIGIN : undefined;
      const owner = await authorised(req, env, "showcase_session");
      const common = await commonAPI(req, env, path, base, "showcase_session",defaults);
      if (common) return common;
      if(path==='/api/usage/action'){
        if(req.method!=='POST')return new Response(null,{status:405,headers:{Allow:'POST','Cache-Control':'no-store'}});
        if(req.headers.get('Origin')!==u.origin)return error('Usage writes are same-origin only',403);
        let body:unknown;
        try{body=await readJSON(req,1024);}
        catch(failure){const tooLarge=failure instanceof Error&&failure.message==='Request is too large';return error(tooLarge?'Usage event is too large':'Usage event is invalid',tooLarge?413:400);}
        // Recording is best-effort: a storage failure must not affect navigation.
        try{await recordUsageAction(env.DB,body);}catch{}
        return new Response(null,{status:204,headers:{'Cache-Control':'no-store'}});
      }
      if(path==='/api/usage/public'){
        if(req.method!=='GET')return new Response(null,{status:405,headers:{Allow:'GET','Cache-Control':'no-store'}});
        const proof=await publicUsageProof(env.DB).catch(()=>null);
        if(!proof)return error('No public usage proof is published',404);
        return json({contract:1,window:proof.window,totals:{profileOpens:proof.profileOpens,linkActions:proof.linkActions},definition:usageDefinition});
      }
      if(path==='/api/usage'){
        if(!['GET','POST'].includes(req.method))return new Response(null,{status:405,headers:{Allow:'GET, POST','Cache-Control':'no-store'}});
        if(!owner)return error('Owner sign-in required',401);
        if(req.method==='GET'){
          try{return json({contract:1,...await usageReport(env.DB,Number(u.searchParams.get('window')??30))});}
          catch(failure){if(failure instanceof UsageError)return error(failure.message,failure.status);throw failure;}
        }
        if(req.headers.get('Origin')!==u.origin)return error('Write origin is not authorised',403);
        try{return json({ok:true,settings:await changeUsageSettings(env.DB,await readJSON(req,4096))});}
        catch(failure){if(failure instanceof UsageError)return error(failure.message,failure.status);throw failure;}
      }
      if(path==='/examples/launch-kit/'&&['GET','HEAD'].includes(req.method)){const page=launchKitExample(env.PUBLIC_ORIGIN,base);return req.method==='HEAD'?new Response(null,{headers:page.headers}):page;}
      if(path==='/api/invitation'){
        if(!['GET','POST'].includes(req.method))return new Response(null,{status:405,headers:{Allow:'GET, POST','Cache-Control':'no-store'}});
        if(!owner)return error('Owner sign-in required',401);
        if(req.method==='GET'){
          const state=await contribution(env);
          return json({contract:1,configured:Boolean(state.setting)||state.problem,...(state.setting?{source:state.setting.source}:{}),...(state.setting||state.problem?{invitation:state.invitation??{state:'unavailable'}}:{state:'none'})});
        }
        if(req.headers.get('Origin')!==u.origin&&!req.headers.get('Authorization'))return error('Write origin is not authorised',403);
        const body=await readJSON(req,4096);
        if(body?.action==='enable'){
          let setting;
          try{setting=invitationSetting({version:1,source:body.source});}
          catch{return error('Choose an exact supported Guestbook resource and activated configuration.',400);}
          if(!await readGuestbookInvitation(env,setting.source).catch(()=>null))return error('The exact Guestbook could not be verified. Nothing was saved.',503);
        }
        let saved;
        try{saved=await changeInvitation(env.DB,body);}
        catch(failure){return error(failure instanceof Error?failure.message:'Choose whether to invite Guestbook contributions.',failure instanceof InvitationConflict?409:400);}
        if(!saved)return invitationReply(null,null);
        const state=await contribution(env);
        return invitationReply(state.setting,state.invitation);
      }
      if(path==='/api/share-card'){
        if(!['GET','POST'].includes(req.method))return new Response(null,{status:405,headers:{Allow:'GET, POST','Cache-Control':'no-store'}});
        if(!owner)return error('Owner sign-in required',401);
        if(req.method==='GET')return json(await shareCardSnapshot(env,defaults,base));
        if(req.headers.get('Origin')!==u.origin&&!req.headers.get('Authorization'))return error('Write origin is not authorised',403);
        try{return json(await changeShareCard(env,await readJSON(req,16384),defaults,base));}
        catch(failure){if(failure instanceof ShareCardError)return error(failure.message,failure.status);throw failure;}
      }
      if(path==='/api/restore-collection'){
        if(req.method!=='POST')return new Response(null,{status:405,headers:{Allow:'POST','Cache-Control':'no-store'}});
        if(!owner)return error('Owner sign-in required',401);
        if(req.headers.get('Origin')!==u.origin&&!req.headers.get('Authorization'))return error('Write origin is not authorised',403);
        try{return json(await restoreOwner(env,await readJSON(req,1048576),defaults,u.origin+base));}
        catch(failure){return failure instanceof RestoreError?error(failure.message,failure.status):error('Check the exported file and saved collection. Reload before retrying.',400);}
      }
      if(path==='/api/profile-settings'){
        if(!['GET','POST'].includes(req.method))return new Response(null,{status:405,headers:{Allow:'GET, POST','Cache-Control':'no-store'}});
        if(!owner)return error('Owner sign-in required',401);
        if(req.method==='GET')return new Response(JSON.stringify(await exportProfileSettings(env.DB,defaults)),{headers:{'Content-Type':'application/json','Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Content-Disposition':'attachment; filename="linkarooie-profile.json"'}});
        if(req.headers.get('Origin')!==u.origin&&!req.headers.get('Authorization'))return error('Write origin is not authorised',403);
        return json(await changeProfileSettings(env.DB,await readJSON(req,65536),defaults));
      }
      if(path==='/api/tags'){
        if(req.method==='GET')return json({contract:1,tags:(await readTags(env.DB)).collection.items.filter(item=>item.status==='published')});
        if(req.method!=='POST')return new Response(null,{status:405,headers:{Allow:'GET, POST','Cache-Control':'no-store'}});
        if(!owner)return error('Owner sign-in required',401);
        if(req.headers.get('Origin')!==u.origin&&!req.headers.get('Authorization'))return error('Write origin is not authorised',403);
        const command=await readJSON(req,16384),saved=await changeTags(env.DB,command);
        return json({ok:true,...saved},command.action==='create'?201:200);
      }
      if(path==='/api/achievements'){
        if(req.method==='GET')return json({contract:1,achievements:(await readAchievements(env.DB)).collection.items.filter(item=>item.status==='published')});
        if(req.method!=='POST')return new Response(null,{status:405,headers:{Allow:'GET, POST','Cache-Control':'no-store'}});
        if(!owner)return error('Owner sign-in required',401);
        if(req.headers.get('Origin')!==u.origin&&!req.headers.get('Authorization'))return error('Write origin is not authorised',403);
        const command=await readJSON(req),saved=await changeAchievements(env.DB,command);
        return json({ok:true,...saved},command.action==='create'?201:200);
      }
      if (path === "/build.json")
        return json({
          app: "showcase",
          revision: BUILD_SHA,
          contract: 1,
          dataVersion: 1,
        });
      if (path === "/app.manifest.json") return json(MANIFEST);
      if (path === "/api/cards" && req.method === "GET") {
        const { results } = await env.DB.prepare(
          "SELECT * FROM cards WHERE status='published' ORDER BY position,id LIMIT 64",
        ).all();
        const cards = await resolvePublicCards(env, results);
        return json({ contract: 1, cards: decorateCards(cards.filter(card=>card!==null),await styles(env)) });
      }
      if (path === "/api/provider" && req.method === "GET") {
        if (!owner) return error("Owner sign-in required", 401);
        const p = await providerItems(env, querySource(u.searchParams)).catch(() => null);
        return p
          ? json(p)
          : error("Source unavailable; no items can be featured", 503);
      }
      if (
        ["/api/cards", "/api/reorder", "/api/presentation"].includes(path) &&
        req.method === "POST"
      ) {
        if (!owner) return error("Owner sign-in required", 401);
        if (
          req.headers.get("Origin") !== u.origin &&
          !req.headers.get("Authorization")
        )
          return error("Write origin is not authorised", 403);
        const b = await readJSON(req, path === "/api/cards" ? 32768 : path === "/api/reorder" ? 16384 : 8192);
        if (["resource", "configuration", "source_resource", "source_configuration"].some(key => Object.hasOwn(b,key)))
          return error("Use an explicit supported source selection.");
        const selectedSource = Object.hasOwn(b, "source")
          ? sourceSelection(b.source)
          : undefined;
        if (selectedSource && (path !== "/api/cards" || b.id || typeof b.item !== "string"))
          return error("A source reference belongs to a new contribution card only.");
        if (selectedSource) {
          const refused = collectionWriteProof(req, base, BUILD_SHA, selectedSource);
          if (refused) return refused;
        }
        if(path==='/api/presentation'){
          if(typeof b.id!=='string'||!/^[a-zA-Z0-9-]{1,64}$/.test(b.id))return error('Choose a current card.');
          const current=await env.DB.prepare("SELECT value FROM settings WHERE id='presentation'").first<{value:string}>();
          const savedStyles:Record<string,import('./profile.ts').Decoration>=current?presentation(JSON.parse(current.value)):{};
          const exists=await env.DB.prepare('SELECT id FROM cards WHERE id=?').bind(b.id).first();
          if(!exists)return error('Card no longer exists. Refresh the collection.',404);
          // Older reviewed clients may change the icon/pin without clearing its group.
          const value=decoration({pinned:b.pinned,icon:b.icon,...(b.group!==undefined?{group:b.group}:savedStyles[b.id]?.group!==undefined?{group:savedStyles[b.id].group}:{})});
          const next:Record<string,import('./profile.ts').Decoration>={...savedStyles,[b.id]:value};
          if(Object.values(next).filter(style=>style.pinned).length>8)return error('Choose up to eight featured picks. Unpin one before featuring another.',409);
          const saved=await env.DB.prepare("INSERT INTO settings(id,value) SELECT 'presentation',?1 WHERE EXISTS(SELECT 1 FROM cards WHERE id=?2) AND ((?3 IS NULL AND NOT EXISTS(SELECT 1 FROM settings WHERE id='presentation')) OR EXISTS(SELECT 1 FROM settings WHERE id='presentation' AND value=?3)) ON CONFLICT(id) DO UPDATE SET value=excluded.value WHERE settings.value=?3 RETURNING value").bind(JSON.stringify(next),b.id,current?.value??null).first();
          if(!saved){const exists=await env.DB.prepare('SELECT id FROM cards WHERE id=?').bind(b.id).first();return error(exists?'Link styles changed. Refresh and compare before saving again.':'Card no longer exists. Refresh the collection.',exists?409:404);}
          return json({ok:true,...value});
        }
        if (path === "/api/reorder") {
          if (!isCardOrder(b.ids))
            return error("Supply a unique order of up to 64 cards");
          if (b.expectedOrder === undefined && !req.headers.get("Authorization")?.startsWith("Bearer "))
            return orderConflict(env);
          const expected = b.expectedOrder === undefined ? await currentCardOrder(env) : b.expectedOrder;
          if (!isCardOrder(expected))
            return error("Supply the card order shown before this move.");
          if (b.ids.length !== expected.length || b.ids.some((id: string) => !expected.includes(id)))
            return error("Order must include every current card");
          if (!b.ids.length)
            return (await currentCardOrder(env)).length ? orderConflict(env) : json({ ok: true });

          // Materialize the comparison once, before the statement changes positions.
          const { results } = await env.DB.prepare(`
            WITH previous_order AS MATERIALIZED (
              SELECT json_group_array(id) AS ids
              FROM (SELECT id FROM cards ORDER BY position,id)
            ), desired_order AS (
              SELECT value AS id, key AS position FROM json_each(?1)
            )
            UPDATE cards SET position = desired_order.position
            FROM desired_order
            WHERE cards.id = desired_order.id AND (SELECT ids FROM previous_order) = ?2
            RETURNING cards.id
          `).bind(JSON.stringify(b.ids), JSON.stringify(expected)).all();
          return results.length === b.ids.length ? json({ ok: true }) : orderConflict(env);
        }
        const status = ["draft", "published", "hidden"].includes(b.status)
          ? b.status
          : "draft";
        if (b.id) {
          const id = text(b.id, 64);
          const c = await env.DB.prepare("SELECT * FROM cards WHERE id=?")
            .bind(id)
            .first<any>();
          if (!c) return error("Card not found", 404);
          if (b.delete === true) {
            await env.DB.batch([
              env.DB.prepare("DELETE FROM cards WHERE id=?").bind(id),
              env.DB.prepare("UPDATE settings SET value=json_remove(value,?) WHERE id='presentation'").bind('$.'+JSON.stringify(id)),
            ]);
            return json({ ok: true });
          }
          if(b.expected!==undefined){
            const expected=b.expected;
            // A former 8 KiB raw URL can expand to at most 24 KiB in storage.
            // Compare it without truncation so the owner can repair that record.
            if(c.provider||!expected||typeof expected!=='object'||Array.isArray(expected)||Object.keys(expected).length!==4||!['title','description','url','status'].every(key=>Object.hasOwn(expected,key))||typeof expected.title!=='string'||expected.title.length>100||typeof expected.description!=='string'||expected.description.length>240||typeof expected.url!=='string'||expected.url.length>24576||!['draft','published','hidden'].includes(expected.status))return error('Use a current authored link snapshot.');
            if(typeof b.title!=='string'||!text(b.title,100)||b.title.length>100||typeof b.description!=='string'||b.description.length>240||typeof b.url!=='string'||b.url.length>2048||!['draft','published','hidden'].includes(b.status))return error('Check the link text, destination and visibility.');
            const url=safeURL(b.url);if(url.length>2048)return error('Use an HTTPS destination up to 2048 characters.');
            const saved=await env.DB.prepare('UPDATE cards SET title=?,description=?,url=?,status=? WHERE id=? AND provider IS NULL AND title=? AND description=? AND url=? AND status=? RETURNING id').bind(text(b.title,100),text(b.description,240),url,b.status,id,expected.title,expected.description,expected.url,expected.status).first();
            if(!saved)return error('This link changed or was removed. Refresh and compare before saving again.',409);
            return json({ok:true});
          }
          if (status === "published" && c.provider && !(await resolve(env, c)))
            return error("Source is no longer eligible", 409);
          if (!c.provider && b.title !== undefined && !text(b.title, 100))
            return error("Give this card a title");
          await env.DB.prepare(
            "UPDATE cards SET title=COALESCE(?,title),description=COALESCE(?,description),url=COALESCE(?,url),status=? WHERE id=?",
          )
            .bind(
              b.title === undefined ? null : text(b.title, 100),
              b.description === undefined
                ? null
                : text(b.description, 240),
              b.url === undefined ? null : safeURL(b.url),
              status,
              id,
            )
            .run();
          return json({ ok: true });
        }
        if (selectedSource)
          return collectResourceItem(env, String(b.item), selectedSource, status);
        const count = await env.DB.prepare(
          "SELECT COUNT(*) as n FROM cards",
        ).first<{ n: number }>();
        if ((count?.n ?? cardLimit) >= cardLimit)
          return error(
            "This collection has 64 cards; remove one before adding another",
            409,
          );
        let title = "",
          description = "",
          url: string | null = null,
          item: string | null = null,
          providerID: string | null = null;
        if (b.item) {
          item = text(b.item, 64);
          const p = await providerItem(env, item).catch(() => null);
          if (!p || p.visibility !== "public")
            return error(
              "Choose a currently approved public contribution",
              409,
            );
          providerID = String(p.provider);
          title = text(p.title, 160);
          description = text(p.description, 240);
        } else {
          title = text(b.title, 100);
          description = text(b.description ?? "", 240);
          url = safeURL(b.url);
          if (!title) return error("Give this card a title");
        }
        const id = crypto.randomUUID();
        const created=await env.DB.prepare(
          "INSERT INTO cards(id,title,description,url,provider,item_id,position,status) SELECT ?,?,?,?,?,?,COALESCE(MAX(position),-1)+1,? FROM cards HAVING COUNT(*)<64 RETURNING id",
        )
          .bind(
            id,
            title,
            description,
            url,
            providerID,
            item,
            status,
          )
          .first();
        if(!created)return error('This collection has 64 cards; remove one before adding another',409);
        return json({ id, status }, 201);
      }
      if (path === "/api/export" && req.method === "GET") {
        if (!owner) return error("Owner sign-in required", 401);
        const achievements=await readAchievements(env.DB).then(value=>({achievementCollection:value.collection})).catch(()=>({achievementCollection:null,achievementProblem:'review_required'}));
        const tags=await readTags(env.DB).then(value=>({tagCollection:value.collection})).catch(()=>({tagCollection:null,tagProblem:'review_required'}));
        const invitation=await readInvitationSetting(env.DB).then(value=>({guestbookInvitation:value})).catch(()=>({guestbookInvitation:null,guestbookInvitationProblem:'review_required'}));
        const saved=await settings(env,defaults);
        return json({
          dataVersion: 1,
          config: saved,
          coverage:{...coverage(saved,BUILD_SHA),identityRevision:await identityRevision(saved)},
          presentationVersion:1,
          cards: decorateCards((await exportCards(env,(await env.DB.prepare("SELECT * FROM cards ORDER BY position,id").all()).results)).filter(card=>card!==null),await styles(env),false),
          ...achievements,
          ...tags,
          ...invitation,
        });
      }
      const savedProfile = await settings(env, defaults);
      const config:Record<string,unknown> = {...profileConfiguration(savedProfile),...publicShareCardMetadata(savedProfile)};
      if (path === "/owner") {
        if (!owner)
          return html(
            String(config.title),
            login() + client(base, "showcase_session"),
            base,
            "showcase",
            String(config.theme),
            String(config.intro),
            env.PUBLIC_ORIGIN,
            path,
            providerOrigin,
          );
        const { results } = await env.DB.prepare(
          "SELECT * FROM cards ORDER BY position,id LIMIT 64",
        ).all();
        const savedStyles=await styles(env);
        const achievements=await readAchievements(env.DB).then(saved=>saved.collection).catch(()=>null);
        const tags=await readTags(env.DB).then(saved=>saved.collection).catch(()=>null);
        const sourceParams = new URLSearchParams(u.searchParams);
        const usage = sourceParams.getAll("usage");
        const usageWindowDays = usageWindows.find(days => String(days) === (usage[0] ?? "30"));
        if (usage.length > 1 || !usageWindowDays)
          return error("Choose a 7, 30 or 90 complete-day window.", 400);
        sourceParams.delete("usage");
        const selectedSource = querySource(sourceParams);
        const guestbookStudio = providerOrigin
          ? base ? `${env.PROVIDER_MOUNT ?? "/guestbook"}/owner` : new URL('/owner', providerOrigin).href
          : null;
        const available = guestbookStudio ? await providerItems(env, selectedSource).catch(() => null) : null;
        const invitationState = guestbookStudio ? await contribution(env) : null;
        const usageSetting=await readUsageSettings(env.DB).catch(()=>null);
        const usageSaved=usageSetting?await usageReport(env.DB,usageWindowDays).catch(()=>null):null;
        const sourceOptions = new Map<string,string>();
        if (selectedSource) sourceOptions.set(JSON.stringify(selectedSource), 'Guestbook selected for this studio');
        for (const card of results) {
          if (card.provider === 'guestbook' && card.source_resource && card.source_configuration)
            sourceOptions.set(JSON.stringify({kind:'guestbook.resource',version:1,resource:card.source_resource,configuration:card.source_configuration}), `Guestbook: ${card.title || card.source_resource}`);
        }
        const currentCards = await Promise.all(results.map(async (card) => {
          if (card.source_resource == null && card.source_configuration == null) return card;
          return await resolve(env,card).catch(() => null) ?? {...card,title:"Source unavailable",description:"",url:null};
        }));
        return html(
          String(config.title),
          `${curatorHeading(base)}<div class="row"><button id="logout" class="secondary">Sign out</button><a href="${base}/api/export">Export your collection</a></div><p role="status" class="message" aria-live="polite"></p>${configForm(config,await identityRevision(savedProfile))}<a class="curator-credit" href="https://github.com/loftwah/app-composer-showcase/blob/main/docs/brand/provenance.md" referrerpolicy="no-referrer">Where the kangaroo comes from</a> · <a class="curator-credit" href="https://composer.loftwah.com/share/artwork/composer-tool-linkarooie" referrerpolicy="no-referrer">See the separate “Linkarooie at the bench” illustration in Maestro</a>${shareCardStudio()}${profilePortabilityStudio(base)}${usageStudio(usageSetting,usageSaved,base,selectedSource)}<script type="module" src="${base}/brand/usage-studio.js"></script>${guestbookStudio && invitationState ? `${invitationStudio(invitationState.setting,invitationState.invitation,[...sourceOptions].map(([value,label])=>({value,label})),guestbookStudio)}<h2>Feature an approved moment</h2><div class="curator-guide"><img src="${base}/brand/apps/herethere-small-20261018.webp" width="48" height="48" alt="" loading="lazy"><p>Here / there checks approval on every public request. If the owner hides a postcard, it disappears from your collection on the next visit.</p></div>${featurePicker(available?.items,selectedSource,base,env.PROVIDER_MOUNT ?? "/guestbook",guestbookStudio)}` : ""}<h2>Add your own card</h2>${guide(base)}<form id="manual"><label>Title<input name="title" maxlength="100" required></label><label>Description<textarea name="description" maxlength="240"></textarea></label><label>Destination<input name="url" type="url" placeholder="https://" required></label><button>Add a draft</button></form><div class="collection-find"><h2 id="arrange" tabindex="-1">Arrange the collection</h2><button type="button" class="secondary" data-collection-solid aria-pressed="false" hidden>Solid</button></div>${currentCards.length ? "" : '<p>No cards yet. <a href="#manual">Add your first link</a> to see it here as a draft.</p>'}<div id="cards" data-base="${base}" data-source="${escape(BUILD_SHA)}" data-target="${escape(u.origin + base)}">${currentCards.map((card: any) => {const c={...card,...(savedStyles[card.id]??{pinned:false,icon:'link'})};return `<article data-card="${escape(c.id)}"><h3 id="card-heading-${escape(c.id)}">${escape(c.title)}</h3><p>${escape(c.status)} · ${c.provider ? "Linked source contribution · content follows its source" : "Your authored card"}</p>${c.provider ? "" : `<details class="card-editor"><summary>Edit this link</summary><form data-edit-card data-link-snapshot="${escape(JSON.stringify({title:c.title,description:c.description,url:c.url,status:c.status}))}"><label>Card title<input name="title" maxlength="100" value="${escape(c.title)}" required></label><label>Card description<textarea name="description" maxlength="240">${escape(c.description)}</textarea></label><label>Card destination<input name="url" type="url" pattern="https://.*" value="${escape(c.url)}" required></label><p class="small">Use a public HTTPS link. Saving keeps the visibility you select below.</p><label>Visibility<select name="status">${["draft","published","hidden"].map(status=>`<option value="${status}" ${c.status===status?"selected":""}>${status}</option>`).join("")}</select></label><div class="row"><button type="submit">Save card</button><button type="button" class="secondary" data-preview-card>Preview without saving</button></div><div class="card-draft-preview" data-card-preview tabindex="-1" role="group" aria-label="Unsaved card preview" hidden><div class="curator-guide"><img src="${base}/brand/linkarooie-icon-20261018-96.png" width="48" height="48" alt="" loading="lazy"><p class="small">Preview · not saved</p></div><a target="_blank" rel="noopener noreferrer"><strong></strong><span></span><small></small></a><button type="button" class="secondary" data-close-card-preview>Close preview</button></div><p data-edit-message role="status" aria-live="polite"></p></form></details>`}${styleForm(c)}<div class="row card-actions collection-material" role="group" aria-labelledby="card-heading-${escape(c.id)}"><button type="button" data-move="up" class="secondary">Move up</button><button type="button" data-move="down" class="secondary">Move down</button><button type="button" data-status="published" class="secondary">Publish</button><button type="button" data-status="hidden" class="secondary">Hide</button><button type="button" data-delete="true" class="secondary">Remove</button></div></article>`;}).join("")}</div>${achievementStudio(achievements)}${tagStudio(tags)}${client(base, "showcase_session")}<script type="module" src="${base}/brand/collection-studio.js"></script>`,
          base,
          "showcase",
          String(config.theme),
          String(config.intro),
          env.PUBLIC_ORIGIN,
          path,
          providerOrigin,
        );
      }
      if (path === "/") {
        // Resolve live provider cards as soon as the list arrives. Independent
        // profile reads need not wait for the provider or for one another.
        const [cards, cardStyles, achievementSection, tagSection, usageSetting, savedInvitation] = await Promise.all([
          env.DB.prepare("SELECT * FROM cards WHERE status='published' ORDER BY position,id LIMIT 64")
            .all().then(({results}) => resolvePublicCards(env, results)),
          styles(env),
          readAchievements(env.DB).then(saved=>publicAchievements(saved.collection)).catch(()=>''),
          readTags(env.DB).then(saved=>publicTags(saved.collection,base)).catch(()=>''),
          readUsageSettings(env.DB).catch(()=>null),
          providerOrigin ? contribution(env) : null,
        ]);
        const resolved = decorateCards(cards.filter(card=>card!==null),cardStyles);
        const usageOn=usageSetting?.enabled===true;
        const usageProof=usageOn&&usageSetting?.publicBlock?await publicUsageProof(env.DB).catch(()=>null):null;
        const usageBlock=usageProof?usageProofSection(usageProof):'';
        const usageScript=usageOn?`<script type="module" src="${base}/brand/usage-beacon.js"></script>`:'';
        const usageCard=(c:any)=>usageOn?` data-usage-card="${escape(c.id)}"`:'';
        const profileLinks=visibleSocials(config).map(({href,label})=>`<a href="${escape(href)}" rel="me noopener noreferrer">${escape(label)}</a>`).join("");
        const profileIdentity=config.handle?`<p class="profile-handle">@${escape(config.handle)}</p>`:'';
        const contributionHTML=contributionSection(savedInvitation?.invitation ?? null,value=>invitationHref(env,value,base));
        const share=`<div class="profile-share"><button type="button" class="secondary" data-share-profile hidden>Share profile</button><button type="button" class="secondary" data-copy-profile hidden>Copy profile link</button><p role="status" aria-live="polite" data-share-status></p><label data-share-fallback hidden>Published profile URL<input readonly value="${escape(new URL(env.PUBLIC_ORIGIN).origin+base+'/')}"></label></div><script type="module" src="${base}/brand/profile-share.js"></script>`;
        const href=(c:any)=>cardDestination(c,base,env.PROVIDER_MOUNT ?? "/guestbook");
        const contributions = resolved.filter(card => card.provider).length;
        const links = resolved.length - contributions;
        const summary = [
          links && `${links} ${links === 1 ? "link" : "links"}`,
          contributions && `${contributions} ${contributions === 1 ? "contribution" : "contributions"}`,
        ].filter(Boolean).join(" · ");
        const cardMarkup=(c:any)=>config.layout==='compact'?`<article data-gallery-item data-kind="${c.provider?'photo':'link'}"><a class="compact-link" href="${escape(href(c))}"${usageCard(c)}><span class="link-symbol">${icon(c.icon)}</span><span class="compact-copy"><span class="compact-title">${escape(c.title)}</span>${c.description?`<span class="compact-description">${escape(c.description)}</span>`:''}<span class="compact-destination">${escape(new URL(c.url).hostname)}${c.pinned?' · Pinned':''}</span></span><span class="link-direction">${icon('arrow')}</span></a></article>`:`<article data-gallery-item data-kind="${c.provider?'photo':'link'}"><a href="${escape(href(c))}"${usageCard(c)}>${c.image?`<img src="${escape(c.image)}" alt="${escape(c.title)}" width="1200" height="900" loading="lazy">`:`<div class="link-preview"><span class="link-symbol">${icon(c.icon)}</span><strong>${escape(new URL(c.url).hostname)}</strong></div>`}<h3>${escape(c.title)}</h3></a><p>${escape(c.description)}</p><span class="badge">${c.pinned?'Pinned · ':''}${c.provider?'Live source contribution':'Curated link'}</span></article>`;
        return html(
          String(config.title),
          config.layout==='profile'?creatorProfile(config,resolved,base,share,tagSection,achievementSection,href,contributionHTML,usageOn)+usageBlock+usageScript:`<section class="collection-hero" aria-labelledby="collection-title"><div class="collection-copy"><p class="collection-kicker">Linkarooie · Curated collection</p><h1 id="collection-title">${escape(config.title)}</h1>${profileIdentity}<p class="lede">${escape(config.intro)}</p>${config.bio?`<p class="profile-story">${escape(config.bio)}</p>`:""}${profileLinks?`<nav class="profile-social" aria-label="Profile links">${profileLinks}</nav>`:''}<div class="collection-actions"><a class="button" href="#collection">Explore the collection</a><a href="${base}/owner">Curate this collection</a></div>${summary ? `<p class="collection-note">${summary}</p>` : ""}${share}</div><figure><img class="collection-art" src="${base}/brand/linkarooie-art-20261018-960.webp" srcset="${base}/brand/linkarooie-art-20261018-480.webp 480w, ${base}/brand/linkarooie-art-20261018-960.webp 960w" sizes="(max-width: 820px) calc(100vw - 40px), (max-width: 1248px) 50vw, 584px" width="960" height="960" fetchpriority="high" alt="A lime kangaroo selects an orange cassette beside a handheld game and notebook in a purple workshop."><figcaption>Original illustration for Linkarooie. The collection below holds the published links and moments.</figcaption></figure></section>${contributionHTML}${tagSection}<section class="collection-section" id="collection" aria-labelledby="picks-title"><div class="collection-heading"><h2 id="picks-title">Worth a closer look</h2>${resolved.length ? "<p>Follow a link. Open a moment.</p>" : ""}</div>${resolved.length > 1 ? `<div class="gallery-controls collection-material"><label>Find in this collection<input id="gallery-search" type="search" placeholder="Caption, title or alias" autocomplete="off"></label><label>Show<select id="gallery-type" aria-label="Show"><option value="">Photos and links</option><option value="photo">Photos</option><option value="link">Links</option></select></label><button type="button" class="secondary" data-collection-solid aria-pressed="false" hidden>Solid</button></div><p id="gallery-count" class="small" role="status" aria-live="polite"></p><p id="gallery-empty" class="gallery-empty" hidden>No items match. <button type="button" id="gallery-clear" class="secondary">Clear filters</button></p>` : ""}<div class="gallery ${escape(config.layout)}">${resolved.map(cardMarkup).join("") || '<div class="collection-empty"><h3>No published links yet</h3><p>The owner can publish a link from the collection studio.</p></div>'}</div></section>${achievementSection}${usageBlock}${usageScript}`,
          base,
          "showcase",
          String(config.theme),
          String(config.intro),
          env.PUBLIC_ORIGIN,
          path,
          providerOrigin,
          config,
        );
      }
      // Keep alternate encodings and path aliases out of the static asset fallback.
      if (!/^\/[A-Za-z0-9._/-]*$/.test(path) || path.includes('//'))
        return new Response(null,{status:404,headers:{'Cache-Control':'no-store'}});
      if (env.ASSETS)
        return env.ASSETS.fetch(new Request(u.origin + path, req));
      return error("Page not found", 404);
    } catch (e) {
      if(e instanceof SourceSelectionError)return error(e.message,400);
      if(e instanceof AchievementError||e instanceof TagError||e instanceof ProfilePortabilityError||e instanceof ShareCardError||e instanceof UsageError)return error(e.message,e.status);
      return error(e instanceof Error ? e.message : "Request failed", 400);
    }
  },
} satisfies ExportedHandler<Env>;
declare const BUILD_SHA: string;
declare const MANIFEST: unknown;

export default {async fetch(req:Request,env:Env,context:ExecutionContext){
 const base=basePath(new URL(req.url),"showcase");
 const probe=health(req,base+'/healthz',"showcase",BUILD_SHA);if(probe)return probe;
 const response=await app.fetch(req,env);const event=pageEvent(req,response,base);
 if(event)publish(env,context,req,event);
 // One profile_open per successful public homepage HTML response. Counts are
 // best-effort: a storage failure never changes the page response.
 const path=new URL(req.url).pathname.slice(base.length)||'/';
 if(path==='/'&&response.status===200&&(response.headers.get('Content-Type')??'').startsWith('text/html')&&countsAsProfileOpen(req))
  await recordProfileOpen(env.DB).catch(()=>{});
 return response;
}} satisfies ExportedHandler<Env>;

function featurePicker(
  items: import("./item-provider.ts").ProviderItem[] | undefined,
  source: unknown,
  base: string,
  mount: string,
  studio: string,
) {
  if (!items) return "<p>The source is unavailable. Existing private or unavailable items stay hidden.</p>";
  if (!items.length) return `<p>No approved moments yet. <a href="${escape(studio)}">Review contributions in Guestbook</a> or <a href="#manual">add your own link</a>.</p>`;
  return `<form id="feature">
    ${source ? `<input type="hidden" name="source" value="${escape(JSON.stringify(source))}">` : ""}
    <label>Source contribution<select name="item" required>
      <option value="">Choose a moment</option>
      ${items.map((item,index) => `<option value="${escape(item.id)}">${index+1}. ${escape(item.title)}</option>`).join("")}
    </select></label>
    <div aria-live="polite" data-moment-preview></div>
    ${items.map(item => `<template data-moment><figure>
      <img src="${escape(item.image)}" alt="${escape(item.title)}" width="384" height="288" referrerpolicy="no-referrer">
      <figcaption>${escape(item.description)} <a href="${escape(cardDestination(item,base,mount))}" target="_blank" rel="noopener noreferrer">Open the original in Guestbook</a></figcaption>
    </figure></template>`).join("")}
    <button>Feature publicly</button>
  </form>`;
}
