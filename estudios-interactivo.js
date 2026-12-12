/* Estudios interactivo: buscador, filtro «Para ti» por deporte, fichas que se
   despliegan y estudios relacionados. Todo sale de lo que ya dice cada ficha
   («Lo usamos en», encabezados y fuente). No guarda nada en el navegador. */
(function () {
  "use strict";

  var articulos = Array.prototype.slice.call(document.querySelectorAll("article.study, article.study-featured"));
  var subnav = document.querySelector(".subnav[aria-label='Pilares']");
  if (!articulos.length || !subnav) return;

  var grupos = Array.prototype.slice.call(document.querySelectorAll(".study-group"));
  var SIEMPRE_VISIBLES = ["quién participó", "qué salió"];
  var DEPORTES = [
    { id: "todo", label: "Cualquiera", anclas: null },
    { id: "correr", label: "Correr", anclas: ["running"] },
    { id: "fuerza", label: "Fuerza", anclas: ["fuerza"] },
    { id: "hyrox", label: "Hyrox", anclas: ["tu-hyrox", "tiempo-hyrox"] },
    { id: "balonmano", label: "Balonmano", anclas: ["lanzamiento-balonmano", "partido-balonmano"] }
  ];

  function sinAcentos(s) {
    return s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/\s+/g, " ");
  }
  function usosDe(a) {
    return Array.prototype.slice.call(a.querySelectorAll(".study-uses a"))
      .map(function (x) { return x.getAttribute("href") || ""; });
  }
  function ancla(h) { var i = h.indexOf("#"); return i < 0 ? "" : h.slice(i + 1); }
  function encabezado(bloque) {
    var h = bloque.querySelector("h4");
    return h ? sinAcentos(h.textContent).trim() : "";
  }
  function avisa(id, tipo) {
    window.dispatchEvent(new CustomEvent("lactac:logro", { detail: { id: id, tipo: tipo } }));
  }

  var indice = new Map();
  articulos.forEach(function (a) { indice.set(a, sinAcentos(a.textContent)); });

  /* ---------- Barra: buscador, chips y contador ---------- */
  var barra = document.createElement("div");
  barra.className = "ei-barra wrap";
  barra.setAttribute("role", "search");
  barra.innerHTML =
    '<label class="ei-buscar"><span class="ei-solo-lector">Buscar en los estudios</span>' +
    '<input type="search" id="ei-buscar" autocomplete="off" placeholder="Busca un tema, un autor o un deporte"></label>' +
    '<div class="ei-para-ti"><p class="ei-etiq">¿Qué entrenas? <span class="ei-etiq-ayuda">Muestra los estudios que usamos en esa sección</span></p><div class="ei-chips" role="group" aria-label="Estudios que usamos en cada deporte"></div></div>' +
    '<div class="ei-acciones"><p class="ei-contador" aria-live="polite"></p>' +
    '<button type="button" class="ei-todas" aria-expanded="false">Desplegar todas las fichas</button>' +
    '<button type="button" class="ei-limpiar" hidden>Quitar filtros</button></div>';
  subnav.parentNode.insertBefore(barra, subnav.nextSibling);

  var input = barra.querySelector("#ei-buscar");
  var chips = barra.querySelector(".ei-chips");
  var contador = barra.querySelector(".ei-contador");
  var limpiar = barra.querySelector(".ei-limpiar");
  var todas = barra.querySelector(".ei-todas");
  var estado = { texto: "", deporte: "todo" };

  var botones = DEPORTES.map(function (d) {
    var b = document.createElement("button");
    b.type = "button";
    b.className = "ei-chip";
    b.dataset.deporte = d.id;
    b.setAttribute("aria-pressed", d.id === "todo" ? "true" : "false");
    chips.appendChild(b);
    b.addEventListener("click", function () { estado.deporte = d.id; sincroniza(); aplica(); });
    return { b: b, d: d };
  });

  function cuentaDeporte(d) {
    if (!d.anclas) return articulos.length;
    return articulos.filter(function (a) {
      return usosDe(a).some(function (h) { return d.anclas.indexOf(ancla(h)) > -1; });
    }).length;
  }
  botones.forEach(function (o) {
    o.b.textContent = o.d.label + (o.d.anclas ? " (" + cuentaDeporte(o.d) + ")" : "");
  });

  function sincroniza() {
    botones.forEach(function (o) { o.b.setAttribute("aria-pressed", String(o.d.id === estado.deporte)); });
    if (input.value !== estado.texto) input.value = estado.texto;
  }

  function coincide(a) {
    var d = DEPORTES.filter(function (x) { return x.id === estado.deporte; })[0];
    if (d && d.anclas) {
      var usa = usosDe(a).some(function (h) { return d.anclas.indexOf(ancla(h)) > -1; });
      if (!usa) return false;
    }
    if (estado.texto) {
      var partes = sinAcentos(estado.texto).split(" ").filter(Boolean);
      var txt = indice.get(a);
      if (!partes.every(function (p) { return txt.indexOf(p) > -1; })) return false;
    }
    return true;
  }

  function aplica() {
    var visibles = 0;
    articulos.forEach(function (a) {
      var ok = coincide(a);
      a.classList.toggle("ei-oculto", !ok);
    });
    grupos.forEach(function (g) {
      var hijos = Array.prototype.slice.call(g.querySelectorAll("article.study, article.study-featured"));
      var enGrupo = hijos.filter(function (a) { return !a.classList.contains("ei-oculto"); }).length;
      g.classList.toggle("ei-vacio", enGrupo === 0);
      if (!g.hidden) visibles += enGrupo;
    });
    var total = articulos.filter(function (a) { return !a.closest(".study-group[hidden]"); }).length;
    var filtrado = !!estado.texto || estado.deporte !== "todo";
    limpiar.hidden = !filtrado;
    if (filtrado) {
      contador.textContent = visibles
        ? "Mostrando " + visibles + " de " + total + " estudios."
        : "Ningún estudio coincide con este filtro. Prueba con otra palabra o quita el deporte.";
    } else {
      contador.textContent = "";
    }
  }

  limpiar.addEventListener("click", function () {
    estado.texto = ""; estado.deporte = "todo"; sincroniza(); aplica(); input.focus();
  });
  todas.addEventListener("click", function () {
    var abre = todas.getAttribute("aria-expanded") !== "true";
    todas.setAttribute("aria-expanded", String(abre));
    todas.textContent = abre ? "Plegar todas las fichas" : "Desplegar todas las fichas";
    articulos.forEach(function (a) {
      var btn = secciones[a.id];
      if (!btn || a.classList.contains("ei-oculto") || a.classList.contains("ei-abierta") === abre) return;
      alterna(a, btn, false);
    });
  });

  var temporizador = null;
  input.addEventListener("input", function () {
    estado.texto = input.value;
    clearTimeout(temporizador);
    temporizador = setTimeout(aplica, 120);
  });
  // El filtro por pilar (initStudyFilter) oculta grupos; volvemos a contar cuando cambia
  var vigila = new MutationObserver(aplica);
  grupos.forEach(function (g) { vigila.observe(g, { attributes: true, attributeFilter: ["hidden"] }); });

  /* ---------- Fichas que se despliegan ---------- */
  var secciones = {};
  articulos.forEach(function (a) {
    var bloques = Array.prototype.slice.call(a.querySelectorAll(":scope > .ficha-block"));
    var plegables = bloques.filter(function (b) {
      return SIEMPRE_VISIBLES.indexOf(encabezado(b)) < 0;
    });
    if (!bloques.length || !plegables.length) return;
    plegables.forEach(function (b) { b.classList.add("ei-plegable"); });

    var id = a.id;
    var h3 = a.querySelector("h3");
    var btn = document.createElement("button");
    btn.type = "button";
    btn.className = "ei-leer";
    btn.setAttribute("aria-expanded", "false");
    btn.setAttribute("aria-controls", id);
    btn.dataset.n = String(plegables.length);
    btn.textContent = "Leer la ficha completa (" + plegables.length + " apartados más)";
    h3.insertAdjacentElement("afterend", btn);
    secciones[id] = btn;

    // Estudios relacionados: los que comparten algún «Lo usamos en»
    var mios = usosDe(a).map(ancla);
    var puntuados = articulos
      .filter(function (o) { return o !== a; })
      .map(function (o) {
        var comunes = usosDe(o).map(ancla).filter(function (x) { return mios.indexOf(x) > -1; }).length;
        return { o: o, n: comunes };
      })
      .filter(function (x) { return x.n > 0; })
      .sort(function (x, y) { return y.n - x.n; })
      .slice(0, 3);
    if (puntuados.length) {
      var nav = document.createElement("nav");
      nav.className = "ei-relacionados ei-plegable";
      nav.setAttribute("aria-label", "Estudios relacionados con este");
      var lista = puntuados.map(function (x) {
        var t = x.o.querySelector("h3");
        return '<li><a href="#' + x.o.id + '">' + (t ? t.textContent : x.o.id) + "</a></li>";
      }).join("");
      nav.innerHTML = '<p class="ei-rel-titulo">Estudios relacionados</p><ul>' + lista + "</ul>";
      var uses = a.querySelector(".study-uses");
      if (uses) uses.insertAdjacentElement("beforebegin", nav);
      else a.appendChild(nav);
      nav.querySelectorAll("a").forEach(function (enlace) {
        enlace.addEventListener("click", function () {
          // Si el destino está escondido por el filtro, se quita el filtro antes de ir
          estado.texto = ""; estado.deporte = "todo"; sincroniza(); aplica();
        });
      });
    }

    btn.addEventListener("click", function () { alterna(a, btn, true); });
  });

  function alterna(a, btn, notifica) {
    var abre = !a.classList.contains("ei-abierta");
    a.classList.toggle("ei-abierta", abre);
    btn.setAttribute("aria-expanded", String(abre));
    btn.textContent = abre
      ? "Plegar la ficha"
      : "Leer la ficha completa (" + btn.dataset.n + " apartados más)";
    if (abre && notifica) avisa(a.id, "abrir");
  }

  function abreDestino() {
    var t = location.hash && document.getElementById(location.hash.slice(1));
    if (!t || !t.matches("article.study, article.study-featured")) return;
    if (t.classList.contains("ei-oculto")) {
      estado.texto = ""; estado.deporte = "todo"; sincroniza(); aplica();
    }
    var btn = secciones[t.id];
    if (btn && !t.classList.contains("ei-abierta")) alterna(t, btn, true);
  }
  window.addEventListener("hashchange", abreDestino);

  // Si la página llega con un estudio en la dirección, se abre
  if (location.hash) abreDestino();
  aplica();
})();
