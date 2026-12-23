/* À lancer avant chaque mise en ligne : refait sw.js avec la liste des fichiers et une version tirée de leur contenu. */
import fs from 'node:fs'; import path from 'node:path'; import crypto from 'node:crypto'; import { fileURLToPath } from 'node:url';
const R = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), L = [];
const va = (d) => fs.readdirSync(path.join(R, d), { withFileTypes: true }).forEach((f) => { const p = path.posix.join(d, f.name); if (f.isDirectory()) va(p); else if (!/\.txt$|partage\.png$/.test(f.name)) L.push(p); });
['js', 'css', 'fonts', 'audio', 'icons'].forEach(va); L.push('manifest.webmanifest', 'index.html'); L.sort();
const h = crypto.createHash('sha256'); for (const f of L) h.update(f).update(fs.readFileSync(path.join(R, f))); h.update(fs.readFileSync(path.join(R, 'outils/sw.modele.js'))); const v = h.digest('hex').slice(0, 10);
fs.writeFileSync(path.join(R, 'sw.js'), fs.readFileSync(path.join(R, 'outils/sw.modele.js'), 'utf8').replace('__VERSION__', v).replace('__FICHIERS__', JSON.stringify(['./', ...L.filter((f) => f !== 'index.html')])));
console.log(v, L.length, 'fichiers', Math.round(L.reduce((s, f) => s + fs.statSync(path.join(R, f)).size, 0) / 1024), 'Ko');
