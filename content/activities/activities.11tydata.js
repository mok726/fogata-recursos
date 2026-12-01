const fs = require("fs");
const path = require("path");
const { esOculta, urlRevision } = require("../../lib/estado.js");

// Si una actividad no declara `image` en el front matter, usa
// imagenes/actividades/<slug>.(jpg|png|webp) cuando el archivo existe.
// Así las imágenes generadas aparecen sin tener que editar cada .md.
const EXTS = ["jpg", "png", "webp"];

module.exports = {
  eleventyComputed: {
    // Fichas ocultas (lib/estado.js): dirección de revisión no
    // adivinable, noindex y fuera del índice de búsqueda.
    oculta: (data) => esOculta(data),
    permalink: (data) =>
      esOculta(data) && data.page && data.page.fileSlug
        ? urlRevision(data.page.fileSlug, data)
        : data.permalink,
    noindex: (data) => esOculta(data) || data.noindex,
    nosearch: (data) => esOculta(data) || data.nosearch,
    image: (data) => {
      if (data.image) return data.image;
      const slug = data.page && data.page.fileSlug;
      if (!slug) return data.image;
      for (const ext of EXTS) {
        const rel = `/imagenes/actividades/${slug}.${ext}`;
        if (fs.existsSync(path.join(__dirname, "..", "..", rel))) return rel;
      }
      return data.image;
    },
  },
};
