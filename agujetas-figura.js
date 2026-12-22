// Figura de agujetas: cuánto baja el dolor muscular (DOMS) con cada técnica.
// Arrastra el umbral: se marcan las técnicas cuyo efecto llega a ese nivel.
// Cifras: Dupuy et al., 2018, Front Physiol 9:403 (tabla de DOMS, SMD con IC 95 %).
(function () {
  var DATOS = [
    { nombre: "Masaje", smd: -2.26, lo: -3.05, hi: -1.47 },
    { nombre: "Compresión", smd: -0.92, lo: -1.34, hi: -0.50 },
    { nombre: "Recuperación activa", smd: -0.94, lo: -1.61, hi: -0.28 },
    { nombre: "Crioterapia", smd: -0.53, lo: -1.04, hi: -0.03 },
    { nombre: "Inmersión en agua", smd: -0.47, lo: -0.77, hi: -0.18 },
    { nombre: "Estiramientos", smd: 0.15, lo: 0.00, hi: 0.29 }
  ];
  var MIN = -3.2, MAX = 0.6, W = 640, FILA = 56, PAD = 24, IZQ = 40;
  function x(v) { return IZQ + (v - MIN) / (MAX - MIN) * (W - IZQ - PAD); }
  function svgEl(tag, attrs, txt) {
    var e = document.createElementNS("http://www.w3.org/2000/svg", tag);
    Object.keys(attrs).forEach(function (k) { e.setAttribute(k, attrs[k]); });
    if (txt) e.textContent = txt;
    return e;
  }
  function init() {
    var host = document.getElementById("agu-fig");
    if (!host) return;
    var svg = svgEl("svg", { viewBox: "0 0 " + W + " " + (FILA * DATOS.length + 70), role: "img", "aria-labelledby": "agu-fig-t" });
    var ejeY = FILA * DATOS.length + 10;
    // Escala: 0, −1, −2, −3 SMD
    [0, -1, -2, -3].forEach(function (v) {
      svg.appendChild(svgEl("line", { x1: x(v), x2: x(v), y1: 0, y2: ejeY, class: "agu-grid" }));
      svg.appendChild(svgEl("text", { x: x(v), y: ejeY + 22, "text-anchor": "middle", class: "agu-eje" }, v === 0 ? "0" : String(v)));
    });
    var linea = svgEl("line", { x1: 0, x2: 0, y1: 0, y2: ejeY, class: "agu-umbral" });
    svg.appendChild(linea);
    var filas = DATOS.map(function (d, i) {
      var g = svgEl("g", { class: "agu-fila", "data-i": i });
      var y = i * FILA + 18;
      g.appendChild(svgEl("text", { x: IZQ, y: y - 4, class: "agu-nombre" }, d.nombre + " (" + d.smd.toFixed(2).replace("-", "−") + ")"));
      g.appendChild(svgEl("rect", { x: Math.min(x(0), x(d.smd)), y: y + 4, width: Math.abs(x(d.smd) - x(0)), height: 14, class: "agu-barra" }));
      g.appendChild(svgEl("line", { x1: x(d.lo), x2: x(d.hi), y1: y + 11, y2: y + 11, class: "agu-ic" }));
      svg.appendChild(g);
      return g;
    });
    host.appendChild(svg);
    var rango = document.getElementById("agu-umbral");
    var lectura = document.getElementById("agu-lectura");
    function actualiza() {
      var t = parseFloat(rango.value);
      linea.setAttribute("x1", x(t)); linea.setAttribute("x2", x(t));
      var llegan = [];
      DATOS.forEach(function (d, i) {
        var llega = d.smd <= t;
        filas[i].classList.toggle("is-llega", llega);
        if (llega) llegan.push(d.nombre.toLowerCase());
      });
      lectura.textContent = llegan.length
        ? "Con un efecto de al menos " + t.toFixed(2).replace("-", "−") + ": " + llegan.join(", ") + "."
        : "Con un efecto de al menos " + t.toFixed(2).replace("-", "−") + " no llega ninguna técnica.";
    }
    rango.addEventListener("input", actualiza);
    actualiza();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
