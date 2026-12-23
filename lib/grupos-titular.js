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

function agruparFichas(fichas, badges) {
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
    return { total: fichas.length, coleccionUnica: nodos[0].titulo, coleccionUrl: nodos[0].url, nodos: nodos[0].hijos };
  }
  return {
    total: fichas.length,
    coleccionUnica: nodos.length === 1 ? nodos[0].titulo : "",
    coleccionUrl: nodos.length === 1 ? nodos[0].url : "",
    nodos
  };
}

module.exports = { agruparFichas, partesCodigo };
