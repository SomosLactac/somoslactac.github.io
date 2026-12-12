/* Lactac: repaso del glosario (tarjetas y mini-quiz).
   Se carga en glosario.html (modo completo) y en aprende.html (modo aprende, 5 preguntas).
   Todo sale de las definiciones del glosario: el primer párrafo de cada término y su fuente.
   Nada se guarda en el navegador: solo emite el evento 'lactac:logro' para el hilo de progreso. */
(function () {
  "use strict";

  var host = document.querySelector("[data-repaso]");
  if (!host) return;

  var modo = host.getAttribute("data-repaso");          // "completo" | "aprende"
  var esGlosario = modo === "completo";
  var PREFIJO = esGlosario ? "#" : "glosario.html#";     // enlace a la ficha del término
  var MIN_TERMINOS = 4;
  var PREGUNTAS = esGlosario ? 10 : 5;
  var avisados = {};

  function logro(id) {
    if (avisados[id]) return;
    avisados[id] = true;
    document.dispatchEvent(new CustomEvent("lactac:logro", { detail: { id: id }, bubbles: true }));
  }

  function el(tag, clase, texto) {
    var n = document.createElement(tag);
    if (clase) n.className = clase;
    if (texto != null) n.textContent = texto;
    return n;
  }

  function barajar(lista) {
    var a = lista.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }

  function escapar(s) { return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"); }

  function sinAcentos(s) {
    return s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
  }

  // Lee los términos de un documento (la página actual o glosario.html descargado)
  function leerTerminos(doc) {
    var out = [];
    doc.querySelectorAll("article.term").forEach(function (art) {
      var h = art.querySelector("h2");
      var p = art.querySelector(".term-body > p");
      var meta = art.querySelector(".term-meta");
      if (!h || !p || !art.id) return;
      var enlace = meta ? meta.querySelector("a") : null;
      out.push({
        id: art.id,
        nombre: h.textContent.trim(),
        def: p.textContent.trim(),
        fuente: meta ? meta.textContent.split(" · ")[0].trim() : "",
        fuenteHref: enlace ? enlace.getAttribute("href") : null
      });
    });
    return out;
  }

  // Una definición sirve para el quiz solo si no escribe el propio nombre del término
  function sirveParaQuiz(t) {
    var re = new RegExp("(^|[^a-z0-9])" + escapar(sinAcentos(t.nombre)) + "([^a-z0-9]|$)");
    return !re.test(sinAcentos(t.def));
  }

  function construirTarjetas(terminos) {
    var caja = el("div", "rep-panel");
    caja.setAttribute("data-panel", "tarjetas");
    var orden = terminos.slice();
    var i = 0;
    var vistas = {};
    var avisoRecorrido = false;

    var marco = el("div", "rep-marco");
    var tarjeta = el("div", "rep-tarjeta");
    var giro = el("div", "rep-giro");
    var frente = el("div", "rep-cara rep-frente");
    var etiqueta = el("span", "rep-etiqueta", "Término");
    var nombre = el("span", "rep-nombre");
    var pista = el("span", "rep-pista", "Pulsa «Ver definición» para girarla");
    frente.appendChild(etiqueta); frente.appendChild(nombre); frente.appendChild(pista);
    var dorso = el("div", "rep-cara rep-dorso");
    var def = el("p", "rep-def");
    var fuente = el("p", "rep-fuente");
    dorso.appendChild(def); dorso.appendChild(fuente);
    giro.appendChild(frente); giro.appendChild(dorso);
    tarjeta.appendChild(giro);
    marco.appendChild(tarjeta);

    var controles = el("div", "rep-controles");
    var ant = el("button", "btn-ghost rep-btn", "Anterior");
    ant.type = "button";
    var contador = el("span", "rep-contador");
    contador.setAttribute("aria-live", "polite");
    var sig = el("button", "btn-ghost rep-btn", "Siguiente");
    sig.type = "button";
    var girar = el("button", "btn rep-btn rep-girar", "Ver definición");
    girar.type = "button";
    girar.setAttribute("aria-pressed", "false");
    var barajarBtn = el("button", "btn-ghost rep-btn", "Barajar");
    barajarBtn.type = "button";
    controles.appendChild(ant); controles.appendChild(girar); controles.appendChild(sig);
    controles.appendChild(barajarBtn); controles.appendChild(contador);

    function pintar() {
      var t = orden[i];
      nombre.textContent = t.nombre;
      def.textContent = t.def;
      fuente.textContent = "";
      if (t.fuente) fuente.appendChild(document.createTextNode(t.fuente + (t.fuenteHref ? " · " : "")));
      if (t.fuente && t.fuenteHref) {
        var a = el("a", "", "ver ficha");
        a.href = t.fuenteHref;
        fuente.appendChild(a);
      }
      tarjeta.classList.remove("is-girada");
      girar.setAttribute("aria-pressed", "false");
      girar.textContent = "Ver definición";
      contador.textContent = (i + 1) + " / " + orden.length;
      ant.disabled = i === 0;
      sig.disabled = i === orden.length - 1;
    }

    function girarTarjeta() {
      var on = !tarjeta.classList.contains("is-girada");
      tarjeta.classList.toggle("is-girada", on);
      girar.setAttribute("aria-pressed", String(on));
      girar.textContent = on ? "Ver término" : "Ver definición";
      if (on) {
        vistas[orden[i].id] = true;
        if (!avisoRecorrido && Object.keys(vistas).length === orden.length) {
          avisoRecorrido = true;
          logro("repaso-tarjetas-recorrido");
        }
      }
    }

    girar.addEventListener("click", girarTarjeta);
    tarjeta.addEventListener("click", function (e) {
      if (e.target.closest && e.target.closest("a")) return;
      girarTarjeta();
    });
    ant.addEventListener("click", function () { if (i > 0) { i--; pintar(); } });
    sig.addEventListener("click", function () { if (i < orden.length - 1) { i++; pintar(); } });
    barajarBtn.addEventListener("click", function () {
      orden = barajar(terminos); i = 0; pintar();
      barajarBtn.blur();
    });
    caja.addEventListener("keydown", function (e) {
      if (e.target.tagName === "A") return;
      if (e.key === "ArrowLeft" && i > 0) { i--; pintar(); }
      if (e.key === "ArrowRight" && i < orden.length - 1) { i++; pintar(); }
    });

    caja.appendChild(marco);
    caja.appendChild(controles);
    pintar();
    return caja;
  }

  function construirQuiz(terminos) {
    var caja = el("div", "rep-panel");
    caja.setAttribute("data-panel", "quiz");
    caja.hidden = true;
    var pool = terminos.filter(sirveParaQuiz);
    if (pool.length < MIN_TERMINOS) return null;

    var preguntas = [];
    var n = 0, aciertos = 0, actual = 0, contestada = false, primeraRonda = true;

    var progreso = el("p", "rep-progreso");
    progreso.setAttribute("aria-live", "polite");
    var pregunta = el("p", "rep-pregunta", "¿Qué término define esto?");
    var citaDef = el("blockquote", "rep-def-pregunta");
    var opciones = el("div", "rep-opciones");
    opciones.setAttribute("role", "group");
    opciones.setAttribute("aria-label", "Respuestas");
    var feedback = el("div", "rep-feedback");
    feedback.setAttribute("aria-live", "polite");
    var siguiente = el("button", "btn rep-btn rep-siguiente", "Siguiente");
    siguiente.type = "button";
    siguiente.hidden = true;
    var resultado = el("div", "rep-resultado");
    resultado.hidden = true;
    var repetir = el("button", "btn rep-btn", "Otra ronda");
    repetir.type = "button";

    var cuerpo = el("div", "rep-quiz");
    cuerpo.appendChild(progreso); cuerpo.appendChild(pregunta); cuerpo.appendChild(citaDef);
    cuerpo.appendChild(opciones); cuerpo.appendChild(feedback);
    var acciones = el("div", "rep-quiz-acciones");
    acciones.appendChild(siguiente);
    cuerpo.appendChild(acciones);
    caja.appendChild(cuerpo);
    resultado.appendChild(repetir);
    caja.appendChild(resultado);

    function nuevaRonda() {
      var base = barajar(pool).slice(0, Math.min(PREGUNTAS, pool.length));
      preguntas = base.map(function (t) {
        var otros = barajar(terminos.filter(function (x) { return x.nombre !== t.nombre; }))
          .slice(0, 3);
        return { correcta: t, opciones: barajar([t].concat(otros)) };
      });
      n = preguntas.length; aciertos = 0; actual = 0;
      cuerpo.hidden = false; resultado.hidden = true;
      pintarPregunta();
    }

    function pintarPregunta() {
      var p = preguntas[actual];
      contestada = false;
      progreso.textContent = "Pregunta " + (actual + 1) + " de " + n;
      citaDef.textContent = p.correcta.def;
      opciones.textContent = "";
      p.opciones.forEach(function (t) {
        var b = el("button", "rep-opcion", t.nombre);
        b.type = "button";
        b.addEventListener("click", function () { responder(b, t); });
        opciones.appendChild(b);
      });
      feedback.textContent = "";
      siguiente.hidden = true;
      siguiente.textContent = actual === n - 1 ? "Ver resultado" : "Siguiente";
    }

    function responder(boton, elegida) {
      if (contestada) return;
      contestada = true;
      var p = preguntas[actual];
      var acierto = elegida.nombre === p.correcta.nombre;
      if (acierto) aciertos++;
      Array.prototype.forEach.call(opciones.children, function (b) {
        b.disabled = true;
        if (b.textContent === p.correcta.nombre) b.classList.add("is-ok");
      });
      if (!acierto) boton.classList.add("is-mal");
      feedback.textContent = "";
      feedback.appendChild(el("p", "", acierto ? "Correcto." : "Era «" + p.correcta.nombre + "»."));
      var enlace = el("a", "rep-ficha", "Ver «" + p.correcta.nombre + "» en el glosario");
      enlace.href = PREFIJO + p.correcta.id;
      feedback.appendChild(enlace);
      siguiente.hidden = false;
      siguiente.focus();
    }

    siguiente.addEventListener("click", function () {
      if (actual < n - 1) { actual++; pintarPregunta(); }
      else { terminarRonda(); }
    });

    function terminarRonda() {
      cuerpo.hidden = true;
      resultado.hidden = false;
      resultado.textContent = "";
      resultado.appendChild(el("p", "rep-marcador", aciertos + " de " + n + " acertadas"));
      resultado.appendChild(el("p", "rep-consejo", aciertos === n
        ? "Perfecto. Ya las tienes."
        : "Repasa las que fallaste en el glosario: cada una enlaza a su ficha."));
      resultado.appendChild(repetir);
      if (primeraRonda) { primeraRonda = false; logro("repaso-quiz-primero"); }
      if (aciertos === n) logro("repaso-quiz-perfecto");
    }

    repetir.addEventListener("click", nuevaRonda);
    nuevaRonda();
    return caja;
  }

  function construirCabecera(titulo, intro) {
    var cab = el("div", "rep-cabecera");
    var h = el("h2", "rep-titulo", titulo);
    h.id = "repaso-titulo";
    cab.appendChild(h);
    cab.appendChild(el("p", "rep-intro", intro));
    host.setAttribute("aria-labelledby", "repaso-titulo");
    return cab;
  }

  function montar(terminos) {
    var quiz = construirQuiz(terminos);
    if (!quiz) { host.hidden = true; return; }
    host.textContent = "";

    if (esGlosario) {
      host.appendChild(construirCabecera(
        "Repaso del glosario",
        "Dos formas de repasar: las tarjetas para recordar cada término y un mini-quiz que sale de sus definiciones. Cada respuesta te lleva a su ficha."));
      var pestanas = el("div", "rep-pestanas");
      pestanas.setAttribute("role", "group");
      pestanas.setAttribute("aria-label", "Modo de repaso");
      var bTar = el("button", "rep-pestana", "Tarjetas");
      var bQuiz = el("button", "rep-pestana", "Mini-quiz");
      bTar.type = bQuiz.type = "button";
      bTar.setAttribute("aria-pressed", "true");
      bQuiz.setAttribute("aria-pressed", "false");
      pestanas.appendChild(bTar); pestanas.appendChild(bQuiz);
      host.appendChild(pestanas);

      var tarjetas = construirTarjetas(terminos);
      tarjetas.hidden = false;
      host.appendChild(tarjetas);
      host.appendChild(quiz);

      function cambiar(a) {
        var tar = a === "tarjetas";
        tarjetas.hidden = !tar;
        quiz.hidden = tar;
        bTar.setAttribute("aria-pressed", String(tar));
        bQuiz.setAttribute("aria-pressed", String(!tar));
      }
      bTar.addEventListener("click", function () { cambiar("tarjetas"); });
      bQuiz.addEventListener("click", function () { cambiar("quiz"); });
    } else {
      host.appendChild(construirCabecera(
        "Pon a prueba lo que sabes",
        "Cinco preguntas sacadas de las definiciones del glosario. Cada respuesta enlaza a su ficha."));
      quiz.hidden = false;
      host.appendChild(quiz);
      var mas = el("p", "rep-mas");
      var enl = el("a", "rep-ficha", "Más términos con tarjetas en el glosario");
      enl.href = "glosario.html#repaso";
      mas.appendChild(enl);
      host.appendChild(mas);
    }
  }

  function cargar(cb) {
    if (document.querySelector("article.term")) return cb(leerTerminos(document));
    fetch("glosario.html", { credentials: "same-origin" })
      .then(function (r) { if (!r.ok) throw new Error(r.status); return r.text(); })
      .then(function (html) {
        cb(leerTerminos(new DOMParser().parseFromString(html, "text/html")));
      })
      .catch(function () { cb([]); });
  }

  cargar(function (terminos) {
    if (terminos.length < MIN_TERMINOS) { host.hidden = true; return; }
    montar(terminos);
  });
})();
