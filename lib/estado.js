// Estado de publicación de una ficha (front matter `estado`).
//
//   publicada (o sin el campo): se ve en todo el sitio.
//   oculta: la ficha se construye, pero no aparece en listados,
//     buscador, insignias, contadores, destacadas, feeds, sitemap,
//     relacionadas ni Mi Mochila; lleva noindex y vive en
//     /revision/<slug>-<clave>/, una dirección que no se puede
//     adivinar. Sirve para fichas que esperan el permiso del
//     titular o la revisión final antes de publicarse.
//
// Ojo: «oculta» no es «privada». El repo es público y el texto
// se puede leer ahí; sólo se evita que el sitio la muestre o
// que los buscadores la indexen.

const crypto = require("crypto");

const esOculta = data =>
  String((data && data.estado) || "").trim().toLowerCase() === "oculta";

// Clave estable de 10 caracteres derivada del nombre del archivo.
// Si alguna vez hiciera falta cambiarla (por ejemplo, un enlace que
// circuló de más), se pisa con `clave_revision` en el front matter.
const claveRevision = (slug, data) =>
  String((data && data.clave_revision) ||
    crypto.createHash("sha256").update("fogata-revision:" + slug).digest("hex").slice(0, 10));

const urlRevision = (slug, data) => `/revision/${slug}-${claveRevision(slug, data)}/`;

module.exports = { esOculta, claveRevision, urlRevision };
