/* Intro de carga de Lactac.
   Cuándo sale (lo decide el script del <head> con la clase html.lac-intro):
   - en el navegador, la primera vez que se abre la web en cada pestaña (sessionStorage);
   - en la app de la pantalla de inicio (display-mode: standalone), al abrirla o volver a ella
     tras más de 30 min sin usarla (hora en localStorage «lac-intro-t»; aquí se mira también
     al reanudarla con pageshow/visibilitychange, porque la app no recarga la página).
   Dura unos 2 s:
   1) las letras de LACTAC se dibujan a trazo y la curva lima se traza como una gráfica,
   2) el punto del umbral aparece cuando la curva llega a él,
   3) las letras se rellenan, 4) se espera a que la página haya cargado (con tope) y todo se funde.
   Con «reducir movimiento» sale la versión quieta (html.lac-intro-quieto): el logo ya dibujado,
   sin trazos ni movimiento, que solo se funde (menos de 1 s). Un clic, toque o tecla lo salta.
   La decisión de mostrarlo la toma el script del <head> (clase html.lac-intro), que también
   lo quita a los 4,5 s por si este archivo no llegara a cargar. Al empezar a fundirse lanza «lac-intro-fin» (main.js y lac.js lo esperan). */
(function () {
  "use strict";
  var root = document.documentElement;

  var NS = "http://www.w3.org/2000/svg";
  var WORD = "M87.3 -688H348.1V-176H764.6V0H87.3ZM1428.4 0 1394.1 -97H1109.8L1075.5 0H808.9L1105 -688H1408.3L1704.5 0ZM1164 -251H1339.9L1254.9 -496H1250.2ZM2590 -405H2341.1Q2341.1 -465 2303.9 -500Q2266.7 -535 2198.3 -535Q2119.2 -535 2082 -493Q2044.9 -451 2044.9 -376V-312Q2044.9 -238 2082 -195.5Q2119.2 -153 2195.9 -153Q2271.4 -153 2310.4 -186Q2349.3 -219 2349.3 -279H2590Q2590 -138 2488 -63Q2385.9 12 2199.5 12Q1991.8 12 1885 -78Q1778.2 -168 1778.2 -344Q1778.2 -520 1885 -610Q1991.8 -700 2199.5 -700Q2380 -700 2485 -623.5Q2590 -547 2590 -405ZM3207.7 -512V0H2947V-512H2680.3V-688H3473.2V-512ZM4146.4 0 4112.2 -97H3827.8L3793.6 0H3526.9L3823.1 -688H4126.3L4422.5 0ZM3882.1 -251H4057.9L3972.9 -496H3968.2ZM5308.1 -405H5059.1Q5059.1 -465 5021.9 -500Q4984.8 -535 4916.3 -535Q4837.3 -535 4800.1 -493Q4762.9 -451 4762.9 -376V-312Q4762.9 -238 4800.1 -195.5Q4837.3 -153 4914 -153Q4989.5 -153 5028.4 -186Q5067.4 -219 5067.4 -279H5308.1Q5308.1 -138 5206 -63Q5103.9 12 4917.5 12Q4709.8 12 4603 -78Q4496.2 -168 4496.2 -344Q4496.2 -520 4603 -610Q4709.8 -700 4917.5 -700Q5098 -700 5203.1 -623.5Q5308.1 -547 5308.1 -405Z";
  var CURVE = "M8 128 L250 122 C330 118 380 100 430 64 S520 10 552 8";

  // Tiempos (ms)
  var LENTO = {
    letra: 900,      // lo que tarda en dibujarse cada letra
    pasoLetra: 85,   // desfase entre letras
    curvaIni: 250, curva: 1100,
    rellenoIni: 1050, relleno: 400,
    minimo: 1750,    // antes de esto no se va aunque la página ya esté cargada
    maximo: 2900,    // a partir de aquí se va aunque no haya acabado de cargar
    salida: 450
  };
  // Versión quieta («reducir movimiento»): todo dibujado desde el principio y solo un fundido
  var QUIETO = { letra: 1, pasoLetra: 0, curvaIni: -2, curva: 1, rellenoIni: -2, relleno: 1, minimo: 700, maximo: 1400, salida: 300 };
  var APP_MIN = 30 * 60 * 1000; // en la app, minutos sin usarla para que vuelva a salir
  var esApp = function () { try { return matchMedia("(display-mode: standalone)").matches || navigator.standalone === true; } catch (_) { return false; } };
  var quietoPref = function () { try { return matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (_) { return false; } };
  var marca = function () { try { localStorage.setItem("lac-intro-t", String(Date.now())); } catch (_) {} };
  var enMarcha = false;
  var ease = function (v) { v = v < 0 ? 0 : v > 1 ? 1 : v; return 0.5 - 0.5 * Math.cos(Math.PI * v); };

  function el(tag, attrs, parent) {
    var n = document.createElementNS(NS, tag);
    for (var k in attrs) n.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(n);
    return n;
  }

  function play(quieto) {
  if (enMarcha) return;
  enMarcha = true;
  var T = quieto ? QUIETO : LENTO;
  root.classList.add("lac-intro");
  // ---- Montaje ----
  var overlay = document.createElement("div");
  overlay.className = "lac-intro-overlay";
  overlay.setAttribute("aria-hidden", "true");
  var svg = el("svg", { viewBox: "180 120 5420 2240", focusable: "false" }, overlay);

  // Letras: un trazo por subtrazado (cada letra y los huecos de las A)
  var partes = WORD.match(/M[^M]*/g);
  var gTrazo = el("g", { transform: "translate(220 908)", fill: "none", stroke: "#F3F3EE", "stroke-width": "16", "stroke-linejoin": "round", "stroke-linecap": "round" }, svg);
  var trazos = partes.map(function (d) { return el("path", { d: d }, gTrazo); });
  var relleno = el("path", { d: WORD, transform: "translate(220 908)", fill: "#F3F3EE", opacity: "0" }, svg);

  // Curva lima y punto del umbral
  var curva = el("path", { d: CURVE, transform: "translate(251.5 982.3) scale(9.4609)", fill: "none", stroke: "#C8FF00", "stroke-width": "12.5", "stroke-linecap": "round" }, svg);
  var punto = el("circle", { cx: "3260.1", cy: "2089.2", r: "147.6", fill: "#0A0A0A", stroke: "#C8FF00", "stroke-width": "71", opacity: "0" }, svg);

  (document.body || root).appendChild(overlay);

  // Longitudes para el dibujo a trazo
  var lens = trazos.map(function (p) { var L = p.getTotalLength(); p.style.strokeDasharray = L; p.style.strokeDashoffset = L; return L; });
  var Lc = curva.getTotalLength();
  curva.style.strokeDasharray = Lc;
  curva.style.strokeDashoffset = Lc;
  // En qué punto de la curva está el umbral (x local ≈ 318)
  var fPunto = 0.6;
  for (var i = 0; i <= 60; i++) { if (curva.getPointAtLength(Lc * i / 60).x >= 318) { fPunto = i / 60; break; } }
  // Qué letra es cada subtrazado: el hueco de una A empieza más a la izquierda que su contorno
  // y va con ella; cualquier subtrazado que empiece más a la derecha es una letra nueva
  var letraDe = [], n = -1, xPrev = -Infinity;
  partes.forEach(function (d) {
    var x0 = parseFloat(d.slice(1));
    if (x0 > xPrev) n++;
    xPrev = x0;
    letraDe.push(n);
  });

  try { sessionStorage.setItem("lac-intro", "1"); } catch (_) {}
  if (esApp()) marca();

  // ---- Reloj: un solo requestAnimationFrame; si la pestaña se oculta no corre el tiempo ----
  var t = 0, antes = null, raf = 0, saliendo = -1, cargada = document.readyState === "complete", hecho = false;
  window.addEventListener("load", function () { cargada = true; });

  function frame(ahora) {
    if (antes !== null) t += Math.min(ahora - antes, 120); // tope por si el móvil va lento o la pestaña estuvo oculta
    antes = ahora;

    trazos.forEach(function (p, k) {
      var ini = letraDe[k] * T.pasoLetra;
      var pl = ease((t - ini) / T.letra);
      p.style.strokeDashoffset = lens[k] * (1 - pl);
      p.style.opacity = pl > 0 ? 1 : 0; // sin esto el remate redondeado deja un punto antes de empezar
    });
    var pc = ease((t - T.curvaIni) / T.curva);
    curva.style.strokeDashoffset = Lc * (1 - pc);
    curva.style.opacity = pc > 0 ? 1 : 0;
    if (pc >= fPunto) punto.setAttribute("opacity", "1");
    var pr = ease((t - T.rellenoIni) / T.relleno);
    relleno.setAttribute("opacity", pr);
    gTrazo.setAttribute("opacity", 1 - pr);

    if (saliendo < 0 && t >= T.minimo && (cargada || t >= T.maximo)) saliendo = t;
    if (saliendo >= 0) {
      var ps = ease((t - saliendo) / T.salida);
      overlay.style.opacity = 1 - ps;
      if (ps > 0) suelta(); // la web aparece (y empieza a animarse) debajo mientras el logo se funde
      if (ps >= 1) return fin();
    }
    raf = requestAnimationFrame(frame);
  }

  function saltar() { if (saliendo < 0) { saliendo = t; t = Math.max(t, T.rellenoIni + T.relleno); } }

  var soltada = false;
  function suelta() {
    if (soltada) return;
    soltada = true;
    root.classList.remove("lac-intro", "lac-intro-quieto");
    document.dispatchEvent(new Event("lac-intro-fin"));
  }

  function fin() {
    if (hecho) return;
    hecho = true;
    cancelAnimationFrame(raf);
    ["pointerdown", "keydown"].forEach(function (ev) { window.removeEventListener(ev, saltar, true); });
    suelta();
    if (obs) obs.disconnect();
    if (overlay.parentNode) overlay.parentNode.removeChild(overlay);
    enMarcha = false;
  }

  ["pointerdown", "keydown"].forEach(function (ev) { window.addEventListener(ev, saltar, true); });
  // Red de seguridad por si el navegador congela el bucle
  setTimeout(fin, 6000);
  // Si el script del <head> lo quitó por tiempo, acabamos también
  var obs = window.MutationObserver ? new MutationObserver(function () { if (!root.classList.contains("lac-intro") && !soltada) fin(); }) : null;
  if (obs) obs.observe(root, { attributes: true, attributeFilter: ["class"] });
  raf = requestAnimationFrame(frame);
  }

  // Primera carga: lo decidió el script del <head>
  if (root.classList.contains("lac-intro")) play(root.classList.contains("lac-intro-quieto"));

  // App de la pantalla de inicio: al volver a ella tras más de APP_MIN sin usarla, sale otra vez
  function alVolver() {
    if (!esApp() || enMarcha) return;
    var t0 = 0;
    try { t0 = +localStorage.getItem("lac-intro-t") || 0; } catch (_) {}
    if (Date.now() - t0 > APP_MIN) {
      if (quietoPref()) root.classList.add("lac-intro-quieto");
      play(quietoPref());
    } else marca();
  }
  document.addEventListener("visibilitychange", function () { if (document.visibilityState === "hidden") { if (esApp()) marca(); } else alVolver(); });
  window.addEventListener("pagehide", function () { if (esApp()) marca(); });
  window.addEventListener("pageshow", function (e) { if (e.persisted) alVolver(); });
})();
