// Assemble tools/notifs-worker.js (le code à coller dans Cloudflare) à partir de coach.js et tools/notifs-src.js.
// À relancer après chaque modification de l'un des deux : node tools/make-notifs-worker.js
const fs = require('fs'), path = require('path');
const R = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const key = (R('config.js').match(/apiKey\s*:\s*"([^"]+)"/) || [])[1];
if (!key) throw new Error('apiKey introuvable dans config.js');
const out = '// Fichier assemblé par tools/make-notifs-worker.js : ne pas modifier à la main.\n'
  + R('coach.js') + '\n' + R('tools/notifs-src.js').replace("'__API_KEY__'", JSON.stringify(key));
fs.writeFileSync(path.join(__dirname, 'notifs-worker.js'), out);
console.log('tools/notifs-worker.js prêt (' + out.length + ' caractères)');
