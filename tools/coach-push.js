// Rappels du Coach Los Santos, envoyés en notification (lancé chaque heure par .github/workflows/coach.yml).
// Lit users/{uid}/push/{profil} : eau, nombre de repas, séance faite, abonnement aux notifications.
// Choisit un message dans coach.js et l'envoie. N'écrit que n, last, nd, cnt, k, dead et log.
// Au premier lancement, crée le compte du coach (adresse et mot de passe du secret COACH_KEY).
const fs = require('fs'), path = require('path');
const webpush = require('web-push');
const COACH = require('../coach.js');

const cfg = fs.readFileSync(path.join(__dirname, '..', 'config.js'), 'utf8');
const get = k => (cfg.match(new RegExp(k + '\\s*[:=]\\s*"([^"]*)"')) || [])[1] || '';
const API = get('apiKey'), PROJ = get('projectId'), PUB = get('COACH_PUSH_KEY');
const SITE = 'https://joaquim1410.github.io/santos-fit/';
let K;
try { K = JSON.parse(process.env.COACH_KEY || ''); } catch (e) { K = null; }
if (!K || !K.e || !K.p || !K.v) { console.log('Secret COACH_KEY absent ou invalide : rien à faire.'); process.exit(0); }
if (!PUB) { console.log('COACH_PUSH_KEY vide dans config.js : rien à faire.'); process.exit(0); }

async function signIn() {
  const u = a => `https://identitytoolkit.googleapis.com/v1/accounts:${a}?key=${API}`;
  const o = { method: 'POST', headers: { 'Content-Type': 'application/json', Referer: SITE }, body: JSON.stringify({ email: K.e, password: K.p, returnSecureToken: true }) };
  let r = await (await fetch(u('signInWithPassword'), o)).json();
  if (r.error && /EMAIL_NOT_FOUND|INVALID_LOGIN_CREDENTIALS/.test(r.error.message)) {
    const s = await (await fetch(u('signUp'), o)).json();
    if (!s.error) { console.log('Compte du coach créé.'); r = s; }
  }
  if (r.error) throw new Error('Connexion du coach impossible : ' + r.error.message);
  return r.idToken;
}
const dec = v => 'stringValue' in v ? v.stringValue : 'integerValue' in v ? +v.integerValue : 'doubleValue' in v ? v.doubleValue
  : 'booleanValue' in v ? v.booleanValue : 'mapValue' in v ? decM(v.mapValue.fields || {}) : 'arrayValue' in v ? (v.arrayValue.values || []).map(dec) : null;
const decM = f => Object.fromEntries(Object.entries(f).map(([k, v]) => [k, dec(v)]));
const enc = v => typeof v === 'boolean' ? { booleanValue: v } : Number.isInteger(v) ? { integerValue: String(v) } : typeof v === 'number' ? { doubleValue: v }
  : Array.isArray(v) ? { arrayValue: { values: v.map(enc) } } : v && typeof v === 'object' ? { mapValue: { fields: Object.fromEntries(Object.entries(v).map(([k, x]) => [k, enc(x)])) } } : { stringValue: String(v) };

(async () => {
  webpush.setVapidDetails(SITE, PUB, K.v);
  const tok = await signIn(), H = { Authorization: 'Bearer ' + tok, 'Content-Type': 'application/json' };
  const DB = `https://firestore.googleapis.com/v1/projects/${PROJ}/databases/(default)/documents`;
  const rows = await (await fetch(DB + ':runQuery', { method: 'POST', headers: H, body: JSON.stringify({ structuredQuery: { from: [{ collectionId: 'push', allDescendants: true }] } }) })).json();
  if (!Array.isArray(rows)) throw new Error('Lecture impossible (règles Firebase ?) : ' + JSON.stringify(rows).slice(0, 300));
  const patch = async (name, o) => {
    const qs = Object.keys(o).map(k => 'updateMask.fieldPaths=' + k).join('&');
    const r = await fetch(`https://firestore.googleapis.com/v1/${name}?${qs}&currentDocument.exists=true`, { method: 'PATCH', headers: H, body: JSON.stringify({ fields: Object.fromEntries(Object.entries(o).map(([k, v]) => [k, enc(v)])) }) });
    if (!r.ok) console.log('Mise à jour refusée', r.status);
  };
  const now = Date.now(); let seen = 0, sent = 0, dead = 0;
  for (const row of rows) {
    if (!row.document) continue;
    const st = decM(row.document.fields || {});
    if (!st.on || st.dead || !st.sub || !st.sub.endpoint) continue;
    seen++;
    let h, today;
    try {
      h = +new Intl.DateTimeFormat('en-GB', { timeZone: st.tz || 'Europe/Paris', hour: '2-digit', hourCycle: 'h23' }).format(now);
      today = new Intl.DateTimeFormat('en-CA', { timeZone: st.tz || 'Europe/Paris', year: 'numeric', month: '2-digit', day: '2-digit' }).format(now);
    } catch (e) { continue; }
    if (h < 9 || h >= 23) continue;
    const cnt = st.nd === today ? (st.cnt | 0) : 0;
    if (cnt >= 6 || now - (+st.last || 0) < 110 * 60e3) continue;
    const lvl = +st.n || 0, m = COACH.pick(st, h, today, lvl, st.k);
    if (!m) continue;
    try {
      await webpush.sendNotification(st.sub, JSON.stringify({ t: m.t, b: m.b, k: m.k, n: Math.min(lvl + 1, 9), tag: 'coach-' + m.k }), { TTL: 3600, urgency: 'high' });
      sent++;
      const log = (Array.isArray(st.log) ? st.log : []).concat({ b: m.b, k: m.k, ts: now }).slice(-20);
      await patch(row.document.name, { n: Math.min(lvl + 1, 9), last: now, nd: today, cnt: cnt + 1, k: m.k, log });
    } catch (e) {
      if (e.statusCode === 404 || e.statusCode === 410) { dead++; await patch(row.document.name, { dead: true }); }
      else console.log('Envoi échoué', e.statusCode || e.message);
    }
  }
  console.log(`Abonnés : ${seen}, rappels envoyés : ${sent}, abonnements expirés : ${dead}`);
})().catch(e => { console.error(e.message); process.exit(1); });
