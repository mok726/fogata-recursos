#!/usr/bin/env node
// Muestra la cola de la publicación semanal de fichas ocultas
// (misma lógica que /pendientes/, ver lib/cola-publicacion.js).
//
//   node scripts/cola-publicacion.js            próxima tanda + resumen
//   node scripts/cola-publicacion.js --todas    todas las tandas
//   node scripts/cola-publicacion.js --aplicar  publica la próxima tanda:
//       borra estado, motivo_estado y titular_pendiente, y sube
//       version (DRAFT → 1.00; si no, +0.01).

const fs = require("fs");
const path = require("path");
const matter = require("gray-matter");
const { armarCola } = require("../lib/cola-publicacion");

const raiz = path.join(__dirname, "..");
const dir = path.join(raiz, "content/activities");
const args = process.argv.slice(2);

const fichas = fs.readdirSync(dir).filter(f => f.endsWith(".md")).map(f => {
  const archivo = path.join(dir, f);
  return { slug: f.slice(0, -3), archivo, data: matter(fs.readFileSync(archivo, "utf8")).data };
});

const cola = armarCola(fichas, { raiz });
const b = cola.bloqueadas;
console.log(`En cola: ${cola.total} (${cola.tandas.length} tandas) · frenadas: ${cola.frenadas.length} · ` +
  `bloqueadas: permiso ${b.permiso}, edición ${b["edición"]}, sin imagen ${b.imagen}`);

const mostrar = args.includes("--todas") ? cola.tandas : cola.tandas.slice(0, 1);
for (const t of mostrar) {
  console.log(`\n${t.fecha.toISOString().slice(0, 10)}`);
  for (const f of t.fichas) console.log(`  ${f.coleccion}\t${f.slug}\t${f.data.title}`);
}

if (args.includes("--aplicar") && cola.tandas.length) {
  for (const f of cola.tandas[0].fichas) {
    const texto = fs.readFileSync(f.archivo, "utf8");
    const m = texto.match(/^---\n([\s\S]*?)\n---/);
    let fm = m[1]
      .replace(/^estado:.*\n/m, "")
      .replace(/^motivo_estado:.*\n/m, "")
      .replace(/^titular_pendiente:.*\n(?:[ \t]+- .*\n)*/m, "");
    const v = String(f.data.version || "DRAFT");
    const nv = v.toUpperCase() === "DRAFT" ? "1.00" : (parseFloat(v) + 0.01).toFixed(2);
    fm = /^version:/m.test(fm) ? fm.replace(/^version:.*$/m, `version: "${nv}"`) : fm + `\nversion: "${nv}"`;
    fs.writeFileSync(f.archivo, "---\n" + fm + "\n---" + texto.slice(m[0].length));
    console.log(`publicada: ${f.slug} (version ${nv})`);
  }
}
