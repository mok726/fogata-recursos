// scripts/aligerar-salida.js
//
// Achica el sitio generado (docs/) para que entre en el límite de
// 1 GB de GitHub Pages. Corre después de Eleventy y antes de Pagefind.
//
// 1. Quita de docs/ las imágenes de actividades, heroes y miniaturas
//    que ninguna página usa (borradores, variantes, pruebas). Las
//    originales del repo no se tocan: sólo se omiten al publicar.
// 2. Recomprime los JPG que quedan (mozjpeg, calidad 70, mismo
//    tamaño en píxeles y mismo nombre, así no cambia ninguna URL).
//    El resultado se guarda en .cache/aligerar/ por hash, para no
//    recomprimir en cada build.
//
// Una imagen cuenta como usada si su ruta aparece en algún archivo
// de texto de docs/ (html, json, xml, css, js, txt, webmanifest),
// salvo las páginas de mantenimiento que listan todo lo que hay en la
// carpeta, borradores incluidos: galerías (listimagenes, galeria_*) y
// /pendientes/ (sus «archivos sin uso» enlazan al repo en GitHub).
//
// Uso: node scripts/aligerar-salida.js

const crypto = require("crypto");
const fs = require("fs");
const path = require("path");
const sharp = require("sharp");

const ROOT = path.join(__dirname, "..");
const DOCS = path.join(ROOT, "docs");
const CACHE = path.join(ROOT, ".cache", "aligerar");

// Carpetas de docs/imagenes/ donde se quitan las imágenes sin uso.
const PODAR = ["actividades", "heroes", "_thumbs"];

// Carpetas de docs/imagenes/ cuyos JPG se recomprimen.
const RECOMPRIMIR = ["actividades", "heroes"];

const TEXTO = /\.(html|json|xml|css|js|txt|webmanifest)$/i;
const IMAGEN = /\.(jpe?g|png|webp|gif|avif)$/i;
const CALIDAD = 70;

// Páginas cuyas referencias no cuentan (ver arriba).
const IGNORAR = /^(listimagenes|galeria_[^/]*|pendientes)\//;


function walk(dir, filtro, out = []) {

  if (!fs.existsSync(dir)) return out;

  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p, filtro, out);
    else if (filtro(e.name)) out.push(p);
  }

  return out;

}


function rutasUsadas() {

  const usadas = new Set();
  const re = /imagenes\/[^"'()\s<>?#\\]+\.(?:jpe?g|png|webp|gif|avif)/gi;

  for (const f of walk(DOCS, n => TEXTO.test(n))) {
    const rel = path.relative(DOCS, f).split(path.sep).join("/");
    if (IGNORAR.test(rel)) continue;
    const texto = fs.readFileSync(f, "utf8");
    for (const m of texto.matchAll(re)) {
      let r = m[0];
      try { r = decodeURIComponent(r); } catch {}
      usadas.add(r.toLowerCase());
    }
  }

  return usadas;

}


function podar(usadas) {

  let n = 0, bytes = 0;

  for (const dir of PODAR) {
    for (const f of walk(path.join(DOCS, "imagenes", dir), n => IMAGEN.test(n))) {
      const rel = path.relative(DOCS, f).split(path.sep).join("/").toLowerCase();
      if (usadas.has(rel)) continue;
      bytes += fs.statSync(f).size;
      fs.unlinkSync(f);
      n++;
    }
  }

  console.log(`[aligerar] ${n} imágenes sin uso omitidas (${(bytes / 1e6).toFixed(0)} MB)`);

}


async function recomprimir() {

  fs.mkdirSync(CACHE, { recursive: true });

  let n = 0, antes = 0, despues = 0, nuevas = 0;

  for (const dir of RECOMPRIMIR) {
    for (const f of walk(path.join(DOCS, "imagenes", dir), n => /\.jpe?g$/i.test(n))) {

      const original = fs.readFileSync(f);
      const hash = crypto.createHash("sha1")
        .update(String(CALIDAD)).update(original).digest("hex");
      const cache = path.join(CACHE, hash + ".jpg");

      let chica;
      if (fs.existsSync(cache)) {
        chica = fs.readFileSync(cache);
      } else {
        try {
          chica = await sharp(original)
            .jpeg({ quality: CALIDAD, mozjpeg: true })
            .toBuffer();
        } catch (e) {
          console.warn(`[aligerar] no se pudo recomprimir ${f}: ${e.message}`);
          continue;
        }
        // Si no achica, se guarda la original para no volver a probar.
        if (chica.length >= original.length) chica = original;
        fs.writeFileSync(cache, chica);
        nuevas++;
      }

      antes += original.length;
      despues += chica.length;
      if (chica.length < original.length) {
        fs.writeFileSync(f, chica);
      }
      n++;
    }
  }

  console.log(`[aligerar] ${n} JPG recomprimidos (${nuevas} nuevos): ` +
    `${(antes / 1e6).toFixed(0)} MB → ${(despues / 1e6).toFixed(0)} MB`);

}


(async () => {

  podar(rutasUsadas());
  await recomprimir();

  const total = walk(DOCS, () => true)
    .reduce((s, f) => s + fs.statSync(f).size, 0);
  console.log(`[aligerar] docs/ queda en ${(total / 1e9).toFixed(2)} GB`);

  if (total > 1e9) {
    console.warn("::warning::docs/ supera 1 GB: GitHub Pages puede rechazar el deploy.");
  }

})();
