// Muestra qué módulos usan cosas declaradas en un módulo (para saber a qué afecta un cambio antes de hacerlo).
// Uso: node herramientas/dependencias.js 27-lobo-cuerpo-control        (juego)
//      node herramientas/dependencias.js 10-C-pestanas studio          (StudioHuman)
const ts = require(require('child_process').execSync('npm root -g').toString().trim() + '/typescript');
const fs = require('fs'), path = require('path'), B = path.join(__dirname, '..');
const man = JSON.parse(fs.readFileSync(B + '/manifiesto.json')), target = process.argv[3] === 'studio' ? 'dist/studio.html' : 'dist/index.html', mod = process.argv[2];
const lines = [], owner = [];
for (const p of man[target]) { if (!p.archivo.endsWith('.js')) continue; for (const l of fs.readFileSync(B + '/' + p.archivo, 'utf8').split('\n')) { lines.push(l); owner.push(path.basename(p.archivo, '.js')); } }
const tmp = path.join(require('os').tmpdir(), 'hm-deps.js'); fs.writeFileSync(tmp, lines.join('\n'));
const prog = ts.createProgram([tmp], { allowJs: true, noEmit: true, noLib: true, noResolve: true }), sf = prog.getSourceFile(tmp), ch = prog.getTypeChecker();
const ln = p => sf.getLineAndCharacterOfPosition(p).line, usa = {}, usadoPor = {};
(function walk(n) { if (ts.isIdentifier(n)) { const s = ch.getSymbolAtLocation(n), d = s && s.declarations && s.declarations[0]; if (d && d.getSourceFile() === sf) { const u = owner[ln(n.getStart())], m = owner[ln(d.getStart())];
  if (u !== m && m === mod) (usadoPor[u] ??= new Set()).add(s.name); if (u !== m && u === mod) (usa[m] ??= new Set()).add(s.name); } } ts.forEachChild(n, walk); })(sf);
console.log(`\n${mod} — lo usan:`); for (const k in usadoPor) console.log('  ' + k + ': ' + [...usadoPor[k]].join(', '));
console.log(`\n${mod} — depende de:`); for (const k in usa) console.log('  ' + k + ': ' + [...usa[k]].join(', '));
