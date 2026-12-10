// Fichier assemblé par tools/make-notifs-worker.js : ne pas modifier à la main.
// Coach Los Santos : messages de rappel (eau, repas, séance).
// Chaque type a 5 niveaux : plus le coach a envoyé de rappels sans réponse, plus il est dur.
(function (root) {
  const M = {
    water: [
      ["💧 {n}, t'as pas bu depuis un moment. Un grand verre d'eau, maintenant.", "💧 Petit rappel : tes muscles sont faits d'eau. Les tiens sont à sec.", "💧 Hydrate-toi {n}. Un verre et on n'en parle plus."],
      ["💧 Toujours pas bu ? Même un cactus boit plus que toi, {n}.", "💧 {n}, ta gourde se sent seule. Va la voir.", "💧 T'attends quoi, qu'il pleuve dans ta bouche ? Bois."],
      ["💧 {n}, tu te transformes en raisin sec. BOIS.", "💧 Le chameau du désert te trouve déshydraté. Le CHAMEAU, {n}.", "💧 Ton pump va ressembler à un ballon crevé. Un verre d'eau, vite."],
      ["💧 Espèce de pruneau sur pattes, tu vas boire oui ou merde ?", "💧 {n}, ta plante verte est mieux hydratée que toi. Bouge.", "💧 Je vais t'envoyer les pompiers avec la lance à incendie. BOIS."],
      ["💧 {n}, limace desséchée, lève ton cul et va remplir ce putain de verre.", "💧 Dernier avertissement, sac de poussière ambulant : DE L'EAU. MAINTENANT.", "💧 J'ai coaché des cailloux plus hydratés que toi. Honte à toi, {n}."]
    ],
    eat: [
      ["🍗 {n}, t'as pas noté de repas. Les muscles poussent pas avec de l'air.", "🍗 Repas pas noté. Si t'as mangé, note-le. Sinon, va manger.", "🍗 Ta prise de masse attend son carburant, {n}."],
      ["🍗 Toujours rien dans l'assiette ? Tu fais un régime de mannequin ou quoi ?", "🍗 {n}, même un moineau mange plus que toi.", "🍗 L'estomac vide, c'est pas une stratégie, c'est une erreur."],
      ["🍗 {n}, tes biceps sont en train de se manger entre eux. Va bouffer.", "🍗 Avec ce que t'as mangé aujourd'hui, une fourmi crève de faim.", "🍗 Prendre du muscle en jeûnant ? Génie. Va manger."],
      ["🍗 Espèce de crevette, va te faire un plat de pâtes. Tout de suite.", "🍗 {n}, tes muscles fondent pendant que tu scrolles. Mange, bordel.", "🍗 J'ai vu des squelettes d'Halloween plus remplis que toi. Mange."],
      ["🍗 {n}, t'es un cure-dent avec des chaussures. Va manger, putain.", "🍗 C'est plus de la sèche, c'est de la disparition. BOUFFE, sac d'os.", "🍗 Je démissionne si t'as pas mangé dans l'heure. Bouge ton cul jusqu'au frigo."]
    ],
    sess: [
      ["🏋️ {n}, c'est jour de séance. La salle t'attend.", "🏋️ Séance prévue aujourd'hui. Sac prêt ? On y va.", "🏋️ Rappel du coach : aujourd'hui on soulève, {n}."],
      ["🏋️ Toujours pas à la salle ? Les haltères vont croire que t'es mort.", "🏋️ {n}, ton canapé a pas besoin de toi. Ta séance, si.", "🏋️ Les excuses font pas grossir les bras. Va t'entraîner."],
      ["🏋️ {n}, même ta grand-mère a fait sa séance aujourd'hui.", "🏋️ Tu fais une prise de masse ou une prise de canapé ? Bouge.", "🏋️ Pendant que tu glandes, quelqu'un soulève ta barre à ta place."],
      ["🏋️ Espèce de mollusque, lève-toi et va à la salle. Maintenant.", "🏋️ {n}, t'as la motivation d'une moule pas fraîche. Va soulever.", "🏋️ Ton programme pleure. Tes muscles pleurent. Moi je pleure. Bouge."],
      ["🏋️ {n}, grosse feignasse, bouge ton cul à la salle ou je supprime tes records.", "🏋️ T'es une larve. Une larve qui avait une séance de prévue. Lève-toi, putain.", "🏋️ Dernier appel, sac de patates : séance maintenant ou je te renomme « Crevette » dans le classement."]
    ]
  };
  // Ton bienveillant (profil « maison », 55 ans et plus) : jamais d'insulte, un seul niveau.
  const SOFT = {
    water: [["💧 {n}, pense à boire un verre d'eau.", "💧 Petit rappel : un verre d'eau, ça fait du bien.", "💧 {n}, ta bouteille d'eau t'attend."]],
    eat: [["🍽️ {n}, pense à noter ton repas quand tu as mangé.", "🍽️ Un repas avec des protéines aide tes muscles, {n}.", "🍽️ Petit rappel : note ce que tu as mangé aujourd'hui."]],
    sess: [["🏠 {n}, ta séance de 30 minutes à la maison t'attend.", "🏠 C'est le jour de ta séance, {n}. Une chaise, un peu de place, et c'est parti.", "🏠 30 minutes pour toi aujourd'hui, {n} ? Le téléphone te guide."]]
  };
  // st : { d:'AAAA-MM-JJ', water, wt, meals, done, next:{'AAAA-MM-JJ':1}, soft }  h : heure locale  today : 'AAAA-MM-JJ'
  function need(st, h, today) {
    const fresh = st.d === today, w = fresh ? +st.water || 0 : 0, m = fresh ? +st.meals || 0 : 0, done = fresh && !!st.done;
    const plan = !!(st.next && st.next[today]), out = [];
    if (plan && !done && h >= 17) out.push('sess');
    const em = h >= 21 ? 3 : h >= 15 ? 2 : h >= 11 ? 1 : 0;
    if (m < em) out.push('eat');
    const wt = Math.max(6, Math.min(16, +st.wt || 8)); // objectif du jour en verres (selon poids, âge, activité…)
    const ew = Math.max(0, Math.min(wt, Math.round((h - 8) * wt / 13)));
    if (w < ew - 2) out.push('water');
    return out;
  }
  function pick(st, h, today, lvl, lastK) {
    const ks = need(st, h, today);
    if (!ks.length) return null;
    const k = ks.find(x => x !== lastK) || ks[0], B = st.soft ? SOFT : M, L = B[k][Math.max(0, Math.min(lvl | 0, B[k].length - 1))];
    const n = String(st.name || '').trim().split(/\s+/)[0] || 'champion';
    return { k, t: 'Coach Los Santos', b: L[Math.floor(Math.random() * L.length)].replace(/\{n\}/g, n) };
  }
  const C = { M, SOFT, need, pick };
  root.COACH = C;
  if (typeof module !== 'undefined' && module.exports) module.exports = C;
})(typeof self !== 'undefined' ? self : globalThis);

// Serveur des notifications Santos Fit (Cloudflare Worker).
// Ce fichier est assemblé avec coach.js dans tools/notifs-worker.js par : node tools/make-notifs-worker.js
//
// L'appli appelle POST / avec le jeton Firebase de l'expéditeur et { k, id } :
//   dm    : message privé dans dms/{id}            -> les autres membres de la conversation
//   like  : like sur le post posts/{id}            -> l'auteur du post
//   cm    : commentaire posts/{id}/c/{cid}         -> l'auteur du post
//   story : nouvelle story posts/{id}              -> tous les joueurs abonnés aux notifs
// Le serveur relit chaque événement dans Firestore avant d'envoyer : on ne peut pas le faire mentir.
// Toutes les heures (déclencheur Cron), il envoie aussi les rappels du coach (coach.js).
//
// Secrets du Worker :
//   VAPID       : {"d","x","y"} donné par tools/notifs.html
//   FIREBASE_SA : le fichier JSON du compte de service Firebase
const PROJECT = 'santos-fit';
const SITE = 'https://joaquim1410.github.io/santos-fit/';
const ORIGINS = ['https://joaquim1410.github.io'];
const API_KEY = "AIzaSyBhhgtGE3bSIMl5THftjGuWbekAecGEitg"; // remplie depuis config.js par make-notifs-worker.js
const DB = `https://firestore.googleapis.com/v1/projects/${PROJECT}/databases/(default)/documents`;

const te = new TextEncoder();
const b64u = b => { let s = ''; const a = new Uint8Array(b); for (let i = 0; i < a.length; i++) s += String.fromCharCode(a[i]); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
const unb64u = s => { s = String(s).replace(/-/g, '+').replace(/_/g, '/'); s += '='.repeat((4 - s.length % 4) % 4); const r = atob(s); return Uint8Array.from(r, c => c.charCodeAt(0)); };
const cat = (...a) => { const n = a.reduce((x, y) => x + y.length, 0), o = new Uint8Array(n); let p = 0; for (const x of a) { o.set(x, p); p += x.length; } return o; };
const cut = (s, n) => { s = String(s == null ? '' : s).replace(/\s+/g, ' ').trim(); return s.length > n ? s.slice(0, n - 1) + '…' : s; };

// ---------- Web Push (RFC 8291 aes128gcm + VAPID RFC 8292) ----------
async function hmac(key, data) { const k = await crypto.subtle.importKey('raw', key, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']); return new Uint8Array(await crypto.subtle.sign('HMAC', k, data)); }
async function encrypt(sub, payload) {
  const ua = unb64u(sub.keys.p256dh), auth = unb64u(sub.keys.auth);
  const uaKey = await crypto.subtle.importKey('raw', ua, { name: 'ECDH', namedCurve: 'P-256' }, false, []);
  const as = await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits']);
  const asPub = new Uint8Array(await crypto.subtle.exportKey('raw', as.publicKey));
  const shared = new Uint8Array(await crypto.subtle.deriveBits({ name: 'ECDH', public: uaKey }, as.privateKey, 256));
  const ikm = await hmac(await hmac(auth, shared), cat(te.encode('WebPush: info\0'), ua, asPub, new Uint8Array([1])));
  const salt = crypto.getRandomValues(new Uint8Array(16)), prk = await hmac(salt, ikm);
  const cek = (await hmac(prk, cat(te.encode('Content-Encoding: aes128gcm\0'), new Uint8Array([1])))).slice(0, 16);
  const nonce = (await hmac(prk, cat(te.encode('Content-Encoding: nonce\0'), new Uint8Array([1])))).slice(0, 12);
  const key = await crypto.subtle.importKey('raw', cek, 'AES-GCM', false, ['encrypt']);
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv: nonce }, key, cat(te.encode(payload), new Uint8Array([2]))));
  const head = new Uint8Array(21); head.set(salt); new DataView(head.buffer).setUint32(16, 4096); head[20] = 65;
  return cat(head, asPub, ct);
}
let vapidKey = null;
async function vapid(env, endpoint) {
  const v = JSON.parse(env.VAPID);
  if (!vapidKey) vapidKey = await crypto.subtle.importKey('jwk', { kty: 'EC', crv: 'P-256', d: v.d, x: v.x, y: v.y, ext: true }, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
  const h = b64u(te.encode(JSON.stringify({ typ: 'JWT', alg: 'ES256' })));
  const p = b64u(te.encode(JSON.stringify({ aud: new URL(endpoint).origin, exp: Math.floor(Date.now() / 1000) + 12 * 3600, sub: SITE })));
  const sig = await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, vapidKey, te.encode(h + '.' + p));
  return `vapid t=${h}.${p}.${b64u(sig)}, k=${pubKey(v)}`;
}
const pubKey = v => b64u(cat(new Uint8Array([4]), unb64u(v.x), unb64u(v.y)));
// Renvoie le code HTTP du service de push (201 = envoyé, 404/410 = abonnement mort)
async function sendPush(env, sub, msg, ttl) {
  const body = await encrypt(sub, JSON.stringify(msg));
  const r = await fetch(sub.endpoint, { method: 'POST', body, headers: {
    Authorization: await vapid(env, sub.endpoint), 'Content-Encoding': 'aes128gcm', 'Content-Type': 'application/octet-stream', TTL: String(ttl || 86400), Urgency: 'high' } });
  return r.status;
}

// ---------- Firestore (compte de service) ----------
let adminTok = null, adminExp = 0;
async function admin(env) {
  if (adminTok && Date.now() < adminExp) return adminTok;
  const sa = JSON.parse(env.FIREBASE_SA), now = Math.floor(Date.now() / 1000);
  const pem = sa.private_key.replace(/-----[^-]+-----/g, '').replace(/\s+/g, '');
  const key = await crypto.subtle.importKey('pkcs8', Uint8Array.from(atob(pem), c => c.charCodeAt(0)), { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['sign']);
  const h = b64u(te.encode(JSON.stringify({ alg: 'RS256', typ: 'JWT' })));
  const p = b64u(te.encode(JSON.stringify({ iss: sa.client_email, scope: 'https://www.googleapis.com/auth/datastore', aud: 'https://oauth2.googleapis.com/token', iat: now, exp: now + 3600 })));
  const jwt = h + '.' + p + '.' + b64u(await crypto.subtle.sign('RSASSA-PKCS1-v1_5', key, te.encode(h + '.' + p)));
  const r = await (await fetch('https://oauth2.googleapis.com/token', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: 'grant_type=urn%3Aietf%3Aparams%3Aoauth%3Agrant-type%3Ajwt-bearer&assertion=' + jwt })).json();
  if (!r.access_token) throw new Error('Compte de service refusé : ' + JSON.stringify(r).slice(0, 200));
  adminTok = r.access_token; adminExp = Date.now() + 50 * 60e3; return adminTok;
}
const dec = v => 'stringValue' in v ? v.stringValue : 'integerValue' in v ? +v.integerValue : 'doubleValue' in v ? v.doubleValue
  : 'booleanValue' in v ? v.booleanValue : 'mapValue' in v ? decM(v.mapValue.fields || {}) : 'arrayValue' in v ? (v.arrayValue.values || []).map(dec) : null;
const decM = f => Object.fromEntries(Object.entries(f).map(([k, v]) => [k, dec(v)]));
const enc = v => typeof v === 'boolean' ? { booleanValue: v } : Number.isInteger(v) ? { integerValue: String(v) } : typeof v === 'number' ? { doubleValue: v }
  : Array.isArray(v) ? { arrayValue: { values: v.map(enc) } } : v && typeof v === 'object' ? { mapValue: { fields: Object.fromEntries(Object.entries(v).map(([k, x]) => [k, enc(x)])) } } : { stringValue: String(v) };
const seg = s => String(s).split('/').map(encodeURIComponent).join('/');
async function fsGet(env, path) {
  const r = await fetch(`${DB}/${seg(path)}`, { headers: { Authorization: 'Bearer ' + await admin(env) } });
  if (!r.ok) return null; const d = await r.json(); return Object.assign(decM(d.fields || {}), { _name: d.name });
}
async function fsList(env, path) {
  const r = await fetch(`${DB}/${seg(path)}?pageSize=20`, { headers: { Authorization: 'Bearer ' + await admin(env) } });
  if (!r.ok) return []; const d = await r.json(); return (d.documents || []).map(x => Object.assign(decM(x.fields || {}), { _name: x.name, _id: x.name.split('/').pop() }));
}
async function allSubs(env) {
  const r = await (await fetch(DB + ':runQuery', { method: 'POST', headers: { Authorization: 'Bearer ' + await admin(env), 'Content-Type': 'application/json' },
    body: JSON.stringify({ structuredQuery: { from: [{ collectionId: 'push', allDescendants: true }] } }) })).json();
  if (!Array.isArray(r)) throw new Error('Lecture des abonnements impossible : ' + JSON.stringify(r).slice(0, 200));
  return r.filter(x => x.document).map(x => { const n = x.document.name; return Object.assign(decM(x.document.fields || {}), { _name: n, _id: n.split('/').pop(), _uid: n.split('/').slice(-3)[0] }); });
}
async function fsPatch(env, name, o) {
  const qs = Object.keys(o).map(k => 'updateMask.fieldPaths=' + k).join('&');
  await fetch(`https://firestore.googleapis.com/v1/${name}?${qs}&currentDocument.exists=true`, { method: 'PATCH', headers: { Authorization: 'Bearer ' + await admin(env), 'Content-Type': 'application/json' },
    body: JSON.stringify({ fields: Object.fromEntries(Object.entries(o).map(([k, v]) => [k, enc(v)])) }) });
}

// ---------- Qui envoie ? ----------
async function whoAmI(req) {
  const t = (req.headers.get('Authorization') || '').replace(/^Bearer\s+/i, '');
  if (!t || t.length > 4000) return null;
  const r = await (await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${API_KEY}`, { method: 'POST', headers: { 'Content-Type': 'application/json', Referer: SITE }, body: JSON.stringify({ idToken: t }) })).json();
  return r && r.users && r.users[0] && r.users[0].localId || null;
}
async function nameOf(env, uid, pid) {
  const b = await fsGet(env, 'board/' + uid), L = b && Array.isArray(b.profiles) ? b.profiles : [];
  const e = L.find(x => x && x.pid === pid) || (L.length === 1 ? L[0] : null);
  return cut(e && e.name || 'Un pote', 24).split(' ')[0];
}
const ok = s => s && s.on && !s.dead && s.sub && s.sub.endpoint && s.sub.keys;
async function deliver(env, list, msg) {
  let n = 0;
  await Promise.all(list.filter(ok).map(async s => {
    try { const st = await sendPush(env, s.sub, msg); if (st === 404 || st === 410) await fsPatch(env, s._name, { dead: true }); else if (st < 300) n++; }
    catch (e) { console.log('Envoi échoué', e.message); }
  }));
  return n;
}

// ---------- Événements ----------
const recent = new Map();
async function event(env, uid, b) {
  const k = String(b.k || ''), id = String(b.id || '');
  if (!/^[A-Za-z0-9_-]{1,120}$/.test(id)) return 'id';
  const key = `${uid}|${k}|${id}|${b.cid || ''}`;
  if (k !== 'dm' && recent.has(key) && Date.now() - recent.get(key) < 10 * 60e3) return 'déjà envoyé';
  recent.set(key, Date.now()); if (recent.size > 2000) recent.clear();
  const now = Date.now();
  if (k === 'dm') {
    const c = await fsGet(env, 'dms/' + id);
    if (!c || !Array.isArray(c.u) || !c.u.includes(uid) || !c.last || now - +c.last.ts > 5 * 60e3) return 'conversation';
    const from = c.last.from, pids = (Array.isArray(c.p) ? c.p : []).filter(p => p !== from);
    const subs = (await Promise.all([...new Set(c.u)].map(u => fsList(env, `users/${u}/push`)))).flat().filter(s => pids.includes(s._id));
    const who = cut(c.n && c.n[from] && c.n[from].name || 'Un pote', 24), grp = c.g && c.g.name ? cut(c.g.name, 30) : '';
    return deliver(env, subs, { t: grp ? `${who} · ${grp}` : who, b: cut(c.last.t || (c.last.k ? 'T\'a envoyé un truc 👀' : 'Nouveau message'), 140), k: 'dm:' + id, tag: 'dm-' + id, n: 1 });
  }
  const p = await fsGet(env, 'posts/' + id);
  if (!p) return 'post';
  if (k === 'story') {
    if (p.uid !== uid || p.type !== 'story' || now - +p.ts > 10 * 60e3) return 'story';
    const who = await nameOf(env, uid, p.pid), subs = (await allSubs(env)).filter(s => s._uid !== uid);
    return deliver(env, subs, { t: '📸 Nouvelle story', b: `${who} vient de poster une story`, k: 'story:' + id, tag: 'story-' + uid, n: 1 });
  }
  if (p.uid === uid || !p.uid) return 'soi-même';
  const target = await fsGet(env, `users/${p.uid}/push/${p.pid}`);
  if (!target) return 'pas abonné';
  if (k === 'like') {
    if (p.type === 'story' || !Array.isArray(p.likes) || !p.likes.includes(uid)) return 'like';
    const who = await nameOf(env, uid, b.pid);
    return deliver(env, [target], { t: '❤️ Nouveau like', b: `${who} a aimé ton post${p.text ? ' « ' + cut(p.text, 50) + ' »' : ''}`, k: 'post:' + id, tag: 'like-' + id, n: 1 });
  }
  if (k === 'cm') {
    if (!/^[A-Za-z0-9_-]{1,60}$/.test(String(b.cid || ''))) return 'cid';
    const c = await fsGet(env, `posts/${id}/c/${b.cid}`);
    if (!c || c.uid !== uid || now - +c.ts > 10 * 60e3) return 'commentaire';
    return deliver(env, [target], { t: `💬 ${cut(c.name || 'Un pote', 24)} a commenté`, b: cut(c.text, 140), k: 'post:' + id, tag: 'cm-' + id, n: 1 });
  }
  return 'type';
}

// ---------- Rappels du coach (toutes les heures) ----------
async function coach(env) {
  const C = globalThis.COACH, rows = await allSubs(env), now = Date.now(); let seen = 0, sent = 0;
  for (const st of rows) {
    if (!ok(st)) continue; seen++;
    let h, today;
    try {
      h = +new Intl.DateTimeFormat('en-GB', { timeZone: st.tz || 'Europe/Paris', hour: '2-digit', hourCycle: 'h23' }).format(now);
      today = new Intl.DateTimeFormat('en-CA', { timeZone: st.tz || 'Europe/Paris', year: 'numeric', month: '2-digit', day: '2-digit' }).format(now);
    } catch (e) { continue; }
    if (h < 9 || h >= 23) continue;
    const cnt = st.nd === today ? (st.cnt | 0) : 0;
    if (cnt >= 6 || now - (+st.last || 0) < 110 * 60e3) continue;
    const lvl = +st.n || 0, m = C.pick(st, h, today, lvl, st.k);
    if (!m) continue;
    try {
      const s = await sendPush(env, st.sub, { t: m.t, b: m.b, k: m.k, n: Math.min(lvl + 1, 9), tag: 'coach-' + m.k }, 3600);
      if (s === 404 || s === 410) { await fsPatch(env, st._name, { dead: true }); continue; }
      if (s >= 300) { console.log('Envoi refusé', s); continue; }
      sent++;
      const log = (Array.isArray(st.log) ? st.log : []).concat({ b: m.b, k: m.k, ts: now }).slice(-20);
      await fsPatch(env, st._name, { n: Math.min(lvl + 1, 9), last: now, nd: today, cnt: cnt + 1, k: m.k, log });
    } catch (e) { console.log('Envoi échoué', e.message); }
  }
  console.log(`Coach : ${seen} abonnés, ${sent} rappels envoyés`);
}

export default {
  async fetch(req, env) {
    const o = req.headers.get('Origin') || '', cors = { 'Access-Control-Allow-Origin': ORIGINS.includes(o) ? o : ORIGINS[0], 'Access-Control-Allow-Headers': 'Authorization, Content-Type', 'Access-Control-Allow-Methods': 'POST, GET', Vary: 'Origin' };
    const J = (v, s) => new Response(JSON.stringify(v), { status: s || 200, headers: Object.assign({ 'Content-Type': 'application/json' }, cors) });
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
    if (!env.VAPID || !env.FIREBASE_SA) return J({ error: 'Secrets VAPID ou FIREBASE_SA manquants' }, 500);
    if (req.method === 'GET') return J({ ok: true, key: pubKey(JSON.parse(env.VAPID)) });
    if (req.method !== 'POST' || !ORIGINS.includes(o)) return J({ error: 'non' }, 403);
    try {
      const uid = await whoAmI(req); if (!uid) return J({ error: 'connexion' }, 401);
      const b = await req.json().catch(() => ({}));
      return J({ r: await event(env, uid, b) });
    } catch (e) { console.log(e.message); return J({ error: 'serveur' }, 500); }
  },
  async scheduled(ev, env, ctx) { ctx.waitUntil(coach(env)); }
};
