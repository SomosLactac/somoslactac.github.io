/* Lactac: tu progreso. Guarda solo en este navegador (localStorage «lac-progreso»): los estudios y términos
   que has visto o guardado, los días que entras, las páginas que visitas y los logros. Sin cuentas y sin enviar nada.
   Otras zonas avisan de un logro con:
   window.dispatchEvent(new CustomEvent("lactac:logro", { detail: { id: "quiz-perfecto", tipo: "quiz", titulo: "Quiz perfecto" } }))
   («titulo» es opcional; si no está, se muestra el id.) */
(function () {
  "use strict";
  var KEY = "lac-progreso";
  var v = (document.currentScript && document.currentScript.src.split("?")[1]) || "";
  var reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };

  var css = document.createElement("link");
  css.rel = "stylesheet"; css.href = "/progreso.css" + (v ? "?" + v : "");
  document.head.appendChild(css);

  /* ---------- Estado ---------- */
  function vacio() {
    return { est: [], ter: [], gu: { est: [], ter: [] }, pag: [], dias: [], logros: {}, tot: { est: 0, ter: 0 } };
  }
  var S = vacio();
  try {
    var g = JSON.parse(localStorage.getItem(KEY) || "null");
    if (g && typeof g === "object") Object.keys(S).forEach(function (k) { if (g[k] !== undefined) S[k] = g[k]; });
  } catch (_) {}
  function guarda() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (_) {} }
  function dia(d) {
    return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  }
  // Racha: días seguidos que has entrado, contando desde hoy (o desde ayer si hoy aún no has entrado)
  function racha() {
    var set = {}, d = new Date(), n = 0;
    S.dias.forEach(function (x) { set[x] = true; });
    if (!set[dia(d)]) d.setDate(d.getDate() - 1);
    while (set[dia(d)]) { n++; d.setDate(d.getDate() - 1); }
    return n;
  }

  /* ---------- Logros propios de la web ---------- */
  var LOGROS = [
    { id: "primera-visita", t: "Primera visita", d: "Entraste en Lactac.", ok: function () { return true; } },
    { id: "explorador", t: "Explorador", d: "Has visto 5 páginas distintas.", ok: function () { return S.pag.length >= 5; } },
    { id: "estudio-1", t: "Primer estudio", d: "Has visto una ficha de Estudios.", ok: function () { return S.est.length >= 1; } },
    { id: "estudios-10", t: "Diez estudios", d: "Has visto 10 fichas de Estudios.", ok: function () { return S.est.length >= 10; } },
    { id: "estudios-todos", t: "Biblioteca completa", d: "Has visto todas las fichas de Estudios.", ok: function () { return S.tot.est > 0 && S.est.length >= S.tot.est; } },
    { id: "termino-1", t: "Primer término", d: "Has visto un término del glosario.", ok: function () { return S.ter.length >= 1; } },
    { id: "glosario-completo", t: "Glosario completo", d: "Has visto todos los términos del glosario.", ok: function () { return S.tot.ter > 0 && S.ter.length >= S.tot.ter; } },
    { id: "coleccionista", t: "Coleccionista", d: "Has guardado 3 cosas.", ok: function () { return S.gu.est.length + S.gu.ter.length >= 3; } },
    { id: "racha-3", t: "Tres días seguidos", d: "Has entrado 3 días seguidos.", ok: function () { return racha() >= 3; } },
    { id: "racha-7", t: "Una semana seguida", d: "Has entrado 7 días seguidos.", ok: function () { return racha() >= 7; } }
  ];

  var cola = [], listo = false;
  function titulo(id) {
    var b = LOGROS.filter(function (l) { return l.id === id; })[0];
    if (b) return b.t;
    var x = S.logros[id];
    return (x && x.t) || id.replace(/-/g, " ").replace(/^\w/, function (c) { return c.toUpperCase(); });
  }
  function comprueba() {
    LOGROS.forEach(function (l) {
      if (!S.logros[l.id] && l.ok()) { S.logros[l.id] = { f: Date.now(), tipo: "web" }; cola.push(l.id); }
    });
    guarda(); pintaFab(); muestraCola();
  }

  /* ---------- Aviso de logro (arriba, sin tapar la navegación) ---------- */
  var toast = null, ocupado = false;
  function muestraCola() {
    if (!listo || ocupado || !cola.length) return;
    ocupado = true;
    var id = cola.shift();
    if (!toast) {
      toast = document.createElement("div");
      toast.className = "pg-toast";
      toast.setAttribute("role", "status");
      document.body.appendChild(toast);
    }
    toast.textContent = "";
    var a = document.createElement("strong"); a.textContent = "Logro desbloqueado";
    var b = document.createElement("span"); b.textContent = titulo(id);
    toast.appendChild(a); toast.appendChild(b);
    toast.classList.add("is-on");
    setTimeout(function () {
      toast.classList.remove("is-on");
      setTimeout(function () { ocupado = false; muestraCola(); }, reduced ? 0 : 350);
    }, 3200);
  }

  /* ---------- Botón «Tu progreso» (abajo a la izquierda) ---------- */
  var fab = null;
  function pintaFab() {
    if (!fab) {
      fab = document.createElement("button");
      fab.type = "button";
      fab.className = "pg-fab";
      fab.addEventListener("click", abrePanel);
      document.body.appendChild(fab);
    }
    var n = Object.keys(S.logros).length;
    var antes = fab.getAttribute("data-n");
    fab.textContent = "Tu progreso";
    var num = document.createElement("span"); num.className = "pg-n"; num.textContent = String(n);
    fab.appendChild(num);
    fab.setAttribute("data-n", String(n));
    // El contador rebota cuando sube (no con «reducir movimiento»)
    if (antes !== null && +antes < n && !reduced) { num.classList.add("is-bump"); }
    fab.setAttribute("aria-label", "Tu progreso: " + n + " logros");
  }

  /* ---------- Panel «Tu progreso» (dialog nativo) ---------- */
  var panel = null;
  function creaPanel() {
    panel = document.createElement("dialog");
    panel.className = "pg-panel";
    panel.setAttribute("aria-labelledby", "pg-titulo");
    var h = document.createElement("h2"); h.id = "pg-titulo"; h.textContent = "Tu progreso";
    var p = document.createElement("p"); p.className = "pg-nota";
    p.textContent = "Solo se guarda en este navegador. No hay cuentas y no sale de tu dispositivo.";
    var body = document.createElement("div"); body.className = "pg-body";
    var acc = document.createElement("div"); acc.className = "pg-acciones";
    var cierra = document.createElement("button"); cierra.type = "button"; cierra.className = "btn btn-ghost"; cierra.textContent = "Cerrar";
    cierra.addEventListener("click", function () { panel.close(); });
    var borra = document.createElement("button"); borra.type = "button"; borra.className = "pg-borra"; borra.textContent = "Borrar mi progreso";
    var pulsado = false;
    borra.addEventListener("click", function () {
      if (!pulsado) { pulsado = true; borra.textContent = "Pulsa otra vez para borrar"; borra.classList.add("is-ask"); return; }
      try { localStorage.removeItem(KEY); } catch (_) {}
      location.reload();
    });
    acc.appendChild(cierra); acc.appendChild(borra);
    panel.appendChild(h); panel.appendChild(p); panel.appendChild(body); panel.appendChild(acc);
    panel.addEventListener("close", function () { pulsado = false; borra.textContent = "Borrar mi progreso"; borra.classList.remove("is-ask"); });
    document.body.appendChild(panel);
  }
  function pintaPanel() {
    var body = $(".pg-body", panel);
    body.textContent = "";
    var r = racha();
    var stats = [
      ["Estudios vistos", S.est.length + (S.tot.est ? " de " + S.tot.est : "")],
      ["Términos vistos", S.ter.length + (S.tot.ter ? " de " + S.tot.ter : "")],
      ["Guardados", String(S.gu.est.length + S.gu.ter.length)],
      ["Días seguidos", r + (r === 1 ? " día" : " días")],
      ["Páginas", String(S.pag.length)]
    ];
    var dl = document.createElement("dl"); dl.className = "pg-stats";
    stats.forEach(function (s) {
      var cel = document.createElement("div");
      var dt = document.createElement("dt"); dt.textContent = s[0];
      var dd = document.createElement("dd"); dd.textContent = s[1];
      cel.appendChild(dt); cel.appendChild(dd); dl.appendChild(cel);
    });
    body.appendChild(dl);

    // Barras de avance y siguiente logro: lo que te falta por ver, en una línea
    [["Estudios", S.est.length, S.tot.est], ["Términos", S.ter.length, S.tot.ter]].forEach(function (x) {
      if (!x[2]) return;
      var row = document.createElement("div"); row.className = "pg-avance";
      var t = document.createElement("span"); t.textContent = x[0] + " · " + x[1] + " de " + x[2];
      var track = document.createElement("div"); track.className = "pg-track";
      var fill = document.createElement("i"); fill.style.width = Math.min(100, Math.round(100 * x[1] / x[2])) + "%";
      track.appendChild(fill); row.appendChild(t); row.appendChild(track); body.appendChild(row);
    });
    var sig = LOGROS.filter(function (l) { return !S.logros[l.id]; })[0];
    if (sig) {
      var nx = document.createElement("p"); nx.className = "pg-siguiente";
      nx.textContent = "Siguiente logro: " + sig.t + ". " + sig.d;
      body.appendChild(nx);
    }

    var h3 = document.createElement("h3"); h3.textContent = "Logros"; body.appendChild(h3);
    var ids = LOGROS.map(function (l) { return l.id; });
    Object.keys(S.logros).forEach(function (id) { if (ids.indexOf(id) < 0) ids.push(id); });
    var ul = document.createElement("ul"); ul.className = "pg-logros";
    ids.forEach(function (id) {
      var b = LOGROS.filter(function (l) { return l.id === id; })[0];
      var on = !!S.logros[id];
      var li = document.createElement("li"); li.className = on ? "is-on" : "is-off";
      var ck = document.createElement("span"); ck.className = "pg-ck"; ck.setAttribute("aria-hidden", "true"); ck.textContent = on ? "✓" : "○";
      var tx = document.createElement("span");
      var strong = document.createElement("strong"); strong.textContent = titulo(id);
      var small = document.createElement("small"); small.textContent = b ? (on ? b.d : "Pendiente: " + b.d.charAt(0).toLowerCase() + b.d.slice(1)) : (on ? "Conseguido" : "");
      tx.appendChild(strong); tx.appendChild(document.createElement("br")); tx.appendChild(small);
      li.appendChild(ck); li.appendChild(tx); ul.appendChild(li);
    });
    body.appendChild(ul);
  }
  function abrePanel() {
    if (!panel) creaPanel();
    pintaPanel();
    if (panel.showModal) panel.showModal(); else panel.setAttribute("open", "");
  }

  /* ---------- Estudios y términos: se marcan como vistos al estar en pantalla 1,5 s ---------- */
  function marca(kind, id) {
    var lista = kind === "est" ? S.est : S.ter;
    if (lista.indexOf(id) >= 0) return;
    lista.push(id);
    comprueba();
  }
  function observa(sel, kind) {
    var els = $$(sel);
    if (!els.length || !("IntersectionObserver" in window)) return;
    var timers = {};
    var io = new IntersectionObserver(function (entradas) {
      entradas.forEach(function (e) {
        var id = e.target.id;
        if (e.isIntersecting) {
          if (!timers[id]) timers[id] = setTimeout(function () { delete timers[id]; marca(kind, id); io.unobserve(e.target); }, 1500);
        } else if (timers[id]) { clearTimeout(timers[id]); delete timers[id]; }
      });
    }, { threshold: [0.25] });
    els.forEach(function (el) { if ((kind === "est" ? S.est : S.ter).indexOf(el.id) < 0) io.observe(el); });
  }

  /* ---------- Botón «Guardar»: una estrella discreta dentro de la tarjeta, en la esquina ---------- */
  function botonGuardar(el, kind) {
    var b = document.createElement("button");
    b.type = "button"; b.className = "pg-save";
    var h = $("h2, h3", el);
    var nombre = h ? h.textContent.trim() : el.id;
    var est = document.createElement("span"); est.setAttribute("aria-hidden", "true");
    b.appendChild(est);
    function pinta() {
      var on = S.gu[kind].indexOf(el.id) >= 0;
      b.setAttribute("aria-pressed", on ? "true" : "false");
      b.setAttribute("aria-label", (on ? "Quitar de guardados «" : "Guardar «") + nombre + "»");
      b.title = on ? "Guardado: pulsa para quitarlo" : "Guardar";
      est.textContent = on ? "★" : "☆";
    }
    b.addEventListener("click", function () {
      var arr = S.gu[kind], i = arr.indexOf(el.id);
      if (i >= 0) arr.splice(i, 1); else arr.push(el.id);
      pinta(); comprueba();
    });
    pinta();
    return b;
  }

  /* ---------- Arranque ---------- */
  window.addEventListener("lactac:logro", function (e) {
    var d = e && e.detail;
    if (!d || typeof d.id !== "string" || !d.id || d.id.length > 60 || S.logros[d.id]) return;
    S.logros[d.id] = { f: Date.now(), tipo: String(d.tipo || "").slice(0, 30), t: String(d.titulo || "").slice(0, 80) };
    cola.push(d.id);
    guarda(); pintaFab(); muestraCola();
  });

  function init() {
    var p = location.pathname.replace(/index\.html$/, "").replace(/\.html$/, "") || "/";
    if (S.pag.indexOf(p) < 0) S.pag.push(p);
    var hoy = dia(new Date());
    if (S.dias.indexOf(hoy) < 0) S.dias.push(hoy);
    S.dias = S.dias.slice(-400);
    var ne = $$(".study").length, nt = $$(".term").length;
    if (ne) S.tot.est = ne;
    if (nt) S.tot.ter = nt;

    $$(".study, .term").forEach(function (el) {
      if (!el.id || $(".pg-save", el)) return;
      el.classList.add("pg-host");
      el.insertBefore(botonGuardar(el, el.classList.contains("term") ? "ter" : "est"), el.firstChild);
    });
    observa(".study", "est");
    observa(".term", "ter");
    guarda();
    comprueba();
    setTimeout(function () { listo = true; muestraCola(); }, 2500); // después del intro de carga
  }
  init();
})();
