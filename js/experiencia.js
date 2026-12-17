/* «Tu experiencia» en la ficha (components/tu-experiencia.njk).
 *
 * Todo se guarda primero en el almacenamiento local (localStorage)
 * del navegador, como Mi Mochila. Además, «Yo la hice», la
 * calificación, la dificultad, con quiénes funcionó y cuánto tardó se
 * mandan al servicio de servicios/experiencia sin identificar a nadie:
 * solo con un número al azar de este navegador, que el servidor
 * mezcla con la ficha antes de guardarlo (sirve para corregir una
 * respuesta en vez de sumar otra). La nota privada nunca se manda.
 *
 * Si el servicio no responde, la ficha funciona igual y lo pendiente
 * se vuelve a mandar en la próxima visita a esa ficha.
 */
(function () {

  var caja = document.querySelector("[data-experiencia]");
  if (!caja) return;

  var KEY = "fogata-experiencia";
  var KEY_TOKEN = "fogata-anon";
  var ficha = caja.getAttribute("data-ficha");
  var api = (caja.getAttribute("data-api") || "").replace(/\/+$/, "");
  var mostrarDesde = parseInt(caja.getAttribute("data-mostrar-desde"), 10) || 1;
  var sitekey = caja.getAttribute("data-turnstile") || "";
  var ENVIABLES = ["hecha", "estrellas", "dificultad", "funciono", "duracion"];

  // ---------- almacenamiento local ----------

  var puedeGuardar = true;
  function leerTodo() {
    try {
      var v = JSON.parse(localStorage.getItem(KEY) || "{}");
      return v && typeof v === "object" && !Array.isArray(v) ? v : {};
    } catch (e) { return {}; }
  }
  function leer() { return leerTodo()[ficha] || {}; }
  function escribir(d) {
    var todo = leerTodo();
    var vacio = true;
    for (var k in d) if (k !== "enviado" && d[k] !== null && d[k] !== undefined && d[k] !== "") vacio = false;
    if (vacio && !(d.enviado && Object.keys(d.enviado).length)) delete todo[ficha];
    else todo[ficha] = d;
    try {
      if (Object.keys(todo).length) localStorage.setItem(KEY, JSON.stringify(todo));
      else localStorage.removeItem(KEY);
      return true;
    } catch (e) {
      if (puedeGuardar) estado("Tu navegador no deja guardar datos de este sitio (modo privado o datos bloqueados): lo que marques no va a quedar guardado.");
      puedeGuardar = false;
      return false;
    }
  }
  function token() {
    try {
      var t = localStorage.getItem(KEY_TOKEN);
      if (t && /^[a-f0-9]{32}$/.test(t)) return t;
      var b = new Uint8Array(16);
      crypto.getRandomValues(b);
      t = Array.prototype.map.call(b, function (x) { return ("0" + x.toString(16)).slice(-2); }).join("");
      localStorage.setItem(KEY_TOKEN, t);
      return t;
    } catch (e) { return null; }
  }

  // ---------- envío ----------

  function llamar(metodo, ruta, cuerpo) {
    if (!api || !window.fetch) return Promise.reject(new Error("sin servicio"));
    return fetch(api + "/v1/ficha/" + encodeURIComponent(ficha) + ruta, {
      method: metodo,
      headers: cuerpo ? { "Content-Type": "application/json" } : {},
      body: cuerpo ? JSON.stringify(cuerpo) : undefined,
      credentials: "omit",
      keepalive: metodo !== "GET"
    }).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (j) {
        if (!r.ok) throw new Error(j.error || ("error " + r.status));
        return j;
      });
    });
  }

  function valorEnviable(d, tipo) {
    if (tipo === "hecha") return d.hecha ? 1 : null;
    var v = d[tipo];
    // Edades a medio escribir (máxima menor que mínima): todavía no.
    if (tipo === "funciono" && v && v.edad_min !== null && v.edad_max !== null && v.edad_max < v.edad_min) return undefined;
    return v === undefined || v === "" ? null : v;
  }

  // Manda lo que cambió desde el último envío exitoso de esta ficha.
  var enCurso = false, otraVez = false;
  function sincronizar() {
    if (!api) return;
    if (enCurso) { otraVez = true; return; }
    var t = token();
    if (!t) return;
    var d = leer();
    var enviado = d.enviado || {};
    var pendientes = ENVIABLES.filter(function (tipo) {
      var v = valorEnviable(d, tipo);
      if (v === undefined) return false;
      var antes = enviado[tipo] === undefined ? null : enviado[tipo];
      return JSON.stringify(v) !== JSON.stringify(antes);
    });
    if (!pendientes.length) return;
    enCurso = true;
    var hechos = {};
    Promise.all(pendientes.map(function (tipo) {
      var v = valorEnviable(d, tipo);
      var p = v === null
        ? llamar("DELETE", "/" + tipo, { token: t })
        : llamar("PUT", "/" + tipo, { token: t, valor: v });
      return p.then(function () { hechos[tipo] = v; }, function () {});
    })).then(function () {
      var actual = leer();
      actual.enviado = actual.enviado || {};
      var n = 0;
      for (var tipo in hechos) {
        n++;
        if (hechos[tipo] === null) delete actual.enviado[tipo];
        else actual.enviado[tipo] = hechos[tipo];
      }
      escribir(actual);
      if (n === pendientes.length) estado("Guardado. ¡Gracias!");
      else estado("Quedó guardado en tu navegador; se va a enviar más adelante.");
      enCurso = false;
      if (otraVez) { otraVez = false; sincronizar(); }
    });
  }

  var demora;
  function cambiar(campo, valor, inmediato) {
    var d = leer();
    if (valor === null || valor === "" || valor === undefined) delete d[campo];
    else d[campo] = valor;
    escribir(d);
    pintar();
    if (campo === "nota") return;
    clearTimeout(demora);
    if (inmediato) sincronizar();
    else demora = setTimeout(sincronizar, 1200);
  }

  // ---------- pantalla ----------

  var btnHecha = caja.querySelector("[data-exp-hecha]");
  var txtHecha = caja.querySelector("[data-exp-hecha-txt]");
  var estrellas = caja.querySelectorAll("[data-exp-estrella]");
  var radios = caja.querySelectorAll('input[name="exp-dificultad"]');
  var campos = caja.querySelectorAll("[data-exp-campo]");
  var nota = caja.querySelector("[data-exp-nota]");
  var lineaEstado = caja.querySelector("[data-exp-estado]");
  var resumen = caja.querySelector("[data-exp-resumen]");

  function estado(txt) {
    lineaEstado.textContent = txt;
    clearTimeout(estado.t);
    estado.t = setTimeout(function () { lineaEstado.textContent = ""; }, 6000);
  }

  function pintar() {
    var d = leer();
    btnHecha.setAttribute("aria-pressed", d.hecha ? "true" : "false");
    txtHecha.textContent = d.hecha ? "La hice" : "Yo la hice";
    btnHecha.title = d.hecha ? "Marcada el " + fecha(d.hecha) + ". Tocá para desmarcar." : "Marcar que hice esta actividad";
    Array.prototype.forEach.call(estrellas, function (b) {
      var n = +b.getAttribute("data-exp-estrella");
      b.setAttribute("aria-pressed", d.estrellas === n ? "true" : "false");
      b.classList.toggle("encendida", !!d.estrellas && n <= d.estrellas);
    });
    Array.prototype.forEach.call(radios, function (r) { r.checked = d.dificultad === r.value; });
    var f = d.funciono || {};
    Array.prototype.forEach.call(campos, function (c) {
      if (document.activeElement === c) return;
      var k = c.getAttribute("data-exp-campo");
      var v = k === "duracion" ? d.duracion : f[k];
      c.value = v === null || v === undefined ? "" : v;
    });
    if (document.activeElement !== nota) nota.value = d.nota || "";
    // Resumen en la línea plegada: lo que esta persona ya marcó.
    var partes = [];
    if (d.dificultad || d.funciono || d.duracion) partes.push("ya contaste cómo te fue");
    if (d.nota) partes.push("tenés una nota");
    resumen.textContent = partes.join(" · ");
    resumen.hidden = !partes.length;
  }

  function fecha(iso) {
    var p = String(iso).split("-");
    return p.length === 3 ? p[2] + "/" + p[1] + "/" + p[0] : iso;
  }

  function hoy() {
    var n = new Date();
    return n.getFullYear() + "-" + ("0" + (n.getMonth() + 1)).slice(-2) + "-" + ("0" + n.getDate()).slice(-2);
  }

  function numero(c) {
    var v = parseInt(c.value, 10);
    var min = +c.min, max = +c.max;
    if (isNaN(v)) return null;
    return Math.min(max, Math.max(min, v));
  }

  btnHecha.addEventListener("click", function () {
    var d = leer();
    cambiar("hecha", d.hecha ? null : hoy(), true);
  });

  Array.prototype.forEach.call(estrellas, function (b) {
    b.addEventListener("click", function () {
      var n = +b.getAttribute("data-exp-estrella");
      cambiar("estrellas", leer().estrellas === n ? null : n, true);
    });
  });

  Array.prototype.forEach.call(radios, function (r) {
    r.addEventListener("change", function () { if (r.checked) cambiar("dificultad", r.value, true); });
  });

  Array.prototype.forEach.call(campos, function (c) {
    function leerCampo(normalizar) {
      var k = c.getAttribute("data-exp-campo");
      if (k === "duracion") { cambiar("duracion", numero(c)); return; }
      var f = {};
      Array.prototype.forEach.call(campos, function (o) {
        var ok = o.getAttribute("data-exp-campo");
        if (ok !== "duracion") f[ok] = numero(o);
      });
      if (normalizar && f.edad_min !== null && f.edad_max !== null && f.edad_max < f.edad_min) {
        var x = f.edad_min; f.edad_min = f.edad_max; f.edad_max = x;
      }
      var vacio = f.edad_min === null && f.edad_max === null && f.cantidad === null;
      cambiar("funciono", vacio ? null : f);
    }
    c.addEventListener("input", function () { leerCampo(false); });
    c.addEventListener("change", function () {
      leerCampo(true);
      var a = document.activeElement;
      if (a && a.blur) a.blur();
      pintar();
      if (a && a.focus) a.focus();
    });
  });

  var demoraNota;
  nota.addEventListener("input", function () {
    clearTimeout(demoraNota);
    demoraNota = setTimeout(function () { cambiar("nota", nota.value.trim() ? nota.value : null); }, 400);
  });

  // ---------- reportar un problema ----------

  var form = caja.querySelector("[data-exp-problema]");
  var zonaTurnstile = caja.querySelector("[data-exp-turnstile]");
  var turnstileId = null;
  if (!api) {
    caja.querySelector(".exp-problema").hidden = true;
  } else if (sitekey) {
    caja.querySelector(".exp-problema").addEventListener("toggle", function cargar(e) {
      if (!e.target.open || cargar.hecho) return;
      cargar.hecho = true;
      window.fogataTurnstile = function () {
        turnstileId = window.turnstile.render(zonaTurnstile, { sitekey: sitekey, language: "es" });
      };
      var s = document.createElement("script");
      s.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?onload=fogataTurnstile&render=explicit";
      s.async = true;
      document.head.appendChild(s);
    });
  }
  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var boton = form.querySelector('button[type="submit"]');
    var cuerpo = { categoria: form.categoria.value, texto: form.texto.value };
    if (sitekey && window.turnstile && turnstileId !== null) cuerpo.turnstile = window.turnstile.getResponse(turnstileId);
    boton.disabled = true;
    llamar("POST", "/problema", cuerpo).then(function () {
      form.reset();
      form.closest(".exp-bloque").open = false;
      estado("Reporte enviado. ¡Gracias por avisar!");
    }, function (err) {
      estado("No se pudo enviar el reporte (" + err.message + "). Probá de nuevo más tarde o usá el formulario de comentarios.");
    }).then(function () {
      boton.disabled = false;
      if (sitekey && window.turnstile && turnstileId !== null) window.turnstile.reset(turnstileId);
    });
  });

  var mas = caja.querySelector(".exp-mas");
  var cerrar = caja.querySelector("[data-exp-cerrar]");
  if (mas && cerrar) cerrar.addEventListener("click", function () {
    mas.open = false;
    mas.querySelector("summary").focus();
    if (caja.getBoundingClientRect().top < 0) caja.scrollIntoView({ block: "nearest" });
  });

  // ---------- contador público ----------

  function contador() {
    if (!api) return;
    llamar("GET", "").then(function (j) {
      var n = +j.hechas || 0;
      if (n < mostrarDesde) return;
      caja.querySelector("[data-exp-conteo-txt]").textContent =
        n === 1 ? "1 grupo la hizo" : n.toLocaleString("es-AR") + " grupos la hicieron";
      caja.querySelector("[data-exp-conteo]").hidden = false;
    }, function () {});
  }

  // Otra pestaña cambió algo.
  window.addEventListener("storage", function (e) {
    if (e.key === KEY || e.key === null) pintar();
  });

  caja.hidden = false;
  pintar();
  contador();
  sincronizar();

})();
