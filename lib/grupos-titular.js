// Agrupa las fichas de la página de revisión de un titular
// (/revision/titular/<id>-<clave>/) por programa o campaña, que en el
// sitio son las colecciones (badges.js): para la FAO, Agua, Océano,
// Gobernanza, etc.; para la AMGS, Día Mundial del Pensamiento, Surf
// Smart, etc. Dentro de una colección, si tiene secciones, se agrupa
// también por sección (la letra de `activity_code`: agua-B36 → B).
//
// Las colecciones van en orden alfabético (fácil de ubicar en el índice).
// Todo sale de los datos de las fichas y de badges.js: una colección
// nueva aparece sola, sin tocar esta lógica ni _data/titulares.js.
//
// La colección de una ficha es la primera de `activity_badges` (la de
// origen), igual que en lib/cola-publicacion.js.
//
// Devuelve:
//   { total, coleccionUnica, coleccionUrl, nodos }
//   nodos: [{ id, titulo, url, total, fichas }]            sin subgrupos
//          [{ id, titulo, url, total, hijos: [{ id, titulo, total, fichas }] }]
//   coleccionUnica: nombre de la colección cuando son todas de una
//     sola; en ese caso `nodos` son directamente sus secciones.

const primero = v => [].concat(v || []).map(String)[0] || "";

const NOMBRES_EN = require("../content/_data/nombresColeccionEn.js");
const titulo = s => {
  if (!s) return "";
  const t = typeof s === "string" ? s : (s.title || s.name || "");
  return String(t).trim();
};

// «agua-B36» → { prefijo: "agua", seccion: "B", numero: 36 }
const partesCodigo = codigo => {
  const m = /^(.+)-([A-Za-z]+)(\d+)/.exec(String(codigo || ""));
  return m ? { prefijo: m[1], seccion: m[2].toUpperCase(), numero: parseInt(m[3], 10) } : null;
};

const comparar = (a, b) => {
  const pa = partesCodigo(a.data.activity_code);
  const pb = partesCodigo(b.data.activity_code);
  if (pa && pb && pa.prefijo === pb.prefijo) {
    if (pa.seccion !== pb.seccion) return pa.seccion.localeCompare(pb.seccion, "es");
    if (pa.numero !== pb.numero) return pa.numero - pb.numero;
  }
  return String(a.data.title || "").localeCompare(String(b.data.title || ""), "es");
};


// ---------------------------------------------------------------------
// Nombre original de la actividad, para que quien autoriza identifique
// de qué obra se trata. Sale, por orden, de:
//   1. `titulo_original` (front matter; texto o lista) si está.
//   2. El encabezado del «Texto original completo» cuando es seguro:
//      «B.08 A DESEMPOLVAR LOS LIBROS VIEJOS» (ediciones FAO: código +
//      nombre) o el campo «Título:» (Scouts por los ODS).
// Además se devuelve la cita completa (`source`), que en la mayoría de
// las fuentes ya nombra la actividad entre «».
// ---------------------------------------------------------------------
const limpiar = t => String(t || "").replace(/\s+/g, " ").replace(/[\s.:;,]+$/, "").trim();

function tituloDelTextoOriginal(raw) {
  const i = String(raw || "").search(/^##\s+Texto original/m);
  if (i < 0) return "";
  const lineas = String(raw).slice(i).split("\n").slice(1).map(l => l.trim()).filter(Boolean).slice(0, 14);
  for (const l of lineas) {
    // «**Título:** Nombre» / «**Title:** Name» (Scouts por los ODS, FAO en inglés).
    let m = /^\*\*(?:T[ií]tulo|Title):\*\*\s*(.+)$/i.exec(l);
    if (m) return limpiar(m[1].replace(/\*+/g, ""));
    // Ediciones de la FAO: «B.08 NOMBRE EN MAYÚSCULAS. texto…» o sólo el
    // código del requisito («D.15 Investiguen…»): se devuelve código + nombre,
    // o sólo el código si el texto no trae un nombre aparte.
    m = /^\**([A-Z]{1,2}\.\d{1,2})\**[\s.:-]*(.*)$/.exec(l);
    if (m) {
      const nombre = /^([A-ZÁÉÍÓÚÑÜ0-9¿?¡!,'’“”"():\- ]{4,100})(?:\.|\*\*|$)/.exec(m[2].replace(/\*\*/g, ""));
      return limpiar(nombre && /[A-ZÁÉÍÓÚÑ]{3}/.test(nombre[1]) ? `${m[1]} ${nombre[1]}` : m[1]);
    }
  }
  return "";
}

function infoOriginal(item) {
  const d = item.data || {};
  const explicito = [].concat(d.titulo_original || []).map(limpiar).filter(Boolean);
  const titulo = explicito.length ? explicito.join(" / ") : tituloDelTextoOriginal(item.rawInput);
  return { titulo, fuentes: [].concat(d.source || []).map(String).filter(Boolean) };
}

// Ficha liviana para la plantilla: url, datos y nombre original.
const ficha = f => ({ url: f.url, data: f.data, original: infoOriginal(f) });

function agruparFichas(fichasEleventy, badges) {
  const fichas = fichasEleventy.map(ficha);
  const porId = new Map(badges.map(b => [String(b.id), b]));

  const porColeccion = new Map();
  for (const f of fichas) {
    const id = primero(f.data.activity_badges) || "(sin colección)";
    if (!porColeccion.has(id)) porColeccion.set(id, []);
    porColeccion.get(id).push(f);
  }

  const nodoColeccion = (id, lista) => {
    const badge = porId.get(id);
    const secciones = (badge && badge.sections) || {};
    const porSeccion = new Map();
    for (const f of lista) {
      const p = partesCodigo(f.data.activity_code);
      const letra = p && p.prefijo === id && secciones[p.seccion] ? p.seccion : "";
      if (!porSeccion.has(letra)) porSeccion.set(letra, []);
      porSeccion.get(letra).push(f);
    }
    const idAncla = id.replace(/[^A-Za-z0-9_-]+/g, "-").replace(/^-+|-+$/g, "") || "otras";
    const nodo = {
      id: idAncla,
      titulo: badge ? badge.name : id,
      tituloEn: NOMBRES_EN[id] || "",
      // Página pública de la colección (visible aunque sus fichas sigan
      // ocultas), para que quien autoriza vea dónde van a ir.
      url: badge ? `/colecciones/${id}/` : "",
      total: lista.length
    };
    // Subgrupos sólo si hay más de una sección con fichas.
    if (porSeccion.size > 1 || (porSeccion.size === 1 && !porSeccion.has(""))) {
      if (porSeccion.size > 1) {
        nodo.hijos = [...porSeccion.entries()]
          .sort(([a], [b]) => (a === "" ? 1 : b === "" ? -1 : a.localeCompare(b, "es")))
          .map(([letra, fs]) => ({
            id: `${idAncla}-${letra || "otras"}`,
            titulo: letra ? `${letra}. ${titulo(secciones[letra])}` : "Sin sección",
            total: fs.length,
            fichas: fs.sort(comparar)
          }));
        return nodo;
      }
    }
    nodo.fichas = lista.slice().sort(comparar);
    return nodo;
  };

  const nodos = [...porColeccion.entries()]
    .map(([id, lista]) => [id, lista, (porId.get(id) || {}).name || id])
    .sort((x, y) => x[2].localeCompare(y[2], "es"))
    .map(([id, lista]) => nodoColeccion(id, lista));

  // Una sola colección con secciones: las secciones pasan a ser el
  // primer nivel, para no repetir un único encabezado.
  if (nodos.length === 1 && nodos[0].hijos) {
    return { total: fichas.length, coleccionUnica: nodos[0].titulo, coleccionUnicaEn: nodos[0].tituloEn, coleccionUrl: nodos[0].url, nodos: nodos[0].hijos };
  }
  return {
    total: fichas.length,
    coleccionUnica: nodos.length === 1 ? nodos[0].titulo : "",
    coleccionUnicaEn: nodos.length === 1 ? nodos[0].tituloEn : "",
    coleccionUrl: nodos.length === 1 ? nodos[0].url : "",
    nodos
  };
}

module.exports = { agruparFichas, partesCodigo, infoOriginal, tituloDelTextoOriginal };
