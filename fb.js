// Connexion, base de données et assistant (Firebase)
const V = '12.19.0', B = 'https://www.gstatic.com/firebasejs/' + V + '/';
const [App, A, F, AI] = await Promise.all([
  import(B + 'firebase-app.js'), import(B + 'firebase-auth.js'),
  import(B + 'firebase-firestore.js'), import(B + 'firebase-ai.js')
]);
let auth, db, ai;

export function init(cfg, o) {
  const app = App.initializeApp(cfg);
  try {
    auth = A.initializeAuth(app, { persistence: [A.indexedDBLocalPersistence, A.browserLocalPersistence, A.inMemoryPersistence], popupRedirectResolver: A.browserPopupRedirectResolver });
  } catch (e) { auth = A.getAuth(app); }
  try {
    if (o && o.lite) throw 0;
    db = F.initializeFirestore(app, { ignoreUndefinedProperties: true, localCache: F.persistentLocalCache({ tabManager: F.persistentMultipleTabManager() }) });
  } catch (e) {
    db = F.initializeFirestore(app, { ignoreUndefinedProperties: true });
  }
  ai = AI.getAI(app, { backend: new AI.GoogleAIBackend() });
}

export const onUser = cb => A.onAuthStateChanged(auth, cb);
export const signInGoogle = () => A.signInWithPopup(auth, new A.GoogleAuthProvider());
export const signInEmail = (e, p) => A.signInWithEmailAndPassword(auth, e, p);
export const signUpEmail = (e, p) => A.createUserWithEmailAndPassword(auth, e, p);
export const resetPw = e => A.sendPasswordResetEmail(auth, e);
export const signOut = () => A.signOut(auth);

function coll(path) {
  const c = F.collection(db, ...path.split('/'));
  return {
    doc: id => { const r = F.doc(c, id); return { set: v => F.setDoc(r, v), delete: () => F.deleteDoc(r) }; },
    get: async () => {
      const s = await F.getDocs(c);
      return { docs: s.docs.map(d => ({ id: d.id, data: () => d.data() })), metadata: { fromCache: s.metadata.fromCache } };
    }
  };
}
export const dbShim = { collection: coll };

const MODELS = ['gemini-3.5-flash', 'gemini-3.5-flash-lite', 'gemini-flash-lite-latest'];
async function gen(req, extra, quick) {
  let err;
  for (const m of quick ? MODELS.slice(1).concat(MODELS[0]) : MODELS) {
    try { return (await AI.getGenerativeModel(ai, Object.assign({ model: m }, extra || {})).generateContent(req)).response; }
    catch (e) { err = e; const m = String(e && e.message); if (/\b40[013]\b|permission|api key|app check/i.test(m) && !/404|not found|no longer/i.test(m)) throw e; }
  }
  throw err;
}
async function blobPart(b) {
  const u = new Uint8Array(await b.arrayBuffer()); let s = '';
  for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000));
  return { inlineData: { mimeType: b.type || 'image/jpeg', data: btoa(s) } };
}
const toContents = input => typeof input === 'string'
  ? [{ role: 'user', parts: [{ text: input }] }]
  : input.map(m => ({ role: m.role === 'assistant' ? 'model' : 'user', parts: [{ text: String(m.content) }] }));
function cleanSchema(s) {
  if (Array.isArray(s)) return s.map(cleanSchema);
  if (!s || typeof s !== 'object') return s;
  const o = {};
  for (const k in s) { if (k === 'enum') continue; o[k] = cleanSchema(s[k]); }
  if (s.enum && !o.description) o.description = 'Une de : ' + s.enum.join(', ');
  return o;
}
export async function sample(input, opts = {}) {
  const contents = toContents(input);
  if (opts.images && opts.images.length) contents[contents.length - 1].parts.push(...await Promise.all(opts.images.map(blobPart)));
  const tools = opts.tools && opts.tools.length
    ? [{ functionDeclarations: opts.tools.map(t => ({ name: t.name, description: t.description, parameters: cleanSchema(t.inputSchema || { type: 'object', properties: {} }) })) }]
    : undefined;
  for (let i = 0; i < 6; i++) {
    const req = tools ? { contents, tools } : { contents };
    const r = await gen(req, opts.json ? { generationConfig: { responseMimeType: 'application/json' } } : undefined, opts.modelTier === 'quick');
    const calls = (r.functionCalls && r.functionCalls()) || [];
    if (!calls.length) { const text = r.text(); if (opts.onText) opts.onText({ text, delta: text }); return { text, truncated: false }; }
    contents.push(r.candidates[0].content);
    const parts = [];
    for (const c of calls) {
      const t = opts.tools.find(x => x.name === c.name); let out;
      try { out = t ? await t.execute(c.args || {}) : { error: 'outil inconnu' }; } catch (e) { out = { error: String((e && e.message) || e) }; }
      parts.push({ functionResponse: { name: c.name, response: { result: out } } });
    }
    contents.push({ role: 'user', parts });
  }
  return { text: '…', truncated: true };
}
sample.json = async (input, opts = {}) => {
  const r = await sample(input, Object.assign({}, opts, { json: true }));
  return JSON.parse(r.text.trim().replace(/^```(?:json)?/, '').replace(/```$/, ''));
};
sample.limits = async () => ({ images: true });

// Fil social
const me = () => auth.currentUser && auth.currentUser.uid;
const P_ = id => F.doc(db, 'posts', id);
export const social = {
  feed: async n => (await F.getDocs(F.query(F.collection(db, 'posts'), F.orderBy('ts', 'desc'), F.limit(n || 40)))).docs.map(d => Object.assign({ id: d.id }, d.data())),
  page: async (n, before) => (await F.getDocs(before ? F.query(F.collection(db, 'posts'), F.orderBy('ts', 'desc'), F.startAfter(before), F.limit(n || 20)) : F.query(F.collection(db, 'posts'), F.orderBy('ts', 'desc'), F.limit(n || 20)))).docs.map(d => Object.assign({ id: d.id }, d.data())),
  stories: async () => (await F.getDocs(F.query(F.collection(db, 'posts'), F.where('ts', '>', Date.now() - 864e5), F.orderBy('ts', 'desc'), F.limit(200)))).docs.map(d => Object.assign({ id: d.id }, d.data())).filter(x => x.type === 'story'),
  mine: async () => (await F.getDocs(F.query(F.collection(db, 'posts'), F.where('uid', '==', me())))).docs.map(d => Object.assign({ id: d.id }, d.data())),
  patch: (id, v) => F.updateDoc(P_(id), v),
  post: v => F.addDoc(F.collection(db, 'posts'), Object.assign({}, v, { uid: me(), ts: Date.now(), likes: [], nc: 0 })),
  del: id => F.deleteDoc(P_(id)),
  like: (id, on) => F.updateDoc(P_(id), { likes: on ? F.arrayUnion(me()) : F.arrayRemove(me()) }),
  comments: async id => (await F.getDocs(F.query(F.collection(db, 'posts', id, 'c'), F.orderBy('ts')))).docs.map(d => Object.assign({ id: d.id }, d.data())),
  comment: async (id, v) => { const r = await F.addDoc(F.collection(db, 'posts', id, 'c'), Object.assign({}, v, { uid: me(), ts: Date.now() })); await F.updateDoc(P_(id), { nc: F.increment(1) }); return r.id; },
  delComment: async (id, cid) => { await F.deleteDoc(F.doc(db, 'posts', id, 'c', cid)); await F.updateDoc(P_(id), { nc: F.increment(-1) }); }
};

// Messages privés : dms/{pidA_pidB} (u = comptes des deux joueurs, p = leurs profils), messages dans dms/{id}/m
const DM_ = id => F.doc(db, 'dms', id);
export const dm = {
  watchList: cb => F.onSnapshot(F.query(F.collection(db, 'dms'), F.where('u', 'array-contains', me())),
    s => cb(s.docs.map(d => Object.assign({ id: d.id }, d.data()))), e => cb(null, e)),
  watch: (id, cb) => F.onSnapshot(F.query(F.collection(db, 'dms', id, 'm'), F.orderBy('ts', 'desc'), F.limit(60)),
    s => cb(s.docs.map(d => Object.assign({ id: d.id }, d.data())).reverse()), e => cb(null, e)),
  send: async (id, head, msg) => {
    const ts = Date.now();
    await F.setDoc(DM_(id), Object.assign({}, head, { ts, last: { t: String(msg.t || '').slice(0, 80), k: msg.k || '', from: msg.from, ts } }), { merge: true });
    await F.addDoc(F.collection(db, 'dms', id, 'm'), Object.assign({}, msg, { fu: me(), ts }));
  },
  read: (id, pid) => F.setDoc(DM_(id), { r: { [pid]: Date.now() } }, { merge: true }),
  del: (id, mid) => F.deleteDoc(F.doc(db, 'dms', id, 'm', mid))
};

// Notifs instantanées : prévient le serveur (window.NOTIF_URL, tools/notifs-src.js) qu'un événement vient d'avoir lieu.
// Le serveur relit l'événement dans Firestore avant d'envoyer la notif aux bonnes personnes.
export const notify = async v => {
  const u = window.NOTIF_URL; if (!u || !auth.currentUser) return;
  try { const t = await auth.currentUser.getIdToken(); await fetch(u, { method: 'POST', keepalive: true, headers: { Authorization: 'Bearer ' + t, 'Content-Type': 'application/json' }, body: JSON.stringify(v) }); } catch (e) { }
};

// Notifications du coach : users/{uid}/push/{profil} (eau, repas, séance du jour, abonnement)
export const push = {
  save: (pid, v) => F.setDoc(F.doc(db, 'users', me(), 'push', pid), v, { merge: true }),
  get: async pid => { const s = await F.getDoc(F.doc(db, 'users', me(), 'push', pid)); return s.exists() ? s.data() : null; }
};
