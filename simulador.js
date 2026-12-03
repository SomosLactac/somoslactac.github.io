/* Simulador de ejercicios de Lactac (herramientas.html#simulador).
   Modelo estático en 2D, visto de lado: en cada instante se calcula como si estuvieras quieto en esa postura.

   Datos del cuerpo: de Leva (1996), tabla 4, valores para hombres (1,741 m de estatura media):
     longitud (mm), masa (% del peso corporal) y centro de masas (% de la longitud desde el extremo de origen).
   Lo que NO sale de una fuente se marca como «supuesto» y se explica en la página (altura del tobillo,
   posición de la barra, agarre, reparto de los brazos).

   Ningún dato se guarda ni se envía. */
(function () {
  "use strict";

  var root = document.getElementById("simulador");
  if (!root) return;
  var $ = function (s) { return root.querySelector(s); };
  var G = 9.81;

  /* ---------- Cuerpo (de Leva, 1996, tabla 4, hombres) ---------- */
  var SEG = {
    muslo: { L: 422.2, m: 0.1416, cm: 0.4095 },      // cadera → rodilla
    pierna: { L: 440.3, m: 0.0433, cm: 0.4395 },     // rodilla → tobillo
    pie: { L: 258.1, m: 0.0137, cm: 0.4415 },        // talón → punta
    tronco: { L: 515.5, m: 0.4346 },                 // centro de los hombros → centro de las caderas
    // El tronco en tres partes, con sus extremos (desde la cadera hacia arriba): ombligo a 145,7 mm,
    // xifoides a 361,2 mm y suprasternal a 531,9 mm.
    troncoBajo: { m: 0.1117, d: 145.7 * (1 - 0.6115) },
    troncoMedio: { m: 0.1633, d: 145.7 + 215.5 * (1 - 0.4502) },
    troncoAlto: { m: 0.1596, d: 361.2 + 170.7 * (1 - 0.2999) },
    cabeza: { m: 0.0694 },
    brazo: { L: 281.7, m: 0.0271, cm: 0.5772 },
    antebrazo: { L: 268.9, m: 0.0162, cm: 0.4574 },
    mano: { L: 86.2, m: 0.0061, cm: 0.79 }
  };
  var ESTATURA = 1741;
  var TOBILLO_Y = 70;            // supuesto: altura del centro del tobillo
  var TALON_X = -57;             // supuesto: el tobillo queda a un 22 % del pie desde el talón
  var OMBLIGO = 145.7;           // de la cadera al ombligo (de Leva, 1996)
  // Cabeza: el vértice queda a la estatura; su centro de masas, a 121,5 mm del vértice (de Leva, 1996).
  var CABEZA_D = ESTATURA - TOBILLO_Y - SEG.pierna.L - SEG.muslo.L - 121.5;
  var AGARRE = 600;              // supuesto: del hombro al centro de la barra con el brazo estirado
  var HOMBRO_DELANTE = 80;       // supuesto: en el peso muerto, abajo, los hombros van 8 cm por delante de la barra
  var DISCO = 225;               // radio de un disco olímpico de 45 cm
  var CUNA_H = 25, CUNA_BASE = 180; // cuña de 2,5 cm bajo el talón; supuesto: 18 cm del talón a la base de los dedos
  var ARRIBA = 540;              // supuesto: en la sentadilla overhead, del hombro a la barra con los brazos estirados hacia arriba (agarre ancho)
  // Hip thrust (supuestos): banco de 40 cm; la espalda queda a 10 cm del eje del tronco; el borde del banco toca
  // la espalda a 38 cm de la cadera (a la altura de las escápulas) y la barra va sobre la pelvis, 13 cm por delante.
  var BANCO_H = 400, ESPALDA = 100, CONTACTO = 380, BARRA_CADERA = 130;

  var BARRA = {                  // supuesto: dónde va la carga respecto al hombro (a lo largo del tronco, hacia delante)
    alta: { u: 50, n: -45, txt: "Barra alta" },
    baja: { u: -20, n: -70, txt: "Barra baja" },
    frontal: { u: 20, n: 95, txt: "Frontal" },
    copa: { u: -170, n: 210, txt: "Copa (goblet)" }
  };
  var TOBILLO = { normal: 32, limitado: 24 }; // Dill et al., 2014: dorsiflexión en la sentadilla (media de cada grupo)
  var FEMUR = { corto: 0.9, normal: 1, largo: 1.1 }; // ejemplo: un 10 % más corto o más largo que la media

  var deg = Math.PI / 180;
  function v(x, y) { return { x: x, y: y }; }
  function add(a, b, k) { k = k == null ? 1 : k; return v(a.x + b.x * k, a.y + b.y * k); }
  function dir(a) { return v(Math.sin(a * deg), Math.cos(a * deg)); }   // ángulo desde la vertical, positivo hacia delante
  function lerp(a, b, t) { return v(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t); }

  /* ---------- Estado ---------- */
  var S = {
    ej: "sentadilla", barra: "alta", carga: 60, peso: 75, femur: "normal", tobillo: "normal",
    cuna: false, estilo: 50, rodilla: 20, apoyo: 45, pies: 50, prof: 70, play: false
  };

  /* ---------- Postura ----------
     Ángulos desde la vertical: a = tibia (hacia delante), b = muslo (hacia atrás), g = tronco (hacia delante).
     Cada ejercicio fija lo que se puede elegir y deja una sola incógnita, que se busca para que el centro de
     gravedad (cuerpo + carga) quede justo encima del punto del pie que cargas. */
  function cuerpo(a, b, g, cfg) {
    var Lm = SEG.muslo.L * FEMUR[S.femur];
    var T = v(0, TOBILLO_Y);
    var R = add(T, dir(a), SEG.pierna.L);
    var C = add(R, v(-Math.sin(b * deg), Math.cos(b * deg)), Lm);
    var u = dir(g), n = v(Math.cos(g * deg), -Math.sin(g * deg));
    var H = add(C, u, SEG.tronco.L);
    return { T: T, R: R, C: C, H: H, u: u, n: n, a: a, b: b, g: g, Lm: Lm };
  }

  // Carga y brazos según el ejercicio
  function cargaYBrazos(P) {
    var B, brazos;
    if (S.ej === "hip") {
      // hip thrust: barra sobre la pelvis y manos en la barra; el codo, un poco por delante de la línea hombro-barra
      B = add(P.C, P.n, BARRA_CADERA);
      var mH = lerp(P.H, B, 0.5);
      P.codo = add(mH, P.n, 80);
      brazos = [
        { p: lerp(P.H, P.codo, SEG.brazo.cm), m: 2 * SEG.brazo.m },
        { p: lerp(P.codo, B, SEG.antebrazo.cm), m: 2 * SEG.antebrazo.m },
        { p: B, m: 2 * SEG.mano.m }
      ];
    } else if (S.ej === "sentadilla" && S.barra === "overhead") {
      // overhead: brazos estirados en la prolongación del tronco (supuesto: 180° de flexión de hombro, el tope
      // habitual), así que, si el tronco se inclina, la barra se va hacia delante
      var k = ARRIBA / AGARRE;
      function up(mm) { return add(P.H, P.u, mm * k); }
      B = up(AGARRE);
      brazos = [
        { p: up(SEG.brazo.L * SEG.brazo.cm), m: 2 * SEG.brazo.m },
        { p: up(SEG.brazo.L + SEG.antebrazo.L * SEG.antebrazo.cm), m: 2 * SEG.antebrazo.m },
        { p: up(SEG.brazo.L + SEG.antebrazo.L + SEG.mano.L * SEG.mano.cm), m: 2 * SEG.mano.m }
      ];
      P.codo = up(SEG.brazo.L);
    } else if (S.ej === "sentadilla" || S.ej === "buenos") {
      var p = BARRA[barraEj()];
      B = add(add(P.H, P.u, p.u), P.n, p.n);
      // supuesto: los brazos, a medio camino entre el hombro y la carga, un poco por debajo
      var mid = lerp(P.H, B, 0.5);
      brazos = [{ p: v(mid.x, mid.y - (barraEj() === "copa" ? 120 : 140)), m: 2 * (SEG.brazo.m + SEG.antebrazo.m + SEG.mano.m) }];
      P.codo = v(mid.x + (barraEj() === "frontal" || barraEj() === "copa" ? 60 : -90), mid.y - 200);
    } else {
      // brazos estirados del hombro a la barra (en el rumano, colgando en vertical)
      B = P.Bfijo || v(P.H.x, P.H.y - AGARRE);
      var dx = (B.x - P.H.x) / AGARRE, dy = (B.y - P.H.y) / AGARRE;
      function en(mm) { return v(P.H.x + dx * mm, P.H.y + dy * mm); }
      brazos = [
        { p: en(SEG.brazo.L * SEG.brazo.cm), m: 2 * SEG.brazo.m },
        { p: en(SEG.brazo.L + SEG.antebrazo.L * SEG.antebrazo.cm), m: 2 * SEG.antebrazo.m },
        { p: en(SEG.brazo.L + SEG.antebrazo.L + SEG.mano.L * SEG.mano.cm), m: 2 * SEG.mano.m }
      ];
      P.codo = en(SEG.brazo.L);
    }
    P.B = B; P.brazos = brazos;
  }

  // Lista de masas (kg) con su punto. «zona» dice por encima de qué articulación está.
  function masas(P) {
    var M = S.peso, L = [];
    var C = P.C, u = P.u;
    function tr(d) { return add(C, u, d); }
    L.push({ p: v(TALON_X + SEG.pie.L * SEG.pie.cm, TOBILLO_Y / 2), m: 2 * SEG.pie.m * M, z: 0 });
    L.push({ p: lerp(P.R, P.T, SEG.pierna.cm), m: 2 * SEG.pierna.m * M, z: 1 });
    L.push({ p: lerp(C, P.R, SEG.muslo.cm), m: 2 * SEG.muslo.m * M, z: 2 });
    L.push({ p: tr(SEG.troncoBajo.d), m: SEG.troncoBajo.m * M, z: 3 });
    L.push({ p: tr(SEG.troncoMedio.d), m: SEG.troncoMedio.m * M, z: 4 });
    L.push({ p: tr(SEG.troncoAlto.d), m: SEG.troncoAlto.m * M, z: 4 });
    L.push({ p: tr(CABEZA_D), m: SEG.cabeza.m * M, z: 4 });
    P.brazos.forEach(function (b) { L.push({ p: b.p, m: b.m * M, z: 4 }); });
    L.push({ p: P.B, m: S.carga, z: S.ej === "hip" ? 3 : 4 });   // en el hip thrust, la barra va sobre la pelvis
    return L;
  }

  function cg(L, desde) {
    var m = 0, x = 0, y = 0;
    L.forEach(function (k) { if (k.z >= desde) { m += k.m; x += k.m * k.p.x; y += k.m * k.p.y; } });
    return { m: m, x: x / m, y: y / m };
  }

  // En el buenos días la barra va alta sobre el trapecio (Vigotsky et al., 2015); en la sentadilla, la elegida.
  function barraEj() { return S.ej === "buenos" ? "alta" : S.barra; }

  function apoyoX() { return TALON_X + SEG.pie.L * (S.apoyo / 100); }

  // Busca la incógnita t en [lo, hi] para que el CG quede sobre el apoyo. build(t) devuelve null si la postura no existe.
  // Si hay varias, se queda con la de menor «coste» (la más natural según el ejercicio).
  function resolver(build, lo, hi, coste) {
    var xp = apoyoX(), paso = (hi - lo) / 160, prev = null, best = null, fx = [];
    function f(P) { return cg(masas(P), 0).x - xp; }
    for (var t = lo; t <= hi + 1e-9; t += paso) {
      var P = build(t), ft = P ? f(P) : null;
      if (ft !== null) fx.push({ P: P, f: ft });
      if (ft !== null && prev && prev.f !== null && (ft === 0 || (ft > 0) !== (prev.f > 0))) {
        var a = prev.t, b = t, fa = prev.f;
        for (var i = 0; i < 40; i++) {
          var m = (a + b) / 2, Pm = build(m);
          if (!Pm) break;
          var fm = f(Pm);
          if ((fm > 0) === (fa > 0)) { a = m; fa = fm; } else b = m;
        }
        var R = build((a + b) / 2);
        if (R && (!best || coste(R) < coste(best))) best = R;
      }
      prev = { t: t, f: ft };
    }
    if (best) return { P: best };
    if (!fx.length) return { P: null };
    // sin equilibrio posible: enseña la postura que más se acerca y hacia dónde se cae
    fx.sort(function (x, y) { return Math.abs(x.f) - Math.abs(y.f); });
    return { P: fx[0].P, cae: fx[0].f > 0 ? "delante" : "atras" };
  }

  // Peso muerto: con la tibia (a) y el hombro (Hm) fijados, la cadera sale de dos círculos (muslo y tronco).
  function muerto(a, Hm, xb, yb) {
    var P = cuerpo(a, 0, 0), K = P.R;
    var dx = Hm.x - K.x, dy = Hm.y - K.y, D = Math.hypot(dx, dy), r1 = P.Lm, r2 = SEG.tronco.L;
    if (D > r1 + r2 || D < Math.abs(r1 - r2)) return null;
    var l = (r1 * r1 - r2 * r2 + D * D) / (2 * D), h = Math.sqrt(Math.max(0, r1 * r1 - l * l));
    var mx = K.x + dx * l / D, my = K.y + dy * l / D;
    var C1 = v(mx + dy * h / D, my - dx * h / D), C2 = v(mx - dy * h / D, my + dx * h / D);
    var C = C1.x < C2.x ? C1 : C2;                          // la cadera, detrás
    var b = Math.atan2(K.x - C.x, C.y - K.y) / deg;
    var g = Math.atan2(Hm.x - C.x, Hm.y - C.y) / deg;
    var Q = cuerpo(a, b, g); Q.Bfijo = v(xb, yb); cargaYBrazos(Q); return Q;
  }

  function limiteTobillo() {
    return TOBILLO[S.tobillo] + (S.cuna ? Math.atan(CUNA_H / CUNA_BASE) / deg : 0);
  }

  function postura() {
    var d = S.prof / 100, avisos = [], sol;
    if (S.ej === "sentadilla") {
      var b = 5 + d * 110;                                   // muslo: de casi vertical a por debajo de la paralela
      var deseo = d * (12 + 0.36 * S.estilo);                // cuánto quieres llevar las rodillas adelante
      var lim = limiteTobillo();
      var a = Math.min(deseo, lim);
      if (deseo > lim + 0.5) avisos.push("El tobillo no da más: las rodillas no pueden ir más adelante" + (S.cuna ? "." : " (prueba con la cuña)."));
      function sent(a) { return resolver(function (g) { var P = cuerpo(a, b, g); cargaYBrazos(P); return P; }, -20, 80, function (P) { return Math.abs(P.g); }); }
      sol = sent(a);
      // para no caerse hacia atrás, las rodillas avanzan solas hasta donde deje el tobillo
      var a0 = a;
      while ((sol.cae === "atras" || (sol.P && sol.P.g > 60)) && a < lim) { a = Math.min(lim, a + 1); sol = sent(a); }
      if (!sol.cae && a > a0 + 0.5) avisos.push("Para no caerte hacia atrás sin tumbar el tronco más de 60°, las rodillas tienen que ir más adelante de lo que pedías.");
    } else if (S.ej === "muerto") {
      // La postura sale de la geometría: barra sobre el punto elegido del pie, pegada a la tibia abajo,
      // hombros un poco por delante de la barra y brazos estirados. El apoyo en el pie es el resultado.
      var arriba = TOBILLO_Y + SEG.pierna.L + SEG.muslo.L * FEMUR[S.femur] + SEG.tronco.L - AGARRE - 4;
      var yb = DISCO + (1 - d) * (arriba - DISCO);
      var xb = apoyoX();
      var adel = HOMBRO_DELANTE * d;
      var Hm = v(xb + adel, yb + Math.sqrt(AGARRE * AGARRE - adel * adel));
      var a0 = Math.min(25, Math.atan((xb - 20) / (DISCO - TOBILLO_Y)) / deg); // tibia tocando la barra (radio ~2 cm)
      var P = null;
      for (var extra = 0; extra <= 20 && !P; extra++) P = muerto(a0 * d - extra * 0.5 * (extra % 2 ? 1 : -1), Hm, xb, yb);
      sol = { P: P };
      if (P) {
        var cgx = cg(masas(P), 0).x;
        if (cgx < TALON_X) sol.cae = "atras"; else if (cgx > TALON_X + SEG.pie.L) sol.cae = "delante";
        P.apoyoReal = cgx;
      }
    } else if (S.ej === "trap") {
      // Trap bar: las asas van a los lados del cuerpo, así que la tibia no choca con la barra. Como en el peso muerto,
      // las asas quedan sobre el punto elegido del pie y los hombros un poco por delante; la tibia se busca para
      // que el CG quede encima.
      var arribaT = TOBILLO_Y + SEG.pierna.L + SEG.muslo.L * FEMUR[S.femur] + SEG.tronco.L - AGARRE - 4;
      var ybT = DISCO + (1 - d) * (arribaT - DISCO), xbT = apoyoX(), adT = HOMBRO_DELANTE * d;
      var HmT = v(xbT + adT, ybT + Math.sqrt(AGARRE * AGARRE - adT * adT));
      sol = resolver(function (a) { return muerto(a, HmT, xbT, ybT); }, -10, 55, function (P) { return Math.abs(P.a); });
      if (sol.cae || !sol.P) {
        // arriba del todo no hay margen para equilibrar con la tibia: como en el peso muerto, se queda la postura
        // más cercana y se dice dónde cae el CG; solo te caes si se sale del pie
        var mejor = null;
        for (var aT = -10; aT <= 55; aT += 0.5) {
          var QT = muerto(aT, HmT, xbT, ybT); if (!QT) continue;
          var ex = Math.abs(cg(masas(QT), 0).x - xbT);
          if (!mejor || ex < mejor.e) mejor = { P: QT, e: ex };
        }
        sol = { P: mejor ? mejor.P : null };
        if (sol.P) {
          var cgT = cg(masas(sol.P), 0).x;
          sol.P.apoyoReal = cgT;
          if (cgT < TALON_X) sol.cae = "atras"; else if (cgT > TALON_X + SEG.pie.L) sol.cae = "delante";
        }
      }
    } else if (S.ej === "hip") {
      // Hip thrust: la espalda se apoya en el borde del banco y los pies en el suelo. El tronco gira sobre el borde:
      // de horizontal arriba a 50° abajo. La rodilla sale de dos círculos (tibia desde el tobillo y muslo desde la cadera).
      // «Pies» mueve el banco: con 50, arriba la tibia queda vertical.
      var Kx = -(SEG.muslo.L * FEMUR[S.femur] + CONTACTO) - (S.pies - 50) * 3;
      var gH = -90 + d * 50, uH = dir(gH), nH = v(Math.cos(gH * deg), -Math.sin(gH * deg));
      var EH = add(v(Kx, BANCO_H), nH, ESPALDA), CH = add(EH, uH, -CONTACTO), TH = v(0, TOBILLO_Y);
      var Lm = SEG.muslo.L * FEMUR[S.femur], dxH = CH.x - TH.x, dyH = CH.y - TH.y, DH = Math.hypot(dxH, dyH), r1 = SEG.pierna.L;
      var Q = null;
      if (DH <= r1 + Lm && DH >= Math.abs(r1 - Lm)) {
        var lH = (r1 * r1 - Lm * Lm + DH * DH) / (2 * DH), hH = Math.sqrt(Math.max(0, r1 * r1 - lH * lH));
        var mx = TH.x + dxH * lH / DH, my = TH.y + dyH * lH / DH;
        var R1 = v(mx + dyH * hH / DH, my - dxH * hH / DH), R2 = v(mx - dyH * hH / DH, my + dxH * hH / DH);
        var RH = R1.y > R2.y ? R1 : R2;                     // la rodilla, arriba
        var aH = Math.atan2(RH.x - TH.x, RH.y - TH.y) / deg, bH = Math.atan2(RH.x - CH.x, CH.y - RH.y) / deg;
        Q = cuerpo(aH, bH, gH); Q.banco = Kx; cargaYBrazos(Q);
      }
      sol = { P: Q };
      if (!Q) avisos.push("Con los pies tan lejos o tan cerca del banco, las piernas no llegan.");
    } else if (S.ej === "buenos") {
      // Buenos días: barra alta en la espalda y rodillas con la flexión elegida. El tronco es rígido, así que
      // su flexión suma la de la cadera y la lumbar: abajo, unos 75° + 25° (Vigotsky et al., 2015), unos 100°.
      // Se busca la inclinación del tronco que da esa flexión total y la tibia que deja el CG sobre el apoyo.
      var kb = S.rodilla, objetivo = d * 100;
      function bd(g) { return resolver(function (a) { var P = cuerpo(a, kb - a, g); cargaYBrazos(P); return P; }, -25, kb + 10, function (P) { return Math.abs(P.a); }); }
      var lo = 0, hi = 100, gb = objetivo / 2;
      for (var it = 0; it < 12; it++) { gb = (lo + hi) / 2; var sb = bd(gb); if (!sb.P) break; if (gb + sb.P.b < objetivo) lo = gb; else hi = gb; }
      sol = bd(gb);
    } else { // peso muerto rumano
      var k = S.rodilla, g = d * 75;
      function rum(g) { return resolver(function (a) { var P = cuerpo(a, k - a, g); cargaYBrazos(P); return P.B.y < DISCO ? null : P; }, -25, k + 10, function (P) { return Math.abs(P.a); }); }
      sol = rum(g);
      if (!sol.P) {
        // los discos tocarían el suelo: se queda en la postura más baja posible
        for (var gg = g; gg > 0 && !sol.P; gg -= 1) sol = rum(gg);
        avisos.push("Los discos tocarían el suelo: no se puede bajar más.");
      }
    }
    if (sol.cae) avisos.unshift(sol.cae === "atras"
      ? (S.ej === "sentadilla" ? "Así te caerías hacia atrás: ni inclinando el tronco al máximo el centro de gravedad llega encima del pie." : "Así te caerías hacia atrás: el centro de gravedad queda detrás del talón.")
      : (S.ej === "sentadilla" ? "Así te caerías hacia delante: el centro de gravedad se sale del pie." : "Así te caerías hacia delante: el centro de gravedad queda delante de los dedos."));
    return { P: sol.P, avisos: avisos, cae: sol.cae };
  }

  /* ---------- Momentos (N·m) ----------
     Estático: el momento que tiene que hacer cada articulación es el del peso de todo lo que hay por encima.
     Positivo = extensores (cadera, rodilla, espalda) o flexores plantares (tobillo). Total de las dos piernas. */
  function momentos(P) {
    var L = masas(P);
    function mom(desde, punto) {
      var s = 0; L.forEach(function (k) { if (k.z >= desde) s += k.m * G * (k.p.x - punto.x); }); return s;
    }
    var omb = add(P.C, P.u, OMBLIGO);
    var Lsup = L.filter(function (k) { return k.z === 4; });
    var lum = 0; Lsup.forEach(function (k) { lum += k.m * G * (k.p.x - omb.x); });
    if (P.banco != null) {
      // Hip thrust: dos apoyos, el borde del banco (en la espalda, por encima del ombligo) y el pie (en el punto elegido).
      // Supuesto: la espalda puede rodar sobre el borde, así que el banco empuja perpendicular a la espalda; el suelo
      // empuja hacia arriba y, con el roce, también en horizontal. El empuje del banco sale de los momentos respecto al pie.
      var xf = apoyoX(), K = v(P.banco, BANCO_H), nb = P.n, sx = 0;
      L.forEach(function (k) { sx += k.m * G * (k.p.x - xf); });
      var Fb = sx / ((K.x - xf) * nb.y - K.y * nb.x);
      function fb(punto) { return Fb * ((K.x - punto.x) * nb.y - (K.y - punto.y) * nb.x); }   // momento del banco
      var cgH = cg(L, 0), W = cgH.m * G;
      return {
        tobillo: (mom(1, P.T) - fb(P.T)) / 1000,
        rodilla: -(mom(2, P.R) - fb(P.R)) / 1000,
        cadera: (mom(3, P.C) - fb(P.C)) / 1000,
        lumbar: (lum - fb(omb)) / 1000,
        cg: cgH, peso: W, omb: omb,
        banco: Fb, bancoF: v(Fb * nb.x, Fb * nb.y), suelo: v(-Fb * nb.x, W - Fb * nb.y)
      };
    }
    // las distancias van en mm: /1000 para tener N·m
    return {
      tobillo: mom(1, P.T) / 1000,
      rodilla: -mom(2, P.R) / 1000,
      cadera: mom(3, P.C) / 1000,
      lumbar: lum / 1000,
      cg: cg(L, 0),
      peso: cg(L, 0).m * G,
      omb: omb
    };
  }

  /* ---------- Dibujo ---------- */
  var NS = "http://www.w3.org/2000/svg";
  var svg = $(".sim-svg");
  function el(name, attrs, parent) {
    var e = document.createElementNS(NS, name);
    for (var k in attrs) e.setAttribute(k, attrs[k]);
    (parent || svg).appendChild(e);
    return e;
  }
  function X(p) { return p.x; } function Y(p) { return -p.y; }
  function line(a, b, cls, parent) { return el("line", { x1: X(a), y1: Y(a), x2: X(b), y2: Y(b), class: cls }, parent); }

  var gRastro = el("g", { class: "sim-rastro" });
  var gMus = el("g", { class: "sim-musculos" });
  var gCuerpo = el("g", { class: "sim-cuerpo" });
  var gFuerzas = el("g", { class: "sim-fuerzas" });

  function musculo(a, b, off, ancho, cls, alpha) {
    // elipse a lo largo del segmento a→b, desplazada «off» mm hacia un lado (positivo = delante/izquierda del avance)
    var c = lerp(a, b, 0.5), dx = b.x - a.x, dy = b.y - a.y, L = Math.hypot(dx, dy);
    var nx = -dy / L, ny = dx / L;
    var p = v(c.x + nx * off, c.y + ny * off);
    var ang = Math.atan2(-(dy), dx) / deg;
    el("ellipse", { cx: p.x, cy: -p.y, rx: L * 0.42, ry: ancho, transform: "rotate(" + ang + " " + p.x + " " + (-p.y) + ")", class: "sim-mus " + cls, opacity: (0.12 + 0.88 * alpha).toFixed(2) }, gMus);
  }

  var rastro = {};
  function dibujar(R) {
    var P = R.P, M = momentos(P);
    [gRastro, gMus, gCuerpo, gFuerzas].forEach(function (g) { while (g.firstChild) g.removeChild(g.firstChild); });

    // en el hip thrust el dibujo se corre a la izquierda para que quepan el banco y la cabeza
    var vb = S.ej === "hip" ? "-1450 -1900 1700 1980" : "-850 -1900 1700 1980";
    if (svg.getAttribute("viewBox") !== vb) svg.setAttribute("viewBox", vb);
    // suelo, cuña, banco y pie
    line(v(-1500, 0), v(900, 0), "sim-suelo", gCuerpo);
    if (P.banco != null) el("rect", { x: P.banco - 700, y: -BANCO_H, width: 700, height: BANCO_H, rx: 18, class: "sim-banco" }, gCuerpo);
    if (S.cuna && S.ej === "sentadilla") el("polygon", { points: [TALON_X - 10, 0, TALON_X + CUNA_BASE + 20, 0, TALON_X - 10, -CUNA_H].join(" "), class: "sim-cuna" }, gCuerpo);
    var alto = S.cuna && S.ej === "sentadilla" ? CUNA_H : 0;
    el("polyline", { points: [P.T.x, -P.T.y, TALON_X, -alto - 8, TALON_X + SEG.pie.L, -8].join(" "), class: "sim-hueso" }, gCuerpo);

    // rastro de la cadera en toda la repetición (se recalcula solo si cambian los ajustes)
    var clave = JSON.stringify(Object.assign({}, S, { prof: 0, play: 0 }));
    if (clave !== rastro.clave) {
      var guard = S.prof, pts = [];
      for (var i = 0; i <= 20; i++) {
        S.prof = i * 5; var Q = postura().P; if (Q) pts.push(Q.C.x + "," + (-Q.C.y));
      }
      S.prof = guard;
      rastro = { clave: clave, pts: pts.join(" ") };
    }
    el("polyline", { points: rastro.pts, class: "sim-camino" }, gRastro);

    // músculos (brillan según el momento que pide el ejercicio)
    var ref = { cadera: 450, rodilla: 350, tobillo: 250, lumbar: 450 };
    function k(x, r) { return Math.max(0, Math.min(1, x / r)); }
    musculo(P.C, P.R, -45, 45, "sim-mus-cadera", k(M.cadera, ref.cadera));           // glúteo e isquios, detrás del muslo
    el("circle", { cx: P.C.x - 60 * P.n.x, cy: -(P.C.y - 60 * P.n.y), r: 70, class: "sim-mus sim-mus-cadera", opacity: (0.12 + 0.88 * k(M.cadera, ref.cadera)).toFixed(2) }, gMus);
    musculo(P.C, P.R, 45, 45, "sim-mus-rodilla", k(M.rodilla, ref.rodilla));         // cuádriceps, delante del muslo
    musculo(P.R, P.T, -40, 38, "sim-mus-tobillo", k(M.tobillo, ref.tobillo));          // sóleo y gemelos, detrás de la pierna
    musculo(P.C, M.omb, 45, 40, "sim-mus-lumbar", k(M.lumbar, ref.lumbar));         // extensores lumbares
    musculo(M.omb, add(P.C, P.u, 330), 45, 40, "sim-mus-lumbar", k(M.lumbar, ref.lumbar) * 0.8);

    // carga
    if (S.ej === "sentadilla" && S.barra === "copa") {
      el("rect", { x: P.B.x - 55, y: -P.B.y - 130, width: 110, height: 260, rx: 30, class: "sim-disco" }, gCuerpo);
    } else if (S.carga > 0 || pesoMuerto()) {
      el("circle", { cx: P.B.x, cy: -P.B.y, r: S.carga >= 20 || pesoMuerto() ? DISCO : 120, class: "sim-disco" }, gCuerpo);
    }
    el("circle", { cx: P.B.x, cy: -P.B.y, r: 28, class: "sim-barra" }, gCuerpo);

    // cuerpo
    var cab = add(P.C, P.u, CABEZA_D);
    line(P.T, P.R, "sim-hueso", gCuerpo);
    line(P.R, P.C, "sim-hueso", gCuerpo);
    line(P.C, P.H, "sim-hueso", gCuerpo);
    line(P.H, add(P.C, P.u, CABEZA_D - 110), "sim-hueso", gCuerpo);
    line(P.H, P.codo, "sim-hueso sim-brazo", gCuerpo);
    var espalda = (S.ej === "sentadilla" || S.ej === "buenos") && (barraEj() === "alta" || barraEj() === "baja");
    line(P.codo, espalda ? add(P.B, P.n, 10) : P.B, "sim-hueso sim-brazo", gCuerpo);
    el("circle", { cx: cab.x, cy: -cab.y, r: 105, class: "sim-cabeza" }, gCuerpo);
    el("circle", { cx: cab.x + 45 * P.n.x + 10 * P.u.x, cy: -(cab.y + 45 * P.n.y + 10 * P.u.y), r: 12, class: "sim-ojo" }, gCuerpo);
    [P.T, P.R, P.C].forEach(function (j) { el("circle", { cx: j.x, cy: -j.y, r: 16, class: "sim-art" }, gCuerpo); });

    // fuerzas: peso de la carga (abajo) y empuje del suelo (arriba, en el punto de apoyo)
    var esc = 0.32;
    if (S.carga > 0) flecha(P.B, v(P.B.x, Math.max(40, P.B.y - S.carga * G * esc)), "sim-f-carga");
    if (P.banco != null) {
      // hip thrust: empujan el suelo (en el pie) y el banco (en la espalda)
      flecha(v(apoyoX(), 0), v(apoyoX() + M.suelo.x * esc * 0.6, M.suelo.y * esc * 0.6), "sim-f-suelo");
      flecha(v(P.banco, BANCO_H), v(P.banco + M.bancoF.x * esc * 0.6, BANCO_H + M.bancoF.y * esc * 0.6), "sim-f-suelo");
    } else {
      var xp = R.cae || S.ej === "muerto" || P.apoyoReal != null ? M.cg.x : apoyoX();
      flecha(v(xp, 0), v(xp, M.peso * esc * 0.6), "sim-f-suelo");
      // línea de equilibrio
      line(v(M.cg.x, 0), v(M.cg.x, M.cg.y), "sim-linea-cg", gFuerzas);
    }
    // centro de gravedad
    el("circle", { cx: M.cg.x, cy: -M.cg.y, r: 34, class: "sim-cg" + (R.cae ? " is-cae" : "") }, gFuerzas);
    line(v(M.cg.x - 50, M.cg.y), v(M.cg.x + 50, M.cg.y), "sim-cg-cruz", gFuerzas);
    line(v(M.cg.x, M.cg.y - 50), v(M.cg.x, M.cg.y + 50), "sim-cg-cruz", gFuerzas);
    var t = el("text", { x: M.cg.x + 48, y: -M.cg.y - 40, class: "sim-etq" }, gFuerzas); t.textContent = "CG";

    // asa de la cadera: se arrastra arriba y abajo (profundidad) y a los lados (según el ejercicio)
    var asa = el("g", { class: "sim-asa", transform: "translate(" + P.C.x + " " + (-P.C.y) + ")" }, gFuerzas);
    el("circle", { r: 78, class: "sim-asa-aro" }, asa);
    el("circle", { r: 26, class: "sim-asa-punto" }, asa);
    [[0, -1], [0, 1], [-1, 0], [1, 0]].forEach(function (d) {
      var x = d[0] * 118, y = d[1] * 118, px = -d[1], py = d[0];
      el("polygon", { points: [x + d[0] * 26, y + d[1] * 26, x + px * 22, y + py * 22, x - px * 22, y - py * 22].join(" "), class: "sim-asa-flecha" }, asa);
    });

    return M;
  }

  function pesoMuerto() { return S.ej === "muerto" || S.ej === "rumano" || S.ej === "trap"; }

  function flecha(a, b, cls) {
    var g = el("g", { class: cls }, gFuerzas);
    line(a, b, "sim-f-linea", g);
    // punta en la dirección de la flecha (en pantalla, y hacia abajo)
    var dx = b.x - a.x, dy = b.y - a.y, L = Math.hypot(dx, dy) || 1, ux = dx / L, uy = dy / L;
    var bx = b.x - ux * 55, by = b.y - uy * 55;
    el("polygon", { points: [b.x, -b.y, bx - uy * 32, -(by + ux * 32), bx + uy * 32, -(by - ux * 32)].join(" "), class: "sim-f-punta" }, g);
  }

  /* ---------- Textos ---------- */
  var out = $(".sim-datos"), estado = $(".sim-estado");
  function nm(x) { return Math.round(x).toLocaleString("es-ES"); }
  function barra(nombre, valor, ref, detalle) {
    var pct = Math.max(0, Math.min(100, Math.abs(valor) / ref * 100));
    return '<div class="sim-mom"><span class="sim-mom-n">' + nombre + '</span><span class="sim-mom-v">' + nm(Math.abs(valor)) + ' N·m</span>' +
      '<span class="sim-mom-bar"><i style="width:' + pct.toFixed(0) + '%"></i></span><span class="sim-mom-d">' + detalle + '</span></div>';
  }

  function actualizar(rebote) {
    var R = postura();
    if (!R.P) { estado.textContent = "No hay postura posible con estos ajustes."; return; }
    var M = dibujar(R), P = R.P;
    var dorsi = P.a - (S.cuna && S.ej === "sentadilla" ? Math.atan(CUNA_H / CUNA_BASE) / deg : 0);
    var fCad = P.g + P.b, fRod = P.a + P.b;
    var av = R.avisos.slice();
    estado.className = "sim-estado" + (R.cae ? " is-error" : av.length ? " is-aviso" : "");
    var ok = P.banco != null
      ? "Con dos apoyos no te caes. El banco te empuja con " + nm(M.banco / G) + " kg, perpendicular a la espalda, y el suelo, con " + nm(M.suelo.y / G) + " kg hacia arriba" +
        (Math.abs(M.suelo.x) / G >= 1 ? " y " + nm(Math.abs(M.suelo.x) / G) + " kg " + (M.suelo.x < 0 ? "hacia el banco (es el roce que evita que los pies resbalen)" : "hacia los pies") : "") + "."
      : S.ej === "muerto" || P.apoyoReal != null
      ? "En equilibrio: cargas el pie al " + Math.round((P.apoyoReal - TALON_X) / SEG.pie.L * 100) + " % desde el talón (0 % talón, 100 % punta)."
      : "Postura en equilibrio: el centro de gravedad cae sobre el punto del pie que cargas.";
    estado.innerHTML = R.cae ? av[0] : av.length ? av.join(" ") + (S.ej === "muerto" || P.apoyoReal != null ? " " + ok : "") : ok;

    // Para el rebote: dónde estaban las barras y qué número enseñaban antes de rehacerlas
    var antes = rebote && !quieto ? Array.prototype.map.call(out.querySelectorAll(".sim-mom"), function (m) {
      var i = m.querySelector(".sim-mom-bar i"), t = i.parentNode.getBoundingClientRect().width;
      return { w: t ? i.getBoundingClientRect().width / t * 100 : 0, v: parseInt(m.querySelector(".sim-mom-v").textContent.replace(/\D/g, ""), 10) || 0 };
    }) : [];
    var rod = M.rodilla >= 0
      ? barra("Rodilla", M.rodilla, 350, "extensores: cuádriceps")
      : barra("Rodilla", M.rodilla, 350, "flexores: isquiotibiales y gemelos");
    out.innerHTML =
      '<div class="sim-angulos">' +
      '<span><b>' + Math.round(fRod) + '°</b>rodilla</span>' +
      '<span><b>' + Math.round(fCad) + '°</b>cadera</span>' +
      (P.banco != null ? '<span><b>' + Math.round(P.g + 90) + '°</b>tronco (desde la horizontal)</span>' : '<span><b>' + Math.round(P.g) + '°</b>tronco</span>') +
      '<span><b>' + Math.round(dorsi) + '°</b>tobillo</span></div>' +
      barra("Cadera", M.cadera, 450, M.cadera >= 0 ? "extensores: glúteo mayor, isquiotibiales y aductor mayor" : "flexores") +
      rod +
      barra("Zona lumbar", M.lumbar, 450, "extensores de la espalda (a la altura del ombligo)") +
      barra("Tobillo", M.tobillo, 250, M.tobillo >= 0 ? "flexores plantares: sóleo y gemelos" : "flexores dorsales: tibial anterior");
    if (antes.length) rebotar(antes);
    svg.setAttribute("aria-label", "Postura de " + nombreEj() + ": rodilla " + Math.round(fRod) + "°, cadera " + Math.round(fCad) + "°, tronco inclinado " + Math.round(P.banco != null ? P.g + 90 : P.g) + "°" + (P.banco != null ? " desde la horizontal." : "."));
  }

  // Al cambiar de ejercicio, de barra o una casilla, las barras van de su valor anterior al nuevo
  // con un pequeño rebote, y el número de N·m cuenta a la vez. Al arrastrar o en «Repetición» no:
  // ahí se actualiza en cada fotograma y el rebote haría que fueran con retraso.
  var rebRaf = 0;
  function rebotar(antes) {
    var ms = out.querySelectorAll(".sim-mom");
    if (ms.length !== antes.length) return;
    cancelAnimationFrame(rebRaf);
    var datos = Array.prototype.map.call(ms, function (m, k) {
      var i = m.querySelector(".sim-mom-bar i"), n = m.querySelector(".sim-mom-v");
      var fin = i.style.width;
      i.style.transition = "none"; i.style.width = antes[k].w.toFixed(1) + "%";
      return { i: i, fin: fin, n: n, de: antes[k].v, a: parseInt(n.textContent.replace(/\D/g, ""), 10) || 0 };
    });
    void out.offsetWidth;                                   // fija el punto de partida antes de animar
    datos.forEach(function (d) { d.i.style.transition = "width .65s cubic-bezier(.34, 1.56, .64, 1)"; d.i.style.width = d.fin; });
    var t0 = performance.now();
    (function paso(t) {
      var k = Math.min(1, (t - t0) / 500), e = 1 - Math.pow(1 - k, 3);
      datos.forEach(function (d) { d.n.textContent = nm(d.de + (d.a - d.de) * e) + " N·m"; });
      if (k < 1) rebRaf = requestAnimationFrame(paso);
    })(t0);
  }

  function nombreEj() { return { sentadilla: S.barra === "overhead" ? "sentadilla overhead" : "sentadilla", muerto: "peso muerto", trap: "peso muerto con trap bar", rumano: "peso muerto rumano", buenos: "buenos días", hip: "hip thrust" }[S.ej]; }

  /* ---------- Controles ---------- */
  function leer() {
    root.querySelectorAll("[data-sim]").forEach(function (c) {
      var k = c.getAttribute("data-sim");
      S[k] = c.type === "checkbox" ? c.checked : c.type === "range" ? +c.value : c.value;
      var o = root.querySelector('[data-sim-out="' + k + '"]');
      if (o) o.textContent = c.value + (c.getAttribute("data-unit") || "");
    });
    root.querySelectorAll("[data-sim-solo]").forEach(function (f) {
      f.hidden = f.getAttribute("data-sim-solo").split(" ").indexOf(S.ej) < 0;
    });
    var pista = $(".sim-pista-lado");
    if (pista) pista.textContent = { sentadilla: "cadera atrás o rodillas adelante", muerto: "barra hacia el talón o la punta", trap: "asas hacia el talón o la punta", rumano: "rodillas más o menos dobladas", buenos: "rodillas más o menos dobladas", hip: "pies más cerca o más lejos del banco" }[S.ej];
    var txt = $(".sim-apoyo-txt");
    if (txt) txt.textContent = S.ej === "muerto" ? "Dónde va la barra sobre el pie. Dónde cargas el pie sale del cálculo." : S.ej === "hip" ? "Dónde empujas con el pie. El banco aguanta el resto." : "Dónde cargas el pie: ahí cae tu centro de gravedad.";
    var carga = $('[data-sim="carga"]'), max = S.ej === "sentadilla" && S.barra === "copa" ? 50 : S.ej === "sentadilla" && S.barra === "overhead" ? 100 : 200;
    if (+carga.max !== max) { carga.max = max; if (+carga.value > max) { carga.value = max; S.carga = max; $('[data-sim-out="carga"]').textContent = max + " kg"; } }
  }
  root.addEventListener("input", function (e) { if (e.target.closest("[data-sim]")) { leer(); if (e.target.getAttribute("data-sim") === "prof") parar(); actualizar(e.target.type !== "range"); } });
  root.addEventListener("change", function (e) { leer(); actualizar(e.target.type !== "range"); });

  var btn = $(".sim-play"), raf = 0, t0 = 0;
  var quieto = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  function bucle(t) {
    if (!t0) t0 = t;
    var fase = ((t - t0) / 4000) % 1;                     // 4 s por repetición
    var p = (1 - Math.cos(fase * 2 * Math.PI)) / 2;
    S.prof = Math.round(p * 100);
    $('[data-sim="prof"]').value = S.prof;
    $('[data-sim-out="prof"]').textContent = S.prof + " %";
    actualizar();
    raf = requestAnimationFrame(bucle);
  }
  function parar() { cancelAnimationFrame(raf); raf = 0; t0 = 0; btn.setAttribute("aria-pressed", "false"); btn.textContent = "▶ Repetición"; }
  btn.addEventListener("click", function () {
    if (raf) { parar(); return; }
    btn.setAttribute("aria-pressed", "true"); btn.textContent = "❚❚ Pausa";
    raf = requestAnimationFrame(bucle);
  });

  /* ---------- Arrastrar el muñeco ----------
     Arriba y abajo cambia la profundidad. A los lados: en la sentadilla, cadera atrás o rodillas adelante;
     en el peso muerto y con la trap bar, dónde va la barra sobre el pie; en el rumano y el buenos días, cuánto se doblan las rodillas;
     en el hip thrust, lo lejos que quedan los pies del banco (cadera hacia el banco = pies más lejos).
     Con el teclado: flechas sobre el dibujo. */
  var LADO = { sentadilla: { k: "estilo", mm: 5, alto: 5.5 }, muerto: { k: "apoyo", mm: SEG.pie.L / 100, alto: 6 }, trap: { k: "apoyo", mm: SEG.pie.L / 100, alto: 6 }, rumano: { k: "rodilla", mm: 10, alto: 5 }, buenos: { k: "rodilla", mm: 10, alto: 5 }, hip: { k: "pies", mm: -3, alto: 3.3 } };
  function mover(k, delta) {
    var c = $('[data-sim="' + k + '"]');
    var v = Math.max(+c.min, Math.min(+c.max, +c.value + delta));
    if (+c.value === v) return;
    c.value = v; leer(); actualizar();
  }
  function aMundo(e) {                                     // píxeles de pantalla → mm del dibujo
    var m = svg.getScreenCTM();
    return m ? { x: e.clientX / m.a, y: e.clientY / m.d } : { x: e.clientX, y: e.clientY };
  }
  var drag = null;
  svg.addEventListener("pointerdown", function (e) {
    if (e.button > 0) return;
    parar();
    drag = { p: aMundo(e), prof: S.prof, lado: S[LADO[S.ej].k], id: e.pointerId };
    try { svg.setPointerCapture(e.pointerId); } catch (err) { /* sin captura, el arrastre sigue funcionando dentro del dibujo */ }
    root.classList.add("is-arrastrando", "is-usado");
    e.preventDefault();
  });
  svg.addEventListener("pointermove", function (e) {
    if (!drag || e.pointerId !== drag.id) return;
    var p = aMundo(e), L = LADO[S.ej];
    var prof = Math.round(drag.prof + (p.y - drag.p.y) / L.alto); // mm de dibujo por cada 1 % de profundidad: la cadera sigue al dedo
    var lado = Math.round(drag.lado + (p.x - drag.p.x) / L.mm);
    var cp = $('[data-sim="prof"]'), cl = $('[data-sim="' + L.k + '"]');
    cp.value = Math.max(0, Math.min(100, prof));
    cl.value = Math.max(+cl.min, Math.min(+cl.max, lado));
    leer(); actualizar();
  });
  function soltar(e) {
    if (!drag || e.pointerId !== drag.id) return;
    drag = null; root.classList.remove("is-arrastrando");
  }
  svg.addEventListener("pointerup", soltar);
  svg.addEventListener("pointercancel", soltar);
  svg.addEventListener("keydown", function (e) {
    var paso = e.shiftKey ? 10 : 2, L = LADO[S.ej].k;
    var acc = { ArrowUp: ["prof", -paso], ArrowDown: ["prof", paso], ArrowLeft: [L, -paso], ArrowRight: [L, paso] }[e.key];
    if (!acc) return;
    e.preventDefault(); parar(); root.classList.add("is-usado");
    mover(acc[0], acc[1]);
  });

  /* ---------- Comparar con cortinilla ----------
     «⇆ Comparar» fija la postura que se ve (una copia del dibujo encima del de verdad). Luego cambias
     lo que quieras y arrastras la línea: a la izquierda queda la postura fijada y a la derecha la de ahora. */
  (function () {
    var lienzo = document.createElement("div");
    lienzo.className = "sim-lienzo";
    svg.parentNode.insertBefore(lienzo, svg);
    lienzo.appendChild(svg);
    var bCmp = document.createElement("button");
    bCmp.type = "button"; bCmp.className = "sim-cmp-btn"; bCmp.setAttribute("aria-pressed", "false");
    bCmp.textContent = "⇆ Comparar";
    lienzo.appendChild(bCmp);
    var capa = null, asa = null, x = 50;
    function etiqueta() {
      var t = nombreEj();
      if (S.ej === "sentadilla" && S.barra !== "overhead") {
        var o = $('[data-sim="barra"]'); t += ", " + o.options[o.selectedIndex].text.toLowerCase();
      }
      return t + " · " + S.prof + " %";
    }
    function pon(v) {
      x = Math.max(0, Math.min(100, v));
      capa.style.clipPath = "inset(0 " + (100 - x) + "% 0 0)";
      asa.style.left = x + "%";
      asa.setAttribute("aria-valuenow", Math.round(x));
    }
    function quitar() {
      if (capa) { capa.remove(); asa.remove(); capa = asa = null; }
      lienzo.classList.remove("is-comparando");
      bCmp.setAttribute("aria-pressed", "false"); bCmp.textContent = "⇆ Comparar";
    }
    function fijar() {
      parar();
      capa = document.createElement("div");
      capa.className = "sim-cmp-capa"; capa.setAttribute("aria-hidden", "true");
      var copia = svg.cloneNode(true);
      ["role", "tabindex", "aria-label", "aria-describedby"].forEach(function (a) { copia.removeAttribute(a); });
      copia.setAttribute("focusable", "false");
      capa.appendChild(copia);
      var tA = document.createElement("span"); tA.className = "sim-cmp-tag"; tA.textContent = "Fijada: " + etiqueta();
      capa.appendChild(tA);
      asa = document.createElement("div");
      asa.className = "sim-cmp-asa"; asa.tabIndex = 0;
      asa.setAttribute("role", "slider"); asa.setAttribute("aria-valuemin", "0"); asa.setAttribute("aria-valuemax", "100");
      asa.setAttribute("aria-label", "Cortinilla: a la izquierda, la postura fijada; a la derecha, la de ahora");
      asa.innerHTML = '<span class="sim-cmp-tag sim-cmp-tag-b">Ahora</span>';
      lienzo.insertBefore(capa, bCmp); lienzo.insertBefore(asa, bCmp);
      lienzo.classList.add("is-comparando"); root.classList.add("is-usado");
      bCmp.setAttribute("aria-pressed", "true"); bCmp.textContent = "✕ Quitar";
      // entra desde la derecha, como una cortinilla que se cierra
      if (quieto) pon(50);
      else {
        pon(100);
        var t0 = performance.now();
        (function paso(t) {
          if (!asa) return;
          var k = Math.min(1, (t - t0) / 700), e = 1 - Math.pow(1 - k, 3);
          pon(100 - 50 * e);
          if (k < 1) requestAnimationFrame(paso);
        })(t0);
      }
      var arr = null;
      asa.addEventListener("pointerdown", function (e) { arr = e.pointerId; asa.setPointerCapture(e.pointerId); e.preventDefault(); });
      asa.addEventListener("pointermove", function (e) {
        if (arr !== e.pointerId) return;
        var r = lienzo.getBoundingClientRect();
        pon((e.clientX - r.left) / r.width * 100);
      });
      asa.addEventListener("pointerup", function () { arr = null; });
      asa.addEventListener("pointercancel", function () { arr = null; });
      asa.addEventListener("keydown", function (e) {
        var d = { ArrowLeft: -5, ArrowRight: 5, Home: -100, End: 100 }[e.key];
        if (d == null) return;
        e.preventDefault(); pon(x + d);
      });
    }
    bCmp.addEventListener("click", function () { if (capa) quitar(); else fijar(); });
  })();

  leer();
  actualizar();
  root.classList.add("is-ready");
  if (quieto) btn.title = "Tienes activado reducir el movimiento: la repetición solo se mueve si la pulsas.";
})();
