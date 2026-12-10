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
