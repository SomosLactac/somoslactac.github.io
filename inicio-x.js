/* Inicio: «Empieza por tu caso». Sin datos guardados: la elección vive solo en esta visita.
   Dispara lactac:logro (lo recoge el hilo de progreso). Sin scripts en línea (CSP). */
(function () {
  var root = document.querySelector("[data-tu-caso]");
  if (!root) return;

  var salida = root.querySelector("[data-tc-salida]");
  var botones = root.querySelectorAll("[data-tc]");
  var reset = root.querySelector("[data-tc-reset]");
  var paso = root.querySelector("[data-tc-paso]");

  // Solo enlaces a fichas que ya existen en la web. Ningún dato nuevo.
  var RUTAS = {
    resistencia: {
      titulo: "Tu tema es el motor",
      texto: "Qué pone la energía en un esfuerzo largo y cómo se miden tus zonas.",
      enlaces: [
        ["por-deporte.html#ritmo-running", "¿Qué decide tu ritmo al correr?"],
        ["aprende.html#vo2-max-todo", "¿El VO2 máx lo es todo?"],
        ["glosario.html#umbral-de-lactato", "¿Qué es el umbral de lactato?"]
      ]
    },
    fuerza: {
      titulo: "Tu tema es la adaptación",
      texto: "Por qué progresas en fuerza, o por qué te estancas, y qué hacer con las agujetas.",
      enlaces: [
        ["por-deporte.html#progresar-fuerza", "¿Qué te hace progresar en fuerza?"],
        ["aprende.html#mismo-peso", "¿Qué pasa si entrenas siempre con el mismo peso?"],
        ["aprende.html#agujetas", "¿Qué funciona de verdad contra las agujetas?"]
      ]
    },
    hyrox: {
      titulo: "Tu tema es el esfuerzo mixto",
      texto: "Qué parte de tu tiempo se va en correr y de dónde sale la energía a tope.",
      enlaces: [
        ["por-deporte.html#tu-hyrox", "Tu Hyrox: ¿cuánto de tu tiempo es correr?"],
        ["por-deporte.html#tiempo-hyrox", "¿Qué decide tu tiempo en Hyrox?"],
        ["aprende.html#a-tope", "¿De dónde sale la energía en un esfuerzo a tope?"]
      ]
    },
    equipo: {
      titulo: "Tu tema es el partido",
      texto: "Qué pide un partido de balonmano y qué hace que lances más fuerte.",
      enlaces: [
        ["por-deporte.html#partido-balonmano", "¿Qué pide un partido de balonmano?"],
        ["por-deporte.html#lanzamiento-balonmano", "¿Qué hace que lances más fuerte?"],
        ["aprende.html#agujetas", "¿Qué funciona de verdad contra las agujetas?"]
      ]
    }
  };

  function limpia(nodo) {
    while (nodo.firstChild) nodo.removeChild(nodo.firstChild);
  }

  function pinta(clave) {
    var r = RUTAS[clave];
    limpia(salida);
    if (!r) {
      salida.hidden = true;
      if (paso) paso.textContent = "Paso 1 de 2: elige tu caso";
      return;
    }
    var h = document.createElement("h3");
    h.className = "tc-titulo";
    h.textContent = r.titulo;
    var p = document.createElement("p");
    p.className = "tc-texto";
    p.textContent = r.texto;
    var ul = document.createElement("ol");
    ul.className = "tc-ruta";
    r.enlaces.forEach(function (e, i) {
      var li = document.createElement("li");
      li.style.setProperty("--i", String(i));
      var a = document.createElement("a");
      a.href = e[0];
      a.textContent = e[1];
      li.appendChild(a);
      ul.appendChild(li);
    });
    var cierre = document.createElement("p");
    cierre.className = "tc-cierre";
    cierre.append("¿Quieres lo nuevo de tu caso? ");
    var c = document.createElement("a");
    c.href = "#comunidad";
    c.textContent = "Únete a la comunidad";
    cierre.appendChild(c);
    cierre.append(".");
    salida.appendChild(h);
    salida.appendChild(p);
    salida.appendChild(ul);
    salida.appendChild(cierre);
    salida.hidden = false;
    if (paso) paso.textContent = "Paso 2 de 2: tu ruta";
  }

  function marca(clave) {
    botones.forEach(function (b) {
      b.setAttribute("aria-pressed", b.getAttribute("data-tc") === clave ? "true" : "false");
    });
    root.setAttribute("data-tc-elegido", clave || "");
  }

  botones.forEach(function (b) {
    b.addEventListener("click", function () {
      var clave = b.getAttribute("data-tc");
      marca(clave);
      pinta(clave);
      window.dispatchEvent(new CustomEvent("lactac:logro", {
        detail: { id: "perfil-inicio", tipo: clave }
      }));
      var quieto = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      salida.scrollIntoView({ behavior: quieto ? "auto" : "smooth", block: "nearest" });
    });
  });

  if (reset) {
    reset.addEventListener("click", function () {
      marca(null);
      pinta(null);
      root.querySelector("[data-tc]").focus();
    });
  }

  salida.hidden = true;
})();
