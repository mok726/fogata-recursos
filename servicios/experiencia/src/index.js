/* Servicio «Tu experiencia» de Fogata de Recursos.
 *
 * Recibe, sin cuentas ni cookies, lo que cada grupo cuenta de una
 * ficha: si la hizo, estrellas, dificultad real, edad y cantidad con
 * que funcionó, cuánto tardó, y reportes de problemas. Ver README.md.
 *
 * Público:
 *   GET    /v1/ficha/<slug>                 → { hechas }
 *   PUT    /v1/ficha/<slug>/<tipo>          { token, valor }
 *   DELETE /v1/ficha/<slug>/<tipo>          { token }
 *   POST   /v1/ficha/<slug>/problema        { categoria, texto, turnstile? }
 * Con Authorization: Bearer <ADMIN_TOKEN>:
 *   GET    /v1/admin/resumen[?ficha=<slug>]
 *   GET    /v1/admin/problemas[?estado=nuevo]
 *   PATCH  /v1/admin/problemas/<id>         { estado }
 */

const TIPOS = ["hecha", "estrellas", "dificultad", "funciono", "duracion"];
const DIFICULTADES = ["facil", "media", "dificil"];
const CATEGORIAS = ["enlace", "error", "seguridad", "otro"];
const ESTADOS = ["nuevo", "visto", "resuelto", "descartado"];
const SLUG = /^[a-z0-9][a-z0-9-]{0,159}$/;
const TOKEN = /^[a-f0-9]{32,64}$/;

export default {
  async fetch(req, env) {
    const cors = encabezadosCors(req, env);
    if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });
    try {
      const res = await atender(req, env);
      for (const [k, v] of Object.entries(cors)) res.headers.set(k, v);
      return res;
    } catch (e) {
      const status = e instanceof Fallo ? e.status : 500;
      if (status === 500) console.error(e);
      return json({ error: e instanceof Fallo ? e.message : "error interno" }, status, cors);
    }
  }
};

class Fallo extends Error {
  constructor(status, message) { super(message); this.status = status; }
}

async function atender(req, env) {
  const url = new URL(req.url);
  const partes = url.pathname.replace(/\/+$/, "").split("/").filter(Boolean);
  if (partes[0] !== "v1") throw new Fallo(404, "no existe");

  if (partes[1] === "admin") return admin(req, env, partes.slice(2), url);

  if (partes[1] !== "ficha" || !partes[2]) throw new Fallo(404, "no existe");
  const ficha = partes[2];
  if (!SLUG.test(ficha)) throw new Fallo(400, "ficha inválida");

  if (partes.length === 3 && req.method === "GET") return conteo(env, ficha);
  if (partes.length === 4 && partes[3] === "problema" && req.method === "POST") return problema(req, env, ficha);
  if (partes.length === 4 && TIPOS.includes(partes[3])) {
    if (!env.SECRETO) throw new Fallo(503, "servicio sin configurar (falta SECRETO)");
    if (req.method === "PUT") return guardar(req, env, ficha, partes[3]);
    if (req.method === "DELETE") return borrar(req, env, ficha, partes[3]);
  }
  throw new Fallo(404, "no existe");
}

// ---------- público ----------

async function conteo(env, ficha) {
  const r = await env.DB.prepare(
    "SELECT COUNT(*) AS n FROM respuestas WHERE ficha = ? AND tipo = 'hecha'"
  ).bind(ficha).first();
  return json({ hechas: r ? r.n : 0 }, 200, { "Cache-Control": "public, max-age=60" });
}

async function guardar(req, env, ficha, tipo) {
  const cuerpo = await leerCuerpo(req);
  const token = validarToken(cuerpo.token);
  const valor = validarValor(tipo, cuerpo.valor);
  await limitar(req, env, "LIMITE_DIARIO", 120);
  const clave = await sha256(`${env.SECRETO}|${token}|${ficha}|${tipo}`);
  const hoy = dia();
  await env.DB.prepare(
    `INSERT INTO respuestas (clave, ficha, tipo, valor, creada, actualizada)
     VALUES (?1, ?2, ?3, ?4, ?5, ?5)
     ON CONFLICT (clave) DO UPDATE SET valor = excluded.valor, actualizada = excluded.actualizada`
  ).bind(clave, ficha, tipo, JSON.stringify(valor), hoy).run();
  return json({ ok: true });
}

async function borrar(req, env, ficha, tipo) {
  const cuerpo = await leerCuerpo(req);
  const token = validarToken(cuerpo.token);
  await limitar(req, env, "LIMITE_DIARIO", 120);
  const clave = await sha256(`${env.SECRETO}|${token}|${ficha}|${tipo}`);
  await env.DB.prepare("DELETE FROM respuestas WHERE clave = ?").bind(clave).run();
  return json({ ok: true });
}

async function problema(req, env, ficha) {
  const cuerpo = await leerCuerpo(req);
  const categoria = String(cuerpo.categoria || "");
  if (!CATEGORIAS.includes(categoria)) throw new Fallo(400, "categoría inválida");
  const texto = String(cuerpo.texto || "").replace(/\s+/g, " ").trim();
  if (texto.length < 3 || texto.length > 1000) throw new Fallo(400, "el texto tiene que tener entre 3 y 1000 caracteres");
  if (env.TURNSTILE_SECRET) await verificarTurnstile(req, env, cuerpo.turnstile);
  await limitar(req, env, "LIMITE_PROBLEMAS", 6, "problema");
  await env.DB.prepare(
    "INSERT INTO problemas (ficha, categoria, texto, creado) VALUES (?, ?, ?, ?)"
  ).bind(ficha, categoria, texto, dia()).run();
  return json({ ok: true });
}

// ---------- validación ----------

async function leerCuerpo(req) {
  const tipo = req.headers.get("Content-Type") || "";
  if (!tipo.includes("application/json")) throw new Fallo(415, "se espera JSON");
  const txt = await req.text();
  if (txt.length > 4000) throw new Fallo(413, "demasiado largo");
  try { return JSON.parse(txt) || {}; } catch (e) { throw new Fallo(400, "JSON inválido"); }
}

function validarToken(t) {
  if (typeof t !== "string" || !TOKEN.test(t)) throw new Fallo(400, "token inválido");
  return t;
}

function entero(v, min, max) {
  if (v === null || v === undefined || v === "") return null;
  const n = Number(v);
  if (!Number.isInteger(n) || n < min || n > max) throw new Fallo(400, `valor fuera de rango (${min}–${max})`);
  return n;
}

function validarValor(tipo, v) {
  switch (tipo) {
    case "hecha":
      return 1;
    case "estrellas":
      return entero(v, 1, 5) ?? fallar();
    case "dificultad":
      if (!DIFICULTADES.includes(v)) fallar();
      return v;
    case "duracion":
      return entero(v, 1, 1440) ?? fallar();   // minutos
    case "funciono": {
      if (!v || typeof v !== "object") fallar();
      const edad_min = entero(v.edad_min, 3, 99);
      const edad_max = entero(v.edad_max, 3, 99);
      const cantidad = entero(v.cantidad, 1, 1000);
      if (edad_min !== null && edad_max !== null && edad_max < edad_min) throw new Fallo(400, "edad máxima menor que la mínima");
      if (edad_min === null && edad_max === null && cantidad === null) fallar();
      return { edad_min, edad_max, cantidad };
    }
  }
  fallar();
}

function fallar() { throw new Fallo(400, "valor inválido"); }

// ---------- antiabuso ----------

// Cuenta escrituras por día y por hash de IP. La sal es al azar y se
// borra al día siguiente: la IP nunca se guarda ni se puede recuperar.
async function limitar(req, env, variable, porDefecto, sufijo = "") {
  const hoy = dia();
  let fila = await env.DB.prepare("SELECT sal FROM sales WHERE dia = ?").bind(hoy).first();
  if (!fila) {
    const sal = hex(crypto.getRandomValues(new Uint8Array(32)));
    await env.DB.batch([
      env.DB.prepare("INSERT OR IGNORE INTO sales (dia, sal) VALUES (?, ?)").bind(hoy, sal),
      env.DB.prepare("DELETE FROM sales WHERE dia < ?").bind(hoy),
      env.DB.prepare("DELETE FROM limites WHERE dia < ?").bind(hoy)
    ]);
    fila = await env.DB.prepare("SELECT sal FROM sales WHERE dia = ?").bind(hoy).first();
  }
  const ip = req.headers.get("CF-Connecting-IP") || "sin-ip";
  const ipHash = await sha256(`${fila.sal}|${ip}|${sufijo}`);
  const r = await env.DB.prepare(
    `INSERT INTO limites (ip_hash, dia, cuenta) VALUES (?, ?, 1)
     ON CONFLICT (ip_hash, dia) DO UPDATE SET cuenta = cuenta + 1
     RETURNING cuenta`
  ).bind(ipHash, hoy).first();
  const limite = Number(env[variable]) || porDefecto;
  if (r && r.cuenta > limite) throw new Fallo(429, "demasiados envíos por hoy");
}

async function verificarTurnstile(req, env, token) {
  if (typeof token !== "string" || !token) throw new Fallo(400, "falta la verificación");
  const datos = new FormData();
  datos.append("secret", env.TURNSTILE_SECRET);
  datos.append("response", token);
  const ip = req.headers.get("CF-Connecting-IP");
  if (ip) datos.append("remoteip", ip);
  const r = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", { method: "POST", body: datos });
  const j = await r.json();
  if (!j.success) throw new Fallo(403, "no pasó la verificación");
}

// ---------- administración ----------

async function admin(req, env, partes, url) {
  const auth = req.headers.get("Authorization") || "";
  if (!env.ADMIN_TOKEN || !(await igualSeguro(auth, `Bearer ${env.ADMIN_TOKEN}`))) throw new Fallo(401, "no autorizado");

  if (partes[0] === "resumen" && req.method === "GET") return resumen(env, url.searchParams.get("ficha"));
  if (partes[0] === "problemas" && partes.length === 1 && req.method === "GET") {
    const estado = url.searchParams.get("estado");
    const q = estado
      ? env.DB.prepare("SELECT * FROM problemas WHERE estado = ? ORDER BY id DESC LIMIT 500").bind(estado)
      : env.DB.prepare("SELECT * FROM problemas ORDER BY id DESC LIMIT 500");
    return json({ problemas: (await q.all()).results });
  }
  if (partes[0] === "problemas" && partes.length === 2 && req.method === "PATCH") {
    const id = entero(partes[1], 1, Number.MAX_SAFE_INTEGER);
    const { estado } = await leerCuerpo(req);
    if (!ESTADOS.includes(estado)) throw new Fallo(400, "estado inválido");
    await env.DB.prepare("UPDATE problemas SET estado = ? WHERE id = ?").bind(estado, id).run();
    return json({ ok: true });
  }
  throw new Fallo(404, "no existe");
}

async function resumen(env, ficha) {
  const q = ficha
    ? env.DB.prepare("SELECT ficha, tipo, valor FROM respuestas WHERE ficha = ?").bind(ficha)
    : env.DB.prepare("SELECT ficha, tipo, valor FROM respuestas");
  const filas = (await q.all()).results;
  const por = {};
  for (const f of filas) {
    const a = por[f.ficha] || (por[f.ficha] = {
      hechas: 0, estrellas: [], dificultad: { facil: 0, media: 0, dificil: 0 },
      edad_min: [], edad_max: [], cantidad: [], duracion: []
    });
    const v = JSON.parse(f.valor);
    if (f.tipo === "hecha") a.hechas++;
    else if (f.tipo === "estrellas") a.estrellas.push(v);
    else if (f.tipo === "dificultad") a.dificultad[v]++;
    else if (f.tipo === "duracion") a.duracion.push(v);
    else if (f.tipo === "funciono") {
      if (v.edad_min !== null) a.edad_min.push(v.edad_min);
      if (v.edad_max !== null) a.edad_max.push(v.edad_max);
      if (v.cantidad !== null) a.cantidad.push(v.cantidad);
    }
  }
  const fichas = Object.entries(por).map(([slug, a]) => ({
    ficha: slug,
    hechas: a.hechas,
    estrellas: { votos: a.estrellas.length, promedio: promedio(a.estrellas) },
    dificultad: a.dificultad,
    edad: { respuestas: a.edad_min.length + a.edad_max.length, min_mediana: mediana(a.edad_min), max_mediana: mediana(a.edad_max) },
    cantidad: { respuestas: a.cantidad.length, mediana: mediana(a.cantidad), min: min(a.cantidad), max: max(a.cantidad) },
    duracion_min: { respuestas: a.duracion.length, mediana: mediana(a.duracion) }
  })).sort((x, y) => y.hechas - x.hechas || x.ficha.localeCompare(y.ficha));
  const p = await env.DB.prepare("SELECT estado, COUNT(*) AS n FROM problemas GROUP BY estado").all();
  return json({ fichas, problemas: Object.fromEntries(p.results.map(r => [r.estado, r.n])) });
}

// ---------- utilidades ----------

function encabezadosCors(req, env) {
  const origen = req.headers.get("Origin") || "";
  const permitidos = (env.ORIGENES || "").split(",").map(s => s.trim()).filter(Boolean);
  const h = { "Vary": "Origin" };
  if (permitidos.includes(origen)) {
    h["Access-Control-Allow-Origin"] = origen;
    h["Access-Control-Allow-Methods"] = "GET, PUT, POST, DELETE, OPTIONS";
    h["Access-Control-Allow-Headers"] = "Content-Type";
    h["Access-Control-Max-Age"] = "86400";
  }
  return h;
}

function json(obj, status = 200, extra = {}) {
  return new Response(JSON.stringify(obj), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", ...extra }
  });
}

function dia() { return new Date().toISOString().slice(0, 10); }

function hex(bytes) { return [...bytes].map(b => b.toString(16).padStart(2, "0")).join(""); }

async function sha256(txt) {
  return hex(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(txt))));
}

async function igualSeguro(a, b) {
  const [x, y] = await Promise.all([sha256(a), sha256(b)]);
  let d = 0;
  for (let i = 0; i < x.length; i++) d |= x.charCodeAt(i) ^ y.charCodeAt(i);
  return d === 0;
}

function promedio(xs) { return xs.length ? Math.round(xs.reduce((s, x) => s + x, 0) / xs.length * 100) / 100 : null; }
function mediana(xs) {
  if (!xs.length) return null;
  const s = [...xs].sort((a, b) => a - b), m = s.length >> 1;
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}
function min(xs) { return xs.length ? Math.min(...xs) : null; }
function max(xs) { return xs.length ? Math.max(...xs) : null; }
