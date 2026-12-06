// Cola de la publicación semanal de fichas ocultas.
//
// La usan /pendientes/ (sección «Próximas a publicarse») y la
// tarea de los lunes (scripts/cola-publicacion.js), así las dos
// eligen exactamente las mismas fichas en el mismo orden.
//
// Una ficha oculta está lista para publicarse si:
//   - tiene `image` y el archivo existe;
//   - no espera permiso: sin `license.pending` ni `titular_pendiente`;
//   - no tiene `motivo_estado`: cualquier motivo (en edición, en
//     revisión, construcción sin probar, falta algo, una nota libre)
//     la deja afuera. Para que entre a la cola hay que borrarlo;
//   - no está frenada a mano con `frenar: true` (o un texto con el
//     motivo, por ejemplo `frenar: "revisar el texto original"`).
//
// Orden: tanda de 10 por lunes, alternando colecciones (primer
// valor de `activity_badges`; empieza la que tiene más listas) sin
// repetir colección dentro de una tanda mientras haya otras. Dentro
// de cada colección, por `activity_code`.

const fs = require("fs");
const path = require("path");
const { esOculta } = require("./estado");

const POR_TANDA = 10;

const primero = v => (Array.isArray(v) ? v[0] : v) || "";

// ficha = { slug, data } (data = front matter). Devuelve el motivo
// por el que no sale, o "" si está lista.
function motivoBloqueo(ficha, raiz) {
  const d = ficha.data || {};
  if (!esOculta(d)) return "publicada";
  if (d.license && d.license.pending) return "permiso";
  if (d.titular_pendiente && [].concat(d.titular_pendiente).length) return "permiso";
  const mot = String(d.motivo_estado || "").trim();
  if (/^Pendiente de permiso|^Falta identificar/i.test(mot)) return "permiso";
  if (mot) return "edición";
  const img = String(d.image || "").replace(/^\//, "");
  if (!img || !fs.existsSync(path.join(raiz, img))) return "imagen";
  if (d.frenar) return "frenada";
  return "";
}

// Próximo lunes a las 9:37 de Argentina (12:37 UTC) a partir de `desde`.
function proximoLunes(desde) {
  const d = new Date(desde);
  const hora = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), 12, 37));
  let dias = (1 - hora.getUTCDay() + 7) % 7;
  if (dias === 0 && d > hora) dias = 7;
  hora.setUTCDate(hora.getUTCDate() + dias);
  return hora;
}

// Arma la cola. Devuelve { tandas: [{ fecha, fichas: [{ slug, data, coleccion }] }],
// frenadas: [...], bloqueadas: { permiso, edición, imagen } }.
function armarCola(fichas, { raiz = process.cwd(), desde = new Date(), porTanda = POR_TANDA } = {}) {
  const porCol = new Map();
  const frenadas = [];
  const bloqueadas = { permiso: 0, "edición": 0, imagen: 0 };
  for (const f of fichas) {
    const m = motivoBloqueo(f, raiz);
    if (m === "publicada") continue;
    const item = Object.assign({}, f, { coleccion: primero(f.data.activity_badges) || "(sin colección)" });
    if (m === "frenada") { frenadas.push(item); continue; }
    if (m) { bloqueadas[m]++; continue; }
    if (!porCol.has(item.coleccion)) porCol.set(item.coleccion, []);
    porCol.get(item.coleccion).push(item);
  }
  const clave = f => String(primero(f.data.activity_code) || f.slug);
  for (const l of porCol.values()) l.sort((a, b) => clave(a).localeCompare(clave(b), "es", { numeric: true }));

  const tandas = [];
  let fecha = proximoLunes(desde);
  while ([...porCol.values()].some(l => l.length)) {
    const lote = [];
    while (lote.length < porTanda && [...porCol.values()].some(l => l.length)) {
      // En cada vuelta, primero la colección con más fichas esperando.
      const cols = [...porCol.entries()].filter(([, l]) => l.length)
        .sort((a, b) => b[1].length - a[1].length || a[0].localeCompare(b[0]));
      for (const [, l] of cols) {
        if (lote.length >= porTanda) break;
        lote.push(l.shift());
      }
    }
    tandas.push({ fecha: new Date(fecha), fichas: lote });
    fecha.setUTCDate(fecha.getUTCDate() + 7);
  }
  frenadas.sort((a, b) => a.slug.localeCompare(b.slug));
  return { tandas, frenadas, bloqueadas, total: tandas.reduce((n, t) => n + t.fichas.length, 0) };
}

module.exports = { armarCola, motivoBloqueo, proximoLunes, POR_TANDA };
