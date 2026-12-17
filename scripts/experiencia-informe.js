#!/usr/bin/env node
/* Resumen de «Tu experiencia» (servicios/experiencia).
 *
 *   FOGATA_ADMIN_TOKEN=... node scripts/experiencia-informe.js [--json] [--todos]
 *
 * Muestra, por ficha, cuántos la hicieron, las estrellas, la dificultad
 * real, edades, cantidad y duración informadas, y los problemas nuevos
 * (con --todos, todos los problemas).
 */
const site = require("../content/_data/site.js");

const api = (process.env.EXPERIENCIA_API || site.experiencia.api).replace(/\/+$/, "");
const token = process.env.FOGATA_ADMIN_TOKEN;
if (!token) {
  console.error("Falta FOGATA_ADMIN_TOKEN (el ADMIN_TOKEN del Worker).");
  process.exit(1);
}
const comoJson = process.argv.includes("--json");
const todos = process.argv.includes("--todos");

async function pedir(ruta) {
  const r = await fetch(api + ruta, { headers: { Authorization: `Bearer ${token}` } });
  if (!r.ok) throw new Error(`${ruta}: ${r.status} ${await r.text()}`);
  return r.json();
}

(async () => {
  const [resumen, problemas] = await Promise.all([
    pedir("/v1/admin/resumen"),
    pedir("/v1/admin/problemas" + (todos ? "" : "?estado=nuevo"))
  ]);
  if (comoJson) {
    console.log(JSON.stringify({ ...resumen, lista_problemas: problemas.problemas }, null, 2));
    return;
  }
  const v = x => (x === null || x === undefined ? "–" : String(x));
  console.log(`Fichas con datos: ${resumen.fichas.length}\n`);
  console.log(["ficha", "hechas", "★ prom (votos)", "fácil/media/difícil", "edades (med.)", "cantidad (med.)", "minutos (med.)"].join("\t"));
  for (const f of resumen.fichas) {
    console.log([
      f.ficha,
      f.hechas,
      `${v(f.estrellas.promedio)} (${f.estrellas.votos})`,
      `${f.dificultad.facil}/${f.dificultad.media}/${f.dificultad.dificil}`,
      `${v(f.edad.min_mediana)}–${v(f.edad.max_mediana)}`,
      v(f.cantidad.mediana),
      v(f.duracion_min.mediana)
    ].join("\t"));
  }
  console.log(`\nProblemas ${todos ? "" : "nuevos "}(${problemas.problemas.length}):`);
  for (const p of problemas.problemas) {
    console.log(`#${p.id} ${p.creado} [${p.categoria}${todos ? ", " + p.estado : ""}] ${site.url}/activities/${p.ficha}/\n    ${p.texto}`);
  }
})().catch(e => { console.error(e.message); process.exit(1); });
