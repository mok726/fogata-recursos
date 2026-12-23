const site =
  require("./content/_data/site.js");


const badges =
  require("./content/_data/badges.js")();



const ageGroups =
  require("./content/_data/ageGroups.js")();





const knownBadgeIds =
  badges.map(b =>
    String(b.id).toLowerCase()
  );




const cheerio = require("cheerio");
const { textoRico, textoPlano } = require("./lib/texto-rico.js");

const fs = require("fs");

const path = require("path");

// Fichas ocultas (front matter `estado: oculta`): ver lib/estado.js.
const { esOculta, urlTitular } = require("./lib/estado.js");
const { agruparFichas } = require("./lib/grupos-titular.js");
const nombresEn = require("./content/_data/nombresColeccionEn.js");
const paginasProgramas = require("./content/_data/paginasProgramas.js");
const fichasPublicadas = api =>
  api.getFilteredByGlob("content/activities/*.md")
    .filter(item => !esOculta(item.data));


module.exports = function(eleventyConfig) {

  // Configure Nunjucks options globally
  eleventyConfig.setNunjucksEnvironmentOptions({
    trimBlocks: true,
    lstripBlocks: true
  });



  eleventyConfig.addPassthroughCopy(
    "content/css"
  );

  eleventyConfig.addPassthroughCopy(
    "imagenes"
  );

  // Material imprimible de las fichas (campo files:), en recursos/<slug>/
  eleventyConfig.addPassthroughCopy(
    "recursos"
  );

  // Miniaturas generadas por scripts/make-thumbs.js
  eleventyConfig.addPassthroughCopy({
    ".cache/thumbs": "imagenes/_thumbs"
  });

  // Material de apoyo por slug (selectattr con dos argumentos no filtra en Nunjucks)
  eleventyConfig.addFilter("materialPorSlug", (lista, slug) =>
    (lista || []).find((m) => m.fileSlug === slug)
  );

  eleventyConfig.addCollection(
    "activities",
    function(collectionApi) {

      return fichasPublicadas(collectionApi);

    }
  );

// Todas las fichas, ocultas incluidas: versión imprimible y
// «ficha actual» en la plantilla.
eleventyConfig.addCollection("activitiesConOcultas", api =>
  api.getFilteredByGlob("content/activities/*.md")
);

// Fichas ocultas por título (lista en /pendientes/ y contador
// de «en espera de permiso»).
eleventyConfig.addCollection("activitiesOcultas", api =>
  api.getFilteredByGlob("content/activities/*.md")
    .filter(item => esOculta(item.data))
    .sort((a, b) => (a.data.title || "").localeCompare(b.data.title || "", "es"))
);

// Cola de la publicación semanal (lib/cola-publicacion.js, la misma
// lógica que usa scripts/cola-publicacion.js los lunes).
eleventyConfig.addCollection("colaPublicacion", api => {
  const { armarCola } = require("./lib/cola-publicacion");
  const fichas = api.getFilteredByGlob("content/activities/*.md")
    .map(item => ({ slug: item.fileSlug, data: item.data, url: item.url, inputPath: item.inputPath }));
  return [armarCola(fichas, { raiz: __dirname })];
});

// Ocultas que esperan el permiso del titular (tienen license.pending)
// y ocultas que todavía estoy editando (el resto). Para /colaborar/.
const esperaPermiso = item =>
  !!(item.data.license && item.data.license.pending);
eleventyConfig.addCollection("activitiesEsperaPermiso", api =>
  api.getFilteredByGlob("content/activities/*.md")
    .filter(item => esOculta(item.data) && esperaPermiso(item))
);
eleventyConfig.addCollection("activitiesEnEdicion", api =>
  api.getFilteredByGlob("content/activities/*.md")
    .filter(item => esOculta(item.data) && !esperaPermiso(item))
);

// Una página de revisión por titular (front matter
// `titular_pendiente` en las fichas ocultas; lista en
// content/_data/titulares.js). Sólo los titulares con fichas.
// También lista las fichas publicadas con `permiso_opcional`: usan
// material auxiliar del titular (un cuento, una película) que sólo se
// enlaza, o son adaptaciones de otro autor basadas en su obra. Su
// permiso no es necesario para publicarlas, pero permitiría
// reproducir el material directamente.
eleventyConfig.addCollection("titularesPendientes", api => {
  const titulares = require("./content/_data/titulares.js");
  const ids = new Set(titulares.map(t => t.id));
  const ocultas = api.getFilteredByGlob("content/activities/*.md")
    .filter(item => esOculta(item.data))
    .sort((a, b) => (a.data.title || "").localeCompare(b.data.title || "", "es"));
  const opcionales = api.getFilteredByGlob("content/activities/*.md")
    .filter(item => !esOculta(item.data) && item.data.permiso_opcional)
    .sort((a, b) => (a.data.title || "").localeCompare(b.data.title || "", "es"));
  const idsDe = item => [].concat(item.data.titular_pendiente || []).map(String);
  const idsOpc = item => [].concat(item.data.permiso_opcional || []).map(String);
  for (const item of [...ocultas, ...opcionales]) {
    for (const id of [...idsDe(item), ...idsOpc(item)]) {
      if (!ids.has(id)) {
        console.warn(`[titulares] ${item.inputPath}: titular «${id}» (titular_pendiente o permiso_opcional) no está en _data/titulares.js`);
      }
    }
  }
  return titulares
    .map(t => ({
      ...t,
      url: urlTitular(t),
      fichas: ocultas.filter(item => idsDe(item).includes(t.id)),
      opcionales: opcionales.filter(item => idsOpc(item).includes(t.id)),
      // Mismas fichas agrupadas por programa o campaña (colección y
      // sección), ver lib/grupos-titular.js.
      grupos: agruparFichas(ocultas.filter(item => idsDe(item).includes(t.id)), badges),
      gruposOpc: agruparFichas(opcionales.filter(item => idsOpc(item).includes(t.id)), badges),
      // Logos de insignias del titular (no el de la organización).
      insignias: (t.insignias || [])
        .map(id => badges.find(b => b.id === id))
        .filter(Boolean)
        .map(b => ({ id: b.id, name: b.name, nameEn: nombresEn[b.id] || "", url: (paginasProgramas[b.id] || {}).url || (b.oficial && b.oficial.url) || "", logoReal: (paginasProgramas[b.id] || {}).logo || "", logo: b.logo || `/imagenes/insignias/${b.id}.png` }))
    }))
    .filter(t => t.fichas.length || t.opcionales.length || t.insignias.length);
});

// Cita de una fuente con los títulos entre «» resaltados (páginas de revisión).
eleventyConfig.addFilter("resaltarTitulos", texto =>
  String(texto == null ? "" : texto)
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
    .replace(/«[^»]+»/g, m => `<strong>${m}</strong>`));

eleventyConfig.addPassthroughCopy("js");


eleventyConfig.addCollection(
  "activitiesSorted",
  function(collectionApi) {

    return fichasPublicadas(collectionApi)
      .sort((a, b) => {

        const titleA =
          (a.data.title || "")
            .toLowerCase();

        const titleB =
          (b.data.title || "")
            .toLowerCase();

        return titleA.localeCompare(
          titleB,
          "es"
        );

      });

  }
);




// Fecha de incorporación de cada actividad: el primer commit
// que agregó el archivo (con su nombre actual). Se calcula con
// una sola llamada a git. Sin historial (clon superficial o sin
// git) queda vacío y las actividades caen al final por título.

const activityAddedDates = (() => {

  const dates = {};

  try {
    const log = require("child_process").execSync(
      'git log --diff-filter=AR --name-only --format="@%cI" -- content/activities/',
      { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 }
    );

    let current = "";

    // git log va del más nuevo al más viejo: la última
    // fecha vista para un archivo es la de su primer alta.
    for (const line of log.split("\n")) {
      if (line.startsWith("@")) current = line.slice(1);
      else if (line.trim()) dates[line.trim()] = current;
    }
  } catch (e) {
    console.warn("[fogata] Sin historial git: actividades recientes por título.");
  }

  return dates;

})();


// Fecha del último commit que tocó cada actividad (lastmod
// del sitemap). git log va del más nuevo al más viejo: la
// primera fecha vista para un archivo es la última modificación.

const activityModifiedDates = (() => {

  const dates = {};

  try {
    const log = require("child_process").execSync(
      'git log --name-only --format="@%cI" -- content/activities/',
      { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 }
    );

    let current = "";

    for (const line of log.split("\n")) {
      if (line.startsWith("@")) current = line.slice(1);
      else if (line.trim() && !dates[line.trim()]) dates[line.trim()] = current;
    }
  } catch (e) {
    console.warn("[fogata] Sin historial git: sitemap sin lastmod.");
  }

  return dates;

})();


// Más recientes primero. Usada por la landing
// ("Actividades destacadas").

eleventyConfig.addCollection(
  "activitiesRecent",
  function(collectionApi) {

    const added = item =>
      activityAddedDates[
        item.inputPath.replace(/^\.\//, "")
      ] || "";

    return fichasPublicadas(collectionApi)
      .sort((a, b) =>
        added(b).localeCompare(added(a)) ||
        (a.data.title || "").localeCompare(
          b.data.title || "",
          "es"
        )
      );

  }
);




// «Actividad del día» (lib/actividad-del-dia.js): sólo fichas
// cuya imagen existe, en orden de rotación fijo.

const actividadDelDia = require("./lib/actividad-del-dia");

eleventyConfig.addCollection(
  "activitiesDaily",
  function(collectionApi) {

    const conImagen = fichasPublicadas(collectionApi)
      .filter(item =>
        item.data.image &&
        fs.existsSync(path.join(__dirname, item.data.image))
      )
      .map(item => ({ key: item.fileSlug, item }));

    return actividadDelDia.rotacion(conImagen).map(x => x.item);

  }
);

// [{ fecha, item }] desde `desde` días respecto de hoy (hora
// argentina, fecha del build) durante `dias` días.
eleventyConfig.addFilter("actividadesDelDia", function(lista, dias = 1, desde = 0) {
  const hoy = actividadDelDia.fechaLocal();
  const out = [];
  for (let i = desde; i < desde + dias; i++) {
    const fecha = actividadDelDia.sumarDias(hoy, i);
    out.push({ fecha, item: actividadDelDia.delDia(lista || [], fecha) });
  }
  return out;
});

// "2026-11-13" → "vie 13/11" (encabezado de la «Actividad del día»).
eleventyConfig.addFilter("fechaCorta", function(fecha) {
  const [a, m, d] = String(fecha).split("-").map(Number);
  const dia = ["dom", "lun", "mar", "mié", "jue", "vie", "sáb"][new Date(Date.UTC(a, m - 1, d)).getUTCDay()];
  return `${dia} ${d}/${m}`;
});

// Landing, «Actividades destacadas»: las 3 últimas agregadas y
// las actividades del día de los 3 días anteriores.
// Devuelve [{ item, fecha }] (fecha vacía = recién agregada).
// El build puede quedar de un día anterior (el build diario corre
// a las 06:17 y a veces se atrasa): por eso se renderizan los días
// de -3 a +1 respecto del build y el script de la landing muestra
// los 3 anteriores a la fecha del navegador. Sin JS quedan los del
// build (-1 a -3). Las recientes no repiten ninguna «del día» de
// esa ventana (ni la de hoy o mañana, que tienen su bloque).
eleventyConfig.addFilter("destacadas", function(recientes, diarias) {
  const hoy = actividadDelDia.fechaLocal();
  const dia = n => {
    const fecha = actividadDelDia.sumarDias(hoy, n);
    return { fecha, item: actividadDelDia.delDia(diarias || [], fecha) };
  };
  const usadas = new Set();
  for (let n = -3; n <= 2; n++) {
    const d = dia(n);
    if (d.item) usadas.add(d.item.url);
  }
  const nuevas = [];
  for (const it of recientes || []) {
    if (nuevas.length >= 3) break;
    if (!usadas.has(it.url)) { nuevas.push({ item: it, fecha: "" }); usadas.add(it.url); }
  }
  // Más reciente primero. Si dos días cayeron en la misma ficha,
  // queda la del día más reciente.
  const vistas = new Set();
  const pasadas = [1, 0, -1, -2, -3].map(dia)
    .filter(d => d.item && !vistas.has(d.item.url) && vistas.add(d.item.url))
    .map(d => Object.assign(d, { visible: d.fecha < hoy }));
  return nuevas.concat(pasadas);
});

// Fecha de alta (primer commit) de una ficha, para los feeds.
eleventyConfig.addFilter("fechaAlta", function(inputPath) {
  return activityAddedDates[(inputPath || "").replace(/^\.\//, "")] || "";
});




// activity_code puede ser un texto o una lista de códigos
// (una actividad que es propia de dos insignias). El primero
// es el principal.
const activityCodes = (code) =>
  (Array.isArray(code) ? code : [code])
    .filter(Boolean)
    .map(c => String(c));
const primaryCode = (code) => activityCodes(code)[0] || "";

// Orden por activity_code.
// Usada únicamente por badge-page.njk para que las
// actividades aparezcan siguiendo el orden oficial
// del programa de insignias.

eleventyConfig.addCollection(
  "activitiesByCode",
  function(collectionApi) {

    return fichasPublicadas(collectionApi)
      .sort((a, b) => {

        const codeA = primaryCode(a.data.activity_code);
        const codeB = primaryCode(b.data.activity_code);

        return codeA.localeCompare(
          codeB,
          "es",
          { numeric: true }
        );

      });

  }
);





























  // Páginas que van al sitemap: se excluyen versiones
  // imprimibles, páginas de prueba y de mantenimiento.
  const sitemapExcluded = [
    /\/print\/$/,
    /^\/lab\//,
    /^\/css\//,
    /^\/feedback\//,
    /^\/404\.html$/,
    /^\/pendientes\//,
    /^\/revision\//
  ];

  // Página interna de cosas a arreglar (/pendientes/).
  eleventyConfig.addCollection("pendientes", require("./lib/pendientes.js"));

  eleventyConfig.addCollection(
    "sitemapPages",
    function(collectionApi) {

      // Las plantillas paginadas aparecen una sola vez en
      // getAll(); sus páginas están en pagination.hrefs.
      const urls = collectionApi
        .getAll()
        .flatMap(item =>
          item.data.pagination?.hrefs || [item.url]
        );

      // Fecha del último cambio de cada ficha (lastmod).
      const lastmod = {};
      for (const item of collectionApi.getFilteredByGlob(
        "content/activities/*.md"
      )) {
        const d = activityModifiedDates[
          item.inputPath.replace(/^\.\//, "")
        ];
        if (d) lastmod[item.url] = d;
      }

      return [...new Set(urls)]
        .filter(url =>
          url &&
          !sitemapExcluded.some(re => re.test(url))
        )
        .map(url => ({ url, lastmod: lastmod[url] || "" }));

    }
  );

  // Enlaces escritos a mano con la dirección vieja del sitio
  // (front matter `link:`, textos de fichas, badges.js): se reescriben
  // a la dirección actual. Mientras el sitio siga en la dirección
  // vieja, no cambia nada.
  const urlActual = (site.url + site.pathPrefix).replace(/\/$/, "");
  if (site.urlAnterior && site.urlAnterior !== urlActual) {
    const vieja = new RegExp(site.urlAnterior.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "g");
    eleventyConfig.addTransform("urlAnterior", function(content) {
      const out = this.page.outputPath || "";
      if (!/\.(html|xml|json|txt)$/.test(out)) return content;
      return content
        .replace(vieja, urlActual)
        // Rutas sueltas con el prefijo viejo (galerías internas).
        .replace(/(=["'])\/fogata-recursos\//g, `$1${site.pathPrefix}/`);
    });
  }

  // Notas y copias viejas de plantillas dentro de css/:
  // no se publican como páginas.
  eleventyConfig.ignores.add("content/css/**/*.md");
  eleventyConfig.ignores.add("content/css/**/*.njk");


  // Datos estructurados (schema.org) en JSON-LD.
  // Portada: WebSite con búsqueda. Fichas: LearningResource.
  eleventyConfig.addFilter("jsonLd", function(page, d) {

    const base = site.url + site.pathPrefix;
    const abs = p => p ? base + p : undefined;
    const list = v => (Array.isArray(v) ? v : [v])
      .filter(x => typeof x === "string" && x.trim());

    let data = null;

    if (page.url === "/") {
      data = {
        "@context": "https://schema.org",
        "@type": "WebSite",
        name: site.name,
        description: site.description,
        url: base + "/",
        inLanguage: site.language,
        potentialAction: {
          "@type": "SearchAction",
          target: base + "/activities/?search={search_term_string}",
          "query-input": "required name=search_term_string"
        }
      };
    } else if (
      /^\.?\/?content\/activities\/[^/]+\.md$/.test(page.inputPath)
    ) {
      const ages = String(d.age || "").match(/(\d+)\D+(\d+)/);
      data = {
        "@context": "https://schema.org",
        "@type": "LearningResource",
        name: d.title,
        description: d.description || undefined,
        url: base + page.url,
        image: abs(d.image),
        inLanguage: site.language,
        isAccessibleForFree: true,
        learningResourceType: "Actividad scout",
        typicalAgeRange: ages ? ages[1] + "-" + ages[2] : undefined,
        keywords: list(d.tags).join(", ") || undefined,
        creator: list(d.author),
        license: d.license && d.license.url || undefined,
        isPartOf: { "@type": "WebSite", name: site.name, url: base + "/" }
      };
      if (!data.creator.length) delete data.creator;
    }

    return data
      ? JSON.stringify(data).replace(/</g, "\\u003c")
      : "";

  });




  eleventyConfig.addFilter(
    "normalizeAge",
    function(age, ageGroups) {

      if (!age) {
        return null;
      }

      const normalized =
        age.toString()
          .trim()
          .toLowerCase();

      for (const group of ageGroups) {

        if (
          group.aliases.includes(normalized)
        ) {
          return group;
        }

      }

      return {
        id: normalized,
        name: age,
        color: "#888",
        icon: null
      };

    }
  );


// Redondea hacia abajo para textos tipo «más de N».
// Menos de 100 → decenas; menos de 1000 → cincuentenas; más → centenas.
//   {{ collections.activities | length | masDe }}  →  1300
eleventyConfig.addFilter(
  "masDe",
  function(n) {

    n = Number(n) || 0;
    const paso = n < 100 ? 10 : (n < 1000 ? 50 : 100);
    const r = Math.floor(n / paso) * paso;
    return r.toLocaleString("es-AR");

  }
);


// Una actividad es borrador si su versión es "DRAFT".
eleventyConfig.addFilter(
  "isDraft",
  function(version) {

    return String(version || "").toUpperCase() === "DRAFT";

  }
);


// Devuelve la miniatura WebP de una imagen si existe
// (ver scripts/make-thumbs.js); si no, la imagen original.
//   {{ item.image | thumb("card") | url }}
const thumbPresets = require("./content/_data/thumbPresets.js");
const thumbCache = new Map();

eleventyConfig.addFilter(
  "thumb",
  function(src, presetName) {

    const preset = thumbPresets[presetName];

    if (!src || !preset) {
      return src;
    }

    const key = presetName + "|" + src;

    if (thumbCache.has(key)) {
      return thumbCache.get(key);
    }

    let result = src;

    const prefix = "/" + preset.dir + "/";

    if (src.startsWith(prefix)) {

      const file =
        src.slice(prefix.length)
          .replace(
            /\.(png|jpe?g|webp)$/i,
            preset.format === "jpeg" ? ".jpg" : ".webp"
          );

      if (
        !file.includes("/") &&
        fs.existsSync(path.join(__dirname, ".cache", "thumbs", presetName, file))
      ) {
        result = "/imagenes/_thumbs/" + presetName + "/" + file;
      }

    }

    thumbCache.set(key, result);

    return result;

  }
);


// Descripciones de _data con markdown/HTML (ver lib/texto-rico.js).
eleventyConfig.addFilter("textoRico", textoRico);
eleventyConfig.addFilter("textoPlano", textoPlano);

eleventyConfig.addFilter(
  "nl2br",
  function(text) {

    if (!text) {
      return "";
    }

    return text.replace(
      /\n/g,
      "<br>\n"
    );

  }
);




eleventyConfig.addFilter(
  "smartTitle",
  function(text) {

    if (!text) {
      return "";
    }

    return text
      .toLocaleLowerCase("es")
      .replace(
        /(^|[¿¡!?\s(])[a-záéíóúñü]/gu,
        match => match.toLocaleUpperCase("es")
      );

  }
);




// Mapeo de ramas a rangos etarios (ajústalo a tu realidad)
const ageRangeMap = {
  castores: "5-6 años",
  manada: "7-10 años",
  "unidad-scout": "11-14 años",
  scouts: "11-14 años",
  caminantes: "14-17 años",
  rovers: "18-22 años"
};

eleventyConfig.addFilter("ageRange", (ageGroups) => {
  if (!ageGroups || !Array.isArray(ageGroups)) return "Todas las edades";

  const ranges = ageGroups.map(g => ageRangeMap[g] || g);

  const parsed = [];
  for (const r of ranges) {
    const match = r.match(/(\d+)-(\d+)\s*años/);
    if (match) {
      parsed.push({ start: parseInt(match[1]), end: parseInt(match[2]) });
    } else {
      // Instead of returning immediately, we can skip non‑numeric entries
      // or return a simplified string. Choose one behaviour:
      // Option A: return a simple join (like before but without breaking)
      return ranges.join(", ");
    }
  }

  // ✅ NEW: handle empty parsed (no valid numeric ranges found)
  if (parsed.length === 0) {
    return ranges.join(", ");
  }

  parsed.sort((a, b) => a.start - b.start);

  const merged = [];
  let current = parsed[0];
  for (let i = 1; i < parsed.length; i++) {
    if (parsed[i].start <= current.end + 1) {
      current.end = Math.max(current.end, parsed[i].end);
    } else {
      merged.push(current);
      current = parsed[i];
    }
  }
  merged.push(current);

  return merged.map(r => `${r.start}-${r.end} años`).join(", ");
});



// Filtro para dividir el markdown HTML en secciones por <h2>
eleventyConfig.addFilter("splitBySections", (htmlContent) => {
  if (!htmlContent) return [];
  // Cargar el HTML sin envolverlo en <html><body>
  const $ = cheerio.load(htmlContent, null, false);
  const sections = [];
  const headings = $('h2'); // Buscar todos los h2

  if (headings.length === 0) {
 //   console.log("No se encontraron h2 en el HTML.");
    return [];
  }

  headings.each((idx, heading) => {
    const headingText = $(heading).text().trim();
    // Obtener todo el contenido que sigue a este h2 hasta el próximo h2
    let contentHtml = '';
    let nextElements = $(heading).nextUntil('h2');
    if (nextElements.length) {
      contentHtml = nextElements.map((i, el) => $.html(el)).get().join('');
    }
    sections.push({ heading: headingText, content: contentHtml });
  });

  return separarNotas(sections);
});

// Las «Nota de seguridad» y «Nota para el educador» que vienen como cita
// (> **Nota de seguridad:** …) dentro de un paso o del cierre se sacan de ahí
// y se juntan en sus propios bloques colapsables («Seguridad» y «Notas para el
// educador»), que van después del cierre. Si la ficha ya tiene una sección
// «## Seguridad» o «## Notas para el educador», las notas se suman a esa.
const NOTAS_BLOQUES = [
  { heading: "Seguridad", regex: /^nota de seguridad/i },
  { heading: "Notas para el educador", regex: /^nota para el educador/i },
];
const SECCIONES_SIN_EXTRAER = /^(seguridad|texto original|checklist)/i;
const ES_NOTAS_EDUCADOR = /^notas? para el educador$/i;

function separarNotas(sections) {
  const extraidas = { "Seguridad": [], "Notas para el educador": [] };
  let hubo = false;

  for (const section of sections) {
    if (SECCIONES_SIN_EXTRAER.test(section.heading)) continue;
    if (!section.content.includes("<blockquote")) continue;
    const $ = cheerio.load(section.content, null, false);
    let cambio = false;
    $("blockquote").each((i, bq) => {
      const primerP = $(bq).children().first();
      const strong = primerP.children("strong").first();
      if (!strong.length || primerP.contents().first()[0] !== strong[0]) return;
      const etiqueta = strong.text().trim().replace(/:$/, "").trim();
      const tipo = NOTAS_BLOQUES.find(t => t.regex.test(etiqueta));
      if (!tipo) return;
      // En «Notas para el educador» solo se sacan las de seguridad.
      if (ES_NOTAS_EDUCADOR.test(section.heading) && tipo.heading !== "Seguridad") return;
      // Si la etiqueta tiene un agregado («Nota para el educador (privacidad)»),
      // se conserva como subtítulo de la nota.
      const resto = etiqueta.replace(tipo.regex, "").replace(/^[\s(]+|[\s)]+$/g, "");
      strong.remove();
      const primerTexto = primerP.contents().first();
      if (primerTexto.length && primerTexto[0].type === "text") {
        const t = primerTexto[0].data.replace(/^[\s:]+/, "");
        primerTexto[0].data = t.charAt(0).toUpperCase() + t.slice(1);
      }
      if (resto) primerP.prepend(`<strong>${resto.charAt(0).toUpperCase() + resto.slice(1)}:</strong> `);
      extraidas[tipo.heading].push($(bq).html().trim());
      $(bq).remove();
      cambio = true;
    });
    if (cambio) {
      section.content = $.html().trim();
      hubo = true;
    }
  }
  if (!hubo) return sections;

  const resultado = [];
  const existentes = {};
  for (const section of sections) {
    const t = NOTAS_BLOQUES.find(b => b.heading.toLowerCase() === section.heading.toLowerCase()
      || (b.heading === "Notas para el educador" && /^notas? para el educador$/i.test(section.heading)));
    if (t) existentes[t.heading] = section;
  }
  const bloques = NOTAS_BLOQUES.map(b => {
    const notas = extraidas[b.heading];
    if (!notas.length) return null;
    const html = notas.map(n => `<div class="nota-extraida">${n}</div>`).join("");
    const previa = existentes[b.heading];
    if (previa) {
      previa.content = previa.content + html;
      return null;
    }
    return { heading: b.heading, content: html };
  }).filter(Boolean);

  // Los bloques nuevos van justo después del cierre (o del último paso).
  const pasos = /^(resumen|preparaci[oó]n|desarrollo|cierre)/i;
  let ultimoPaso = -1;
  sections.forEach((s, i) => { if (pasos.test(s.heading)) ultimoPaso = i; });
  sections.forEach((s, i) => {
    resultado.push(s);
    if (i === ultimoPaso) resultado.push(...bloques);
  });
  if (ultimoPaso === -1) resultado.push(...bloques);
  return resultado;
}



eleventyConfig.addFilter(
  "relatedActivities",
  function(current, activities) {

    if (!current || !current.data) {
      return [];
    }

	

    return activities
      .filter(a => a.url !== current.url)
      .map(a => {

        const d = a.data;
        let score = 0;

        // Insignias
        if (current.data.activity_badges && d.activity_badges) {

          const common =
            current.data.activity_badges.filter(
              x => d.activity_badges.includes(x)
            );

          score += common.length * 20;
        }

        // ODS
        if (current.data.sdgs && d.sdgs) {

          const common =
            current.data.sdgs.filter(
              x => d.sdgs.includes(x)
            );

          score += common.length * 10;
        }

        // Categorías
        if (current.data.category && d.category) {

          const common =
            current.data.category.filter(
              x => d.category.includes(x)
            );

          score += common.length * 5;
        }

        // Ramas
        if (current.data.age_group && d.age_group) {

          const common =
            current.data.age_group.filter(
              x => d.age_group.includes(x)
            );

          score += common.length * 3;
        }

        // Tipo principal
        if (
          current.data.main_type &&
          current.data.main_type === d.main_type
        ) {
          score += 2;
        }


        return {
          activity: a,
          score
        };

      })
      .sort((a,b) => b.score - a.score)
      .slice(0,4);




  }
);


eleventyConfig.addFilter(
  "currentActivity",
  function(pageUrl, activities) {

    return activities.find(
      a => a.url === pageUrl
    );

  }
);


eleventyConfig.addFilter(
  "badgeInfo",
  function(badgeId, badges) {

    if (!badgeId || !badges) {
      return null;
    }

    const normalized =
      badgeId
        .toString()
        .trim()
        .toLowerCase();

    return badges.find(b => {

      if (
        b.id &&
        b.id.toLowerCase() === normalized
      ) {
        return true;
      }

      if (b.aliases) {
        return b.aliases.some(
          a =>
            a.toLowerCase() === normalized
        );
      }

      return false;

    });

  }
);




// Logo y enlace de una insignia citada en activity_badges.
// Si el id no corresponde a ninguna insignia conocida (ni alias), la
// actividad cae en "general": se usa su logo y su página en vez de
// apuntar a una imagen/página inexistente.
function resolveBadge(badgeId, badges) {
  const list = badges || [];
  const n = String(badgeId || "").trim().toLowerCase();
  return (
    list.find(b => b.id && b.id.toLowerCase() === n) ||
    list.find(b => (b.aliases || []).some(a => a.toLowerCase() === n)) ||
    null
  );
}

eleventyConfig.addFilter("badgeLogo", function(badgeId, badges) {
  const info = resolveBadge(badgeId, badges);
  if (info) return info.logo || "/imagenes/insignias/" + info.id + ".png";
  const general = resolveBadge("general", badges);
  return (general && general.logo) || "/imagenes/insignias/general.png";
});

// Enlace de un valor de la ficha (método, competencia, valor) a
// su página de taxonomía. Mismo criterio que activitiesFor (nombre
// exacto), para que la página enlazada liste la actividad. Sin
// coincidencia devuelve "" y la plantilla muestra texto plano.
eleventyConfig.addFilter("taxonomyHref", function(name, list, base) {
  const item = (list || []).find(x => x.name === name);
  return item ? base + item.id + "/" : "";
});

eleventyConfig.addFilter("badgeHref", function(badgeId, badges) {
  const info = resolveBadge(badgeId, badges);
  return "/colecciones/" + (info ? info.id : "general") + "/";
});

eleventyConfig.addFilter(
  "badgeById",
  function(badgeId, badges) {

    if (!badgeId || !badges) {
      return null;
    }

    return badges.find(
      b =>
        b.id &&
        b.id.toLowerCase() ===
        badgeId.toString().toLowerCase()
    );

  }
);


eleventyConfig.addFilter(
  "activityIndex",
  function(currentUrl, activities) {

    return activities.findIndex(
      a => a.url === currentUrl
    );

  }
);


eleventyConfig.addFilter(
  "activitiesBySkill",
  function(activities, skillName) {

    return activities.filter(a => {

      const skills =
        a.data.skills || [];

      return skills.includes(skillName);

    });

  }
);


// Línea de tiempo del proyecto: hitos manuales (_data/lineaDeTiempo.yml)
// + insignias, tandas de fichas y marcas sacadas del historial git.
eleventyConfig.addGlobalData("lineaDeTiempoGrupos", () =>
  require("./lib/linea-de-tiempo.js").lineaDeTiempo(require("./content/_data/badges.js")())
);

eleventyConfig.addGlobalData("buildDate", () => {
  return new Date();
});





//
// =====================================================
// BADGE VIEW
// =====================================================
// Devuelve toda la información necesaria para renderizar
// una página de insignia en una sola pasada.
// No modifica las colecciones originales.
// =====================================================
//

eleventyConfig.addFilter(
  "badgeView",
  function (activities, badge) {

    const result = {

     badge,

      stats: {
        total: 0,
        official: 0,
        complementary: 0,
        inconsistent: 0,
        required: 0
      },

      sections: {},

      complementary: {
        count: 0,
        activities: []
      },

      inconsistent: {
        count: 0,
        activities: []
      }

    };



    //
    // Crear las secciones
    //

    if (badge.sections) {

      for (const [id, section] of Object.entries(badge.sections)) {

        result.sections[id] = {

          id,

          title:
            section.title,

          description:
            section.description || "",

          order: section.order || 0,

          count: 0,

          requiredCount: 0,

          activities: []

        };

      }

    }



    //
    // Procesar actividades
    //

    for (const activity of activities) {





const activityBadges =
  activity.data.activity_badges || [];

let belongsToBadge = false;

if (badge.id === "general") {

  //
  // GENERAL contiene actividades:
  //
  //  - sin insignias
  //  - con la insignia "general"
  //  - con insignias inexistentes
  //

  if (activityBadges.length === 0) {

    belongsToBadge = true;

  } else {

    // Las que dicen "general" explícitamente también van.
    belongsToBadge =
      activityBadges.some(id =>
        String(id).toLowerCase() === "general"
      ) ||
      !activityBadges.some(id =>
        String(id).toLowerCase() !== "general" &&
        knownBadgeIds.includes(
          String(id).toLowerCase()
        )
      );

  }

} else {

  belongsToBadge =
    activityBadges.some(id =>
      String(id).toLowerCase() ===
      String(badge.id).toLowerCase()
    );

}

if (!belongsToBadge) {
  continue;
}





      //
      // Clonar
      //

      const clone = {

        ...activity,

        data: {

          ...activity.data

        }

      };



const codes =
  activityCodes(clone.data.activity_code);

// Si la actividad tiene un código de ESTA insignia, se usa ese;
// si no, el principal.
const code =
  codes.find(c =>
    c.split("-")[0].toLowerCase() === badge.id.toLowerCase()
  ) || codes[0] || "";

clone.data.activity_code = code;

const parts =
  code.split("-");

let sectionId = null;

let complementary = false;

let inconsistent = false;

/*
 * Una actividad es complementaria cuando
 * su activity_code pertenece a OTRA insignia.
 */

if (
  parts.length < 2 ||
  parts[0].toLowerCase() !== badge.id.toLowerCase()
) {

  complementary = true;

}
else {

  /*
   * La actividad pertenece a ESTA insignia.
   * Ahora validar únicamente la sección.
   */

  const suffix =
    parts[1];

  sectionId =
    suffix.charAt(0);

  if (
    !badge.sections?.[sectionId]
  ) {

    inconsistent = true;

  }

}




      const required =
        (clone.data.required_for || []).includes(
          badge.id +
          "-" +
          sectionId
        );



      clone.view = {

        section:
          sectionId,

        complementary,

        inconsistent,

        required

      };



      result.stats.total++;

      if (required)
        result.stats.required++;

      if (complementary) {

        result.stats.complementary++;

        result.complementary.activities.push(clone);

        continue;

      }

      if (inconsistent) {

        result.stats.inconsistent++;

        result.inconsistent.activities.push(clone);

        continue;

      }

      result.stats.official++;

      result.sections[sectionId].activities.push(clone);

      result.sections[sectionId].count++;

      if (required)
        result.sections[sectionId].requiredCount++;

    }



    //
    // Ordenar actividades
    //

    function sortActivities(list) {

      list.sort((a,b)=>{

        const ca =
          primaryCode(a.data.activity_code);

        const cb =
          primaryCode(b.data.activity_code);

        return ca.localeCompare(
          cb,
          "es",
          {numeric:true}
        );

      });

    }

    for (const section of Object.values(result.sections)) {

      sortActivities(
        section.activities
      );

    }

    sortActivities(
      result.complementary.activities
    );

    sortActivities(
      result.inconsistent.activities
    );



    result.complementary.count =
      result.complementary.activities.length;

    result.inconsistent.count =
      result.inconsistent.activities.length;



    return result;

  }
);
















  //
  // =====================================================
  // BUSCADOR DE /activities/
  // =====================================================
  // El filtrado se hace en el navegador sobre atributos
  // data-* de cada tarjeta. Estos filtros los preparan en
  // el build para que el JS sólo compare textos.
  // =====================================================
  //

  // Minúsculas y sin tildes: "Energía" -> "energia".
  // El JS de la página normaliza la consulta igual.
  const normalizeText = text =>
    String(text || "")
      .toLowerCase()
      .normalize("NFD")
      .replace(/[̀-ͯ]/g, "")
      .replace(/\s+/g, " ")
      .trim();

  const badgeIdOf = b =>
    String(b && b.id ? b.id : b || "").toLowerCase();

  // Texto donde busca la caja de búsqueda: título, resumen,
  // descripción, tipo, categorías, etiquetas, competencias,
  // insignias, ramas, ODS (como "ods13"), autor y fuente.
  eleventyConfig.addFilter(
    "searchText",
    function(data, badges, ageGroups) {

      const list = v =>
        Array.isArray(v) ? v : (v ? [v] : []);

      const badgeNames = list(data.activity_badges).map(b => {
        const info = badges.find(x => badgeIdOf(x) === badgeIdOf(b));
        return info ? info.id + " " + info.name : badgeIdOf(b);
      });

      const ageNames = list(data.age_group).map(g => {
        const info = ageGroups.find(a =>
          a.aliases.includes(String(g).toLowerCase()));
        return info ? info.name + " " + info.aliases.join(" ") : g;
      });

      return normalizeText([
        data.title,
        data.summary,
        data.description,
        data.main_type,
        list(data.category).join(" "),
        list(data.tags).join(" ").replace(/-/g, " "),
        list(data.skills).join(" "),
        activityCodes(data.activity_code).join(" "),
        badgeNames.join(" "),
        ageNames.join(" "),
        list(data.sdgs).map(n => "ods" + n).join(" "),
        list(data.author).join(" "),
        list(data.source).join(" ")
      ].filter(Boolean).join(" "));

    }
  );

  eleventyConfig.addFilter("normalizeText", normalizeText);

  // Agrupa actividades por la inicial del título (sin «¡», «¿»,
  // comillas, etc.), para el índice liviano /activities/todas/.
  eleventyConfig.addFilter("porInicial", items => {
    const clave = it => normalizeText(it.data.title || "").replace(/^[^a-z0-9]+/, "");
    const orden = [...(items || [])].sort((a, b) => clave(a).localeCompare(clave(b), "es"));
    const grupos = [];
    for (const it of orden) {
      const l = (clave(it)[0] || "#").toUpperCase();
      const letra = /[A-Z]/.test(l) ? l : "#";
      let g = grupos[grupos.length - 1];
      if (!g || g.letra !== letra) grupos.push(g = { letra, items: [] });
      g.items.push(it);
    }
    return grupos;
  });

  // Agrupa la duración (texto libre) en tres rangos útiles
  // para planificar una reunión. "" si no se puede saber.
  //   corta: hasta 45 min · media: hasta 2 h · larga: más
  eleventyConfig.addFilter(
    "durationBucket",
    function(duration) {

      const d = normalizeText(duration);

      if (!d) {
        return "";
      }

      if (/dia|semana|mes|\bano\b|jornada|reuniones|proyecto|campamento/.test(d)) {
        return "larga";
      }

      const num = s => parseFloat(s.replace(",", "."));

      let minutes = null;

      // "1-2 horas" cuenta por el máximo.
      const hours = d.match(/(\d+(?:[.,]\d+)?)(?:\s*(?:-|a)\s*(\d+(?:[.,]\d+)?))?\s*h/);
      const mins = d.match(/(\d+)(?:\s*(?:-|a)\s*(\d+))?\s*min/);

      if (hours) {
        minutes = num(hours[2] || hours[1]) * 60;
      } else if (mins) {
        minutes = num(mins[2] || mins[1]);
      }

      if (minutes === null) {
        return "";
      }

      return minutes <= 45 ? "corta" : minutes <= 120 ? "media" : "larga";

    }
  );

  // Opciones del filtro "Tipo": los main_type que existen,
  // con su cantidad, ordenados por nombre.
  eleventyConfig.addFilter(
    "activityTypeOptions",
    function(activities) {

      const types = new Map();

      for (const a of activities) {

        const name = String(a.data.main_type || "").trim();

        if (!name) {
          continue;
        }

        const id = eleventyConfig.getFilter("slugify")(name);
        const t = types.get(id) || { id, name, count: 0 };

        t.count++;
        types.set(id, t);

      }

      return [...types.values()]
        .sort((a, b) => a.name.localeCompare(b.name, "es"));

    }
  );

  // Opciones de los filtros de listas del front matter
  // (skills, scout_values, scout_method): los valores que
  // existen, con su cantidad, ordenados por nombre. El id es el
  // slug del nombre, igual que en activity-listing-item.njk.
  eleventyConfig.addFilter(
    "fieldOptions",
    function(activities, field) {

      const slugify = eleventyConfig.getFilter("slugify");
      const options = new Map();

      for (const a of activities) {
        for (const v of a.data[field] || []) {

          const name = String(v || "").trim();

          if (!name) {
            continue;
          }

          const id = slugify(name);
          const o = options.get(id) || { id, name, count: 0 };

          o.count++;
          options.set(id, o);

        }
      }

      return [...options.values()]
        .sort((a, b) => a.name.localeCompare(b.name, "es"));

    }
  );

  // Opciones del filtro "Insignia": sólo las que tienen
  // actividades, con su cantidad.
  eleventyConfig.addFilter(
    "badgeOptions",
    function(badges, activities) {

      const counts = {};

      for (const a of activities) {
        for (const b of a.data.activity_badges || []) {
          const id = badgeIdOf(b);
          counts[id] = (counts[id] || 0) + 1;
        }
      }

      return badges
        .filter(b => counts[badgeIdOf(b)])
        .map(b => ({ id: badgeIdOf(b), name: b.name, count: counts[badgeIdOf(b)] }))
        .sort((a, b) => a.name.localeCompare(b.name, "es"));

    }
  );



  // Rango de edad de "age" ("7-17 años", "15 años o más") como
  // "min max" para el filtro "Edad". Sin dato: "".
  eleventyConfig.addFilter(
    "ageSpan",
    function(age) {

      const nums = String(age || "").match(/\d+/g);

      if (!nums) {
        return "";
      }

      const min = parseInt(nums[0], 10);
      const max = nums.length > 1 ? parseInt(nums[1], 10) : 99;

      return min + " " + max;

    }
  );

  // Actividades de una página de detalle (ODS, rama, competencia,
  // valor, método, tipo). Mismo criterio que usaban esas páginas.
  eleventyConfig.addFilter(
    "activitiesFor",
    function(activities, kind, value, ageGroups) {

      const has = (list, v) => (list || []).includes(v);

      return activities.filter(a => {

        const d = a.data;

        switch (kind) {
          case "sdg":
            return has(d.sdgs, value) || has((d.sdgs || []).map(String), String(value));
          case "age":
            return (d.age_group || []).some(g =>
              eleventyConfig.getFilter("normalizeAge")(g, ageGroups)?.id === value);
          case "skill":
            return has(d.skills, value);
          case "value":
            return has(d.scout_values, value);
          case "method":
            return has(d.scout_method, value);
          case "type":
            return has(d.activity_type, value) || d.main_type === value;
          default:
            return false;
        }

      });

    }
  );



  // Tarjetas de los índices (/colecciones/, /ods/, /ramas/,
  // /habilidades/, /valoresScout/, /metodoScout/, /activityType/)
  // para components/browse-index.njk: url, título, texto, ícono,
  // cantidad de actividades (con el mismo criterio que la página
  // de detalle) y una imagen de portada tomada de una de ellas,
  // sin repetir entre tarjetas mientras se pueda.
  eleventyConfig.addFilter(
    "indexCards",
    function(list, kind, activities, ageGroups, badges) {

      const slugify = eleventyConfig.getFilter("slugify");
      const activitiesFor = eleventyConfig.getFilter("activitiesFor");
      const thumb = eleventyConfig.getFilter("thumb");
      const DEFAULT_COVER = "/imagenes/actividades/activity-card.png";

      // "/ods/13/" -> "ods-13"; devuelve la miniatura si hay archivo.
      const heroFor = url => {
        const base = url.split("/").filter(Boolean).join("-").toLowerCase();
        for (const ext of ["png", "jpg", "jpeg", "webp"]) {
          const src = "/imagenes/heroes/" + base + "." + ext;
          const file = path.join(__dirname, src);
          // Un archivo vacío (marcador sin imagen todavía) cuenta como inexistente.
          if (fs.existsSync(file) && fs.statSync(file).size > 0) {
            return thumb(src, "indexHero");
          }
        }
        return "";
      };

      const knownBadges = new Set((badges || []).map(b => slugify(String(b.id))));

      const badgeActivities = badge => activities.filter(a => {
        const own = (a.data.activity_badges || []).map(b => slugify(String(b && b.id ? b.id : b)));
        if (badge.id === "general") {
          return own.length === 0 || own.includes("general") || !own.some(b => knownBadges.has(b));
        }
        return own.includes(slugify(String(badge.id)));
      });

      const cards = list.map(entry => {

        let card;
        let matched;

        switch (kind) {
          case "badge":
            matched = badgeActivities(entry);
            card = {
              url: "/colecciones/" + entry.id + "/",
              title: entry.name,
              text: textoPlano(entry.description),
              icon: entry.logo || "",
              oficial: entry.oficial ? (entry.oficial.sigla || entry.oficial.org) : "",
              oficialOrg: entry.oficial ? entry.oficial.org : "",
              cover: entry.hero_image && fs.existsSync(path.join(__dirname, entry.hero_image)) && fs.statSync(path.join(__dirname, entry.hero_image)).size > 0 ? thumb(entry.hero_image, "badgeHero") : ""
            };
            break;
          case "sdg":
            matched = activitiesFor(activities, "sdg", entry.id);
            card = {
              url: "/ods/" + entry.id + "/",
              title: "ODS " + entry.id,
              text: entry.name,
              icon: "/imagenes/ods/ods-" + entry.id + ".png",
              square: true
            };
            break;
          case "age":
            matched = activitiesFor(activities, "age", entry.id, ageGroups);
            card = {
              url: "/ramas/" + entry.id + "/",
              title: entry.name,
              text: entry.agefrom ? "De " + entry.agefrom + " a " + entry.ageto + " años" : "",
              icon: entry.icon ? thumb("/imagenes/ramas/" + entry.icon, "rama") : "",
              shaped: true,
              color: entry.color
            };
            break;
          default: {
            const paths = { skill: "/habilidades/", value: "/valoresScout/", method: "/metodoScout/", type: "/activityType/" };
            matched = activitiesFor(activities, kind, entry.name);
            card = {
              url: paths[kind] + entry.id + "/",
              title: entry.name,
              text: textoPlano(entry.summary || entry.description || ""),
              symbol: entry.symbol,
              group: entry.group || ""
            };
          }
        }

        // Portada: hero_image de la entrada (insignias), o
        // imagenes/heroes/<sección>-<id>.png|jpg|webp si existe
        // (ej. ods-13.png, ramas-manada.jpg), o el hero por defecto.
        return {
          ...card,
          count: matched.length,
          cover: card.cover || heroFor(card.url) || DEFAULT_COVER
        };

      });

      // Insignias: primero las propias, después ASDE y Manos Unidas,
      // YUNGA/FAO, OMMS, AMGS y el resto de las externas (en el orden
      // en que están en badges.js, que es el orden en que se fueron
      // sumando). Las que todavía no tienen actividades
      // («Próximamente») van al final, con el mismo criterio.
      if (kind === "badge") {
        const PROPIAS = ["badenpowell", "badenpowellmanada", "tecnicascout", "juegosscouts", "vial", "tradiciones", "general"];
        const rank = entry => {
          const id = String(entry.id);
          const org = String((entry.attribution && entry.attribution.organization) || "");
          if (PROPIAS.includes(id)) return PROPIAS.indexOf(id) / 10;
          if (id.startsWith("asde") || id === "manosunidas" || id === "sensaction") return 1;
          if (/OMMS|WOSM/.test(org) || id === "gosolar" || id === "mundomejor") return 3;
          if (/FAO|YUNGA/.test(org)) return 2;
          if (/WAGGGS|AMGS/.test(org)) return 4;
          return 5;
        };
        const order = list.map((entry, i) => ({ card: cards[i], key: [cards[i].count ? 0 : 1, rank(entry), i] }));
        order.sort((x, y) => x.key[0] - y.key[0] || x.key[1] - y.key[1] || x.key[2] - y.key[2]);
        return order.map(o => o.card);
      }

      // Valores, método, habilidades y tipos: orden alfabético (pedido de Mariano).
      if (["value", "method", "skill", "type"].includes(kind)) {
        cards.sort((x, y) => String(x.title).localeCompare(String(y.title), "es", { sensitivity: "base" }));
      }
      return cards;

    }
  );



  return {

    pathPrefix:
      site.pathPrefix || "/",

    dir: {
      input: "content",
      includes: "_includes",
      output: "docs"
    }

  };

};



