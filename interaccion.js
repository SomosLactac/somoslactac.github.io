/* Lactac: herramientas interactivas. Lo carga main.js (initInteraccion) solo en las páginas que las usan.
   Usa las utilidades que main.js deja en window.LACTAC. */
(function () {
  "use strict";
  var L = window.LACTAC;
  if (!L) return;
  var $ = L.$, $$ = L.$$, reduced = L.reduced, trasIntro = L.trasIntro, compartir = L.compartir, safe = L.safe;

  // Sus estilos van aparte: así styles.css no pesa más en las páginas que no las usan
  var css = document.createElement("link");
  css.rel = "stylesheet"; css.href = "/interaccion.css" + (L.v ? "?" + L.v : "");
  document.head.appendChild(css);

  /* ---------- Tu Hyrox (por-deporte.html#tu-hyrox): qué parte de tu tiempo es correr ----------
     Datos de la ficha #tiempo-hyrox: Rappelt 2026 (48,5 / 43,7 / 7,3 %), Brandt 2025 (más del 60 % corriendo)
     y Gutiérrez-Hellín 2026 (16,1 → 13,6 km/h). No guarda nada. */
  function leeTiempo(v) {
    v = String(v || "").trim();
    if (!v) return null;
    var p = v.split(/[:.,']/);
    if (p.length > 3 || p.some(function (x) { return !/^\d+$/.test(x); })) return NaN;
    var n = p.map(Number);
    if (n.length === 1) return n[0] * 60;
    if (n.length === 2) return n[1] < 60 ? n[0] * 60 + n[1] : NaN;
    return n[1] < 60 && n[2] < 60 ? n[0] * 3600 + n[1] * 60 + n[2] : NaN;
  }
  function escribeTiempo(seg) {
    seg = Math.round(seg);
    var h = Math.floor(seg / 3600), m = Math.floor(seg % 3600 / 60), s = seg % 60;
    var dd = function (x) { return (x < 10 ? "0" : "") + x; };
    return (h ? h + ":" + dd(m) : m) + ":" + dd(s);
  }
  // Nombres oficiales de las 8 estaciones, en su orden (los eligió Óscar el 9-dic)
  var ESTACIONES = ["SkiErg", "Sled Push", "Sled Pull", "Burpee Broad Jumps", "Rowing", "Farmers Carry", "Sandbag Lunges", "Wall Balls"];

  function initHyrox() {
    var tool = $("#tu-hyrox"), form = tool && $("form[data-hyrox]", tool);
    if (!form) return;
    var out = $(".hyx-res", tool), comp = $(".hyx-comp", tool), barTu = $(".hyx-tu", tool);
    var pc = function (x) { return x.toLocaleString("es-ES", { maximumFractionDigits: 1, minimumFractionDigits: 1 }) + " %"; };
    var cite = function (n, id, txt) { return '<sup class="cite"><a href="estudios.html#' + id + '" aria-label="Fuente ' + n + ": " + txt + '">' + n + "</a></sup>"; };
    function modo() { return $("input[name=modo]:checked", form).value; }
    function cambiaModo() {
      $$("[data-hyx-modo]", form).forEach(function (g) {
        var on = g.getAttribute("data-hyx-modo") === modo();
        g.hidden = !on;
        $$("input", g).forEach(function (i) { i.disabled = !on; });
      });
      calcula();
    }
    function error(t) { out.classList.add("is-error"); out.textContent = t; comp.hidden = true; }
    function calcula() {
      out.classList.remove("is-error");
      var f = form.elements, carrera = 0, est = 0, falta = 0, malo = "", c1 = null, c8 = null, largas = [];
      function lee(nombre, etiqueta, min, max, que) {
        var t = leeTiempo(f[nombre].value);
        if (t === null) { falta++; return null; }
        if (isNaN(t)) { malo = malo || "No entiendo «" + f[nombre].value.trim() + "» en " + etiqueta + ". Escríbelo como 4:30 o 4.30."; return null; }
        if (t < min || t > max) { malo = malo || "En " + etiqueta + ", " + escribeTiempo(t) + " parece una errata: para " + que + " aceptamos de " + escribeTiempo(min) + " a " + escribeTiempo(max) + "."; return null; }
        return t;
      }
      if (modo() === "total") {
        carrera = lee("carrera", "la carrera", 16 * 60, 160 * 60, "los 8 km juntos") || 0;
        est = lee("estaciones", "las estaciones", 8 * 20, 8 * 1800, "las 8 estaciones juntas") || 0;
      } else {
        for (var i = 1; i <= 8; i++) {
          var c = lee("c" + i, "la carrera " + i, 120, 1200, "un tramo de carrera"), e = lee("e" + i, "la " + ESTACIONES[i - 1], 20, 1800, "una estación");
          if (c !== null) { carrera += c; if (i === 1) c1 = c; if (i === 8) c8 = c; }
          if (e !== null) { est += e; largas.push([i, e]); }
        }
      }
      var rox = leeTiempo(f.rox.value);
      if (rox !== null && (isNaN(rox) || rox > 3600)) malo = malo || "No entiendo la Rox Zone. Escríbela como 6:30 (como mucho, 60 minutos).";
      if (malo) return error(malo);
      if (falta) {
        out.textContent = modo() === "total" ? "Rellena tu carrera y tus estaciones." : "Faltan " + falta + " tiempos: rellena las 8 carreras y las 8 estaciones.";
        comp.hidden = true; return;
      }
      var r = rox || 0, total = carrera + est + r;
      var pr = carrera / total * 100, pe = est / total * 100, px = r / total * 100;
      var html = "<strong>Correr: " + pc(pr) + "</strong>" +
        "de tu tiempo (" + escribeTiempo(carrera) + " de " + escribeTiempo(total) + "). Estaciones: " + pc(pe) + (r ? "; Rox Zone: " + pc(px) : "") + ".";
      html += '<span class="hyx-ref">' + (r
        ? "En el top 100 de hombres PRO de 2024/25, correr fue el 48,5 %"
        : "Sin Rox Zone, en el top 100 de hombres PRO de 2024/25 correr sale el 52,6 % (con ella, el 48,5 %)") +
        cite(1, "rappelt-2026", "Rappelt et al., 2026") +
        ", y en 11 amateurs en un Hyrox simulado, más del 60 %" + cite(2, "brandt-2025", "Brandt et al., 2025") + ".</span>";
      if (c1 && c8) {
        var d = (c8 / c1 - 1) * 100;
        html += '<span class="hyx-ref">Tu carrera 8 (' + escribeTiempo(c8) + ") te llevó un " + pc(Math.abs(d)) + (d >= 0 ? " más" : " menos") + " que la 1 (" + escribeTiempo(c1) + "). En 24 hombres de PRO, el último km costó un 18 % más que el primero" +
          cite(3, "gutierrez-hellin-2026", "Gutiérrez-Hellín et al., 2026") + ".</span>";
      }
      if (largas.length === 8) {
        largas.sort(function (x, y) { return y[1] - x[1]; });
        html += '<span class="hyx-ref">Tu estación más larga: la ' + ESTACIONES[largas[0][0] - 1] + " (" + escribeTiempo(largas[0][1]) + ").</span>";
      }
      out.innerHTML = html;
      var w = [pr, pe, px];
      $$(":scope > span", barTu).forEach(function (s, k) { s.style.setProperty("--w", w[k].toFixed(1)); });
      $(".hy-run b", barTu).textContent = pc(pr);
      $(".hy-est b", barTu).textContent = pc(pe);
      comp.hidden = false;
    }
    $$("input[name=modo]", form).forEach(function (r) { r.addEventListener("change", cambiaModo); });
    form.addEventListener("input", function (e) { if (e.target.name !== "modo") calcula(); });
    cambiaModo();
  }

  /* ---------- Curva de lactato de Inicio: un punto que se arrastra (ratón, dedo y flechas) ----------
     Las zonas salen del glosario (Faude 2009): por debajo del umbral 1, entre los dos y por encima del 2.
     La curva es un esquema: no da límites numéricos, así que las zonas se describen sin números. */
  var ZONAS_HC = [
    { n: "Zona 1 · Por debajo del umbral 1", t: "El lactato en sangre todavía no ha empezado a subir por encima del de reposo." },
    { n: "Zona 2 · Entre los dos umbrales", t: "El lactato ya sube, pero su producción y su eliminación aún se equilibran. El umbral 2 es la intensidad más alta a la que siguen en equilibrio." },
    { n: "Zona 3 · Por encima del umbral 2", t: "La eliminación ya no compensa la producción: mientras mantengas el esfuerzo, el lactato sigue subiendo." }
  ];
  function initCurvaLactato() {
    var box = $("[data-hc]"), svg = $(".chart-hero"), curva = svg && $(".curve", svg);
    if (!box || !curva || !curva.getTotalLength) return;
    var hero = box.parentNode, punto = $(".hc-punto", box), debajo = $(".hc-debajo"), lect = debajo && $(".hc-lectura", debajo);
    if (!lect) return;
    var U1 = 600, U2 = 723, X0 = 20, X1 = 985;
    // Puntos de la curva, de izquierda a derecha, para saber la altura en cada x
    var L = curva.getTotalLength(), pts = [];
    for (var i = 0; i <= 400; i++) { var q = curva.getPointAtLength(L * i / 400); pts.push([q.x, q.y]); }
    function yEn(x) {
      for (var k = 1; k < pts.length; k++) if (pts[k][0] >= x) {
        var a = pts[k - 1], b = pts[k], f = b[0] === a[0] ? 0 : (x - a[0]) / (b[0] - a[0]);
        return a[1] + (b[1] - a[1]) * f;
      }
      return pts[pts.length - 1][1];
    }
    var x = 420, zona = -1, tocado = false;
    var escritorio = matchMedia("(min-width: 1024px)");
    function coloca() {
      var m = svg.getScreenCTM(), hr = hero.getBoundingClientRect();
      if (!m) return;
      var pt = svg.createSVGPoint(); pt.x = x; pt.y = yEn(x);
      var p = pt.matrixTransform(m);
      var px = p.x - hr.left, py = p.y - hr.top;
      punto.style.left = px + "px"; punto.style.top = py + "px";
      aparta();
    }
    // Si el punto (o su aviso «Arrástrame») tapa una etiqueta de la curva, la etiqueta se aparta (casi transparente)
    var etiquetas = $$("text", svg), pista = $(".hc-pista", punto);
    function choca(a, b) { return a.width && b.width && a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top; }
    function aparta() {
      if (!box.classList.contains("is-listo")) return;
      // Solo el círculo que se ve (la zona táctil es más grande: 44 px)
      var q = punto.getBoundingClientRect(), m = 9;
      var rp = { left: q.left + m, right: q.right - m, top: q.top + m, bottom: q.bottom - m, width: q.width - 2 * m }, rs = pista && getComputedStyle(pista).display !== "none" ? pista.getBoundingClientRect() : null;
      etiquetas.forEach(function (t) {
        var r = t.getBoundingClientRect();
        t.classList.toggle("hc-tapada", choca(rp, r) || (rs ? choca(rs, r) : false));
      });
    }
    function pinta() {
      var z = x < U1 ? 0 : x < U2 ? 1 : 2;
      var v = Math.round((x - X0) / (X1 - X0) * 100);
      punto.setAttribute("aria-valuenow", v);
      punto.setAttribute("aria-valuetext", ZONAS_HC[z].n);
      if (z !== zona) {
        zona = z;
        $(".hc-zona", lect).textContent = ZONAS_HC[z].n;
        $(".hc-txt", lect).textContent = ZONAS_HC[z].t;
        box.setAttribute("data-zona", z + 1); debajo.setAttribute("data-zona", z + 1);
      }
      coloca();
    }
    function mueve(nx) { x = Math.max(X0, Math.min(X1, nx)); if (!tocado) { tocado = true; box.classList.add("is-tocado"); } pinta(); }
    function xDeRaton(e) {
      var m = svg.getScreenCTM(); if (!m) return x;
      var pt = svg.createSVGPoint(); pt.x = e.clientX; pt.y = e.clientY;
      return pt.matrixTransform(m.inverse()).x;
    }
    punto.addEventListener("pointerdown", function (e) {
      e.preventDefault();
      punto.setPointerCapture(e.pointerId);
      box.classList.add("is-arrastrando");
      punto.focus({ preventScroll: true });
    });
    punto.addEventListener("pointermove", function (e) { if (punto.hasPointerCapture(e.pointerId)) mueve(xDeRaton(e)); });
    var suelta = function () { box.classList.remove("is-arrastrando"); };
    punto.addEventListener("pointerup", suelta);
    punto.addEventListener("pointercancel", suelta);
    punto.addEventListener("keydown", function (e) {
      var paso = (X1 - X0) / 50, k = e.key;
      if (k === "ArrowRight" || k === "ArrowUp") mueve(x + paso);
      else if (k === "ArrowLeft" || k === "ArrowDown") mueve(x - paso);
      else if (k === "PageUp") mueve(x + paso * 5);
      else if (k === "PageDown") mueve(x - paso * 5);
      else if (k === "Home") mueve(X0);
      else if (k === "End") mueve(X1);
      else if (k === "Escape") { box.classList.remove("is-tocado"); tocado = false; aparta(); return; }
      else return;
      e.preventDefault();
    });
    window.addEventListener("resize", coloca);
    if (escritorio.addEventListener) escritorio.addEventListener("change", coloca);
    box.hidden = false;
    pinta();
    // Aparece cuando la curva ya está dibujada
    trasIntro(function () { setTimeout(function () { box.classList.add("is-listo"); coloca(); }, reduced ? 0 : 2200); });
  }

  /* ---------- Mapa del glosario (glosario.html): los términos como red ----------
     Las conexiones y las posiciones salen de Lactac/Web/mapa_glosario.py, que lee los enlaces que ya hay:
     términos que se enlazan en su definición y fichas o herramientas que enlazan al término. */
  var PILARES_MAPA = { energia: "Energía y motor", adaptacion: "Adaptación", fatiga: "Fatiga y recuperación", combustible: "Combustible" };
  function initMapaGlosario() {
    var gl = $(".glossary"), tools = gl && $(".glossary-tools", gl);
    if (!gl || !tools || !window.fetch) return;
    fetch("/assets/mapa-glosario.json")
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (D) { if (D) safe(function () { montaMapa(gl, tools, D); }, "montaMapa"); })
      .catch(function () {});
  }
  function montaMapa(gl, tools, D) {
    var NS = "http://www.w3.org/2000/svg";
    var term = {}, ficha = {};
    D.terminos.forEach(function (t) { term[t.id] = t; t.vec = []; });
    D.fichas.forEach(function (f) { ficha[f.url] = f; });
    D.enlaces.forEach(function (e) { term[e.a].vec.push(e.b); term[e.b].vec.push(e.a); });
    var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); };
    var mk = function (tag, at) { var el = document.createElementNS(NS, tag); for (var k in at) el.setAttribute(k, at[k]); return el; };

    // El hueco del botón ya lo pone main.js (para que no se mueva nada al llegar); si no está, se crea
    var btn = $(".mapa-btn", tools);
    if (!btn) {
      btn = document.createElement("button");
      btn.type = "button"; btn.className = "term-flip mapa-btn"; btn.textContent = "Ver como mapa";
      tools.insertBefore(btn, tools.children[1] || null);
    }
    btn.classList.remove("is-espera"); btn.disabled = false; btn.removeAttribute("aria-hidden");
    btn.setAttribute("aria-pressed", "false"); btn.setAttribute("aria-controls", "mapa");

    var sec = document.createElement("section");
    sec.className = "mapa"; sec.id = "mapa"; sec.hidden = true;
    sec.setAttribute("aria-label", "Mapa del glosario");
    sec.innerHTML = '<p class="mapa-intro">Cada punto lima es un término; cada cuadrado gris, una ficha o una herramienta que lo usa. Toca un término para ver con qué se relaciona.</p>' +
      '<div class="mapa-cuerpo"><svg class="mapa-svg" viewBox="0 0 1000 760" role="group" aria-label="Red de términos del glosario"></svg>' +
      '<ul class="mapa-lista" aria-label="Términos del glosario"></ul>' +
      '<div class="mapa-info" aria-live="polite"><p class="mapa-vacio">Elige un término.</p></div></div>' +
      '<p class="mapa-nota">Las conexiones salen de los enlaces que ya hay en la web: un término que se cita en la definición de otro, o una ficha o herramienta que lo enlaza. Si dos cosas no se enlazan, aquí no salen unidas.</p>';
    tools.parentNode.insertBefore(sec, tools.nextSibling);
    var svg = $(".mapa-svg", sec), lista = $(".mapa-lista", sec), info = $(".mapa-info", sec);

    var gE = mk("g", { "class": "mapa-aristas", "aria-hidden": "true" }), gF = mk("g", { "class": "mapa-fichas", "aria-hidden": "true" }), gT = mk("g", { "class": "mapa-terminos" });
    svg.appendChild(gE); svg.appendChild(gF); svg.appendChild(gT);
    var aristas = [];
    D.enlaces.forEach(function (e) {
      var a = term[e.a], b = term[e.b];
      var l = mk("line", { x1: a.x, y1: a.y, x2: b.x, y2: b.y, "class": "mapa-tt" });
      gE.appendChild(l); aristas.push({ el: l, a: e.a, b: e.b });
    });
    Object.keys(D.usos).forEach(function (id) {
      D.usos[id].forEach(function (url) {
        var a = term[id], f = ficha[url];
        var l = mk("line", { x1: a.x, y1: a.y, x2: f.x, y2: f.y, "class": "mapa-tf" });
        gE.appendChild(l); aristas.push({ el: l, a: id, b: url });
      });
    });
    D.fichas.forEach(function (f) {
      var r = mk("rect", { x: f.x - 7, y: f.y - 7, width: 14, height: 14, "class": "mapa-f" });
      var tt = mk("title", {}); tt.textContent = f.tipo + ": " + f.titulo; r.appendChild(tt);
      gF.appendChild(r); f.el = r;
    });
    D.terminos.forEach(function (t) {
      var g = mk("g", { "class": "mapa-t", tabindex: "0", role: "button", "aria-pressed": "false", "aria-label": t.nombre, "data-id": t.id });
      // Zona que se puede tocar: el punto y su nombre (más fácil con el dedo)
      var ancho = t.corto.length * 9.4 + 14;
      g.appendChild(mk("rect", { x: t.x - ancho / 2, y: t.y - 34, width: ancho, height: 48, "class": "mapa-hit" }));
      g.appendChild(mk("circle", { cx: t.x, cy: t.y, r: 9 }));
      var tx = mk("text", { x: t.x, y: t.y - 16, "text-anchor": "middle" }); tx.textContent = t.corto;
      g.appendChild(tx);
      gT.appendChild(g); t.el = g;
      var li = document.createElement("li");
      li.innerHTML = '<button type="button" aria-pressed="false">' + esc(t.corto) + "</button>";
      lista.appendChild(li); t.li = $("button", li);
    });

    var sel = null;
    function elige(id, foco) {
      sel = id;
      var t = term[id], fs = D.usos[id] || [];
      var vecinos = {}; vecinos[id] = 1; t.vec.forEach(function (v) { vecinos[v] = 1; }); fs.forEach(function (u) { vecinos[u] = 1; });
      svg.classList.add("hay-sel");
      D.terminos.forEach(function (x) {
        var on = x.id === id, v = !on && !!vecinos[x.id];
        x.el.classList.toggle("is-on", on); x.el.classList.toggle("is-vecino", v);
        x.el.setAttribute("aria-pressed", String(on));
        x.li.classList.toggle("is-on", on); x.li.classList.toggle("is-vecino", v);
        x.li.setAttribute("aria-pressed", String(on));
      });
      D.fichas.forEach(function (f) { f.el.classList.toggle("is-vecino", !!vecinos[f.url]); });
      aristas.forEach(function (a) { a.el.classList.toggle("is-on", a.a === id || a.b === id); });
      var h = '<p class="mapa-pilar">' + esc(PILARES_MAPA[t.pilar] || "") + "</p><h3>" + esc(t.nombre) + "</h3>" +
        '<p><a class="mapa-tarjeta" href="#' + esc(id) + '">Ver su tarjeta</a></p>';
      if (t.vec.length) h += '<p class="mapa-k">Se relaciona con</p><ul class="mapa-rel">' + t.vec.map(function (v) {
        return '<li><button type="button" data-ir="' + esc(v) + '">' + esc(term[v].nombre) + "</button></li>";
      }).join("") + "</ul>";
      if (fs.length) h += '<p class="mapa-k">Sale en</p><ul class="mapa-usos">' + fs.map(function (u) {
        var f = ficha[u]; return '<li><a href="' + esc(u) + '"><span>' + esc(f.tipo) + "</span>" + esc(f.titulo) + "</a></li>";
      }).join("") + "</ul>";
      if (!t.vec.length && !fs.length) h += "<p>Todavía no lo enlaza ninguna ficha, herramienta ni otro término.</p>";
      info.innerHTML = h;
      if (foco) (matchMedia("(min-width: 720px)").matches ? t.el : t.li).focus({ preventScroll: true });
    }
    gT.addEventListener("click", function (e) { var g = e.target.closest(".mapa-t"); if (g) elige(g.getAttribute("data-id")); });
    gT.addEventListener("keydown", function (e) {
      var g = e.target.closest(".mapa-t");
      if (g && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); elige(g.getAttribute("data-id")); }
    });
    lista.addEventListener("click", function (e) {
      var b = e.target.closest("button"); if (!b) return;
      var i = $$("button", lista).indexOf(b); elige(D.terminos[i].id);
      // En el móvil la ficha del término queda debajo de la lista: se baja hasta ella
      info.scrollIntoView({ block: "start", behavior: reduced ? "auto" : "smooth" });
    });
    info.addEventListener("click", function (e) { var b = e.target.closest("[data-ir]"); if (b) elige(b.getAttribute("data-ir"), true); });

    function modo(mapa) {
      btn.setAttribute("aria-pressed", String(mapa));
      btn.textContent = mapa ? "Ver tarjetas" : "Ver como mapa";
      sec.hidden = !mapa;
      gl.classList.toggle("is-mapa", mapa);
      if (mapa && !sel) elige("umbral-de-lactato");
    }
    btn.addEventListener("click", function () { modo(btn.getAttribute("aria-pressed") !== "true"); });
    // «#término» sigue llevando a su tarjeta: si el mapa está abierto, se vuelve a las tarjetas
    window.addEventListener("hashchange", function () {
      var id = decodeURIComponent(location.hash.slice(1));
      if (term[id] && !sec.hidden) { modo(false); var el = document.getElementById(id); if (el) el.scrollIntoView(); }
      else if (id === "mapa") modo(true);
    });
    if (location.hash === "#mapa") modo(true);
  }

  /* ---------- Comparar dos estudios (estudios.html) ----------
     Casilla «Comparar» en cada ficha; con dos, una tabla lado a lado con lo que pone cada ficha.
     Lo que una ficha no tenga sale como «no consta». Enlace: estudios.html?comparar=a,b */
  var FILAS_CMP = ["Quién participó", "Qué se hizo", "Qué salió", "Hasta dónde llega", "Fuente"];
  function initComparar() {
    var fichas = $$("article.study[id], article.study-featured[id]");
    if (fichas.length < 2) return;
    var elegidos = [];
    var barra = document.createElement("div");
    barra.className = "cmp-barra"; barra.hidden = true;
    barra.setAttribute("role", "status");
    barra.innerHTML = '<p class="cmp-estado"></p><button type="button" class="mini-btn cmp-limpia">Quitar</button>';
    document.body.appendChild(barra);
    var dlg = document.createElement("dialog");
    dlg.className = "cmp"; dlg.setAttribute("aria-labelledby", "cmp-titulo");
    dlg.innerHTML = '<div class="cmp-cabeza"><h2 id="cmp-titulo">Comparar dos estudios</h2><div class="cmp-acciones"><button type="button" class="mini-btn cmp-comparte">Compartir la comparación</button><button type="button" class="mini-btn cmp-cierra">Cerrar</button></div></div>' +
      '<p class="cmp-nota">Solo lo que pone la ficha de cada estudio. Si una no lo dice, sale «no consta».</p><div class="cmp-scroll"></div>';
    document.body.appendChild(dlg);
    var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); };
    var ficha = {};
    fichas.forEach(function (f) {
      var h = $("h3", f); if (!h) return;
      var bloques = {};
      $$(".ficha-block", f).forEach(function (b) { var t = $("h4", b); if (t) bloques[t.textContent.trim()] = $$("p", b).map(function (p) { return p.innerHTML; }).join(" "); });
      var meta = $(".ficha-meta", f);
      ficha[f.id] = { id: f.id, titulo: h.textContent.trim(), meta: meta ? meta.textContent.trim() : "", bloques: bloques };
      var lab = document.createElement("label");
      lab.className = "cmp-check";
      lab.innerHTML = '<input type="checkbox" value="' + esc(f.id) + '"> Comparar';
      var donde = $(".study-uses", f) || $(".ficha-text", f) || f;
      if (donde.classList && donde.classList.contains("study-uses")) donde.parentNode.insertBefore(lab, donde.nextSibling); else donde.appendChild(lab);
      ficha[f.id].caja = $("input", lab);
    });
    function pinta() {
      Object.keys(ficha).forEach(function (id) {
        var c = ficha[id].caja; c.checked = elegidos.indexOf(id) > -1;
        c.disabled = elegidos.length >= 2 && !c.checked;
      });
      barra.hidden = !elegidos.length;
      $(".cmp-estado", barra).innerHTML = elegidos.length === 1
        ? "Comparar: <strong>" + esc(ficha[elegidos[0]].titulo) + "</strong>. Marca otro estudio."
        : elegidos.length === 2 ? "Comparando dos estudios." : "";
    }
    function abre() {
      var a = ficha[elegidos[0]], b = ficha[elegidos[1]];
      var celda = function (f, k) { return f.bloques[k] ? f.bloques[k] : '<span class="cmp-nc">no consta</span>'; };
      var html = '<table class="cmp-tabla"><thead><tr><td></td>' + [a, b].map(function (f) {
        return '<th scope="col"><span class="cmp-meta">' + esc(f.meta) + '</span><a href="#' + esc(f.id) + '">' + esc(f.titulo) + "</a></th>";
      }).join("") + "</tr></thead><tbody>" + FILAS_CMP.map(function (k) {
        return '<tr><th scope="row">' + esc(k) + "</th><td>" + celda(a, k) + "</td><td>" + celda(b, k) + "</td></tr>";
      }).join("") + "</tbody></table>";
      $(".cmp-scroll", dlg).innerHTML = html;
      var u = new URL(location.href); u.searchParams.set("comparar", elegidos.join(",")); u.hash = "";
      history.replaceState(null, "", u.pathname + u.search);
      if (!dlg.open) dlg.showModal();
      $(".cmp-cierra", dlg).focus();
    }
    function cambia(id, on) {
      var i = elegidos.indexOf(id);
      if (on && i < 0 && elegidos.length < 2) elegidos.push(id);
      if (!on && i > -1) elegidos.splice(i, 1);
      pinta();
      if (elegidos.length === 2) abre();
    }
    document.addEventListener("change", function (e) {
      var c = e.target.closest && e.target.closest(".cmp-check input"); if (c) cambia(c.value, c.checked);
    });
    function limpia() {
      elegidos = []; pinta();
      var u = new URL(location.href); u.searchParams.delete("comparar");
      history.replaceState(null, "", u.pathname + u.search + u.hash);
    }
    $(".cmp-limpia", barra).addEventListener("click", limpia);
    $(".cmp-cierra", dlg).addEventListener("click", function () { dlg.close(); });
    dlg.addEventListener("click", function (e) { if (e.target === dlg) dlg.close(); });
    // Al cerrar, se quita la segunda para poder elegir otra
    dlg.addEventListener("close", function () {
      var ult = elegidos[1];
      var u = new URL(location.href); u.searchParams.delete("comparar"); history.replaceState(null, "", u.pathname + u.search + u.hash);
      if (ult) { cambia(ult, false); ficha[ult].caja.focus({ preventScroll: true }); }
    });
    // Enlace a un estudio desde la tabla: se cierra y se va a su ficha
    dlg.addEventListener("click", function (e) { var a = e.target.closest('a[href^="#"]'); if (a) dlg.close(); });
    $(".cmp-comparte", dlg).addEventListener("click", function () {
      compartir(this, { title: "Comparar estudios: Lactac", url: location.origin + location.pathname + "?comparar=" + elegidos.join(",") });
    });
    var q = new URLSearchParams(location.search).get("comparar");
    if (q) {
      var ids = q.split(",").filter(function (id) { return ficha[id]; }).slice(0, 2);
      ids.forEach(function (id) { cambia(id, true); });
    }
  }


  safe(initHyrox, "initHyrox");
  safe(initCurvaLactato, "initCurvaLactato");
  safe(initMapaGlosario, "initMapaGlosario");
  safe(initComparar, "initComparar");
})();
