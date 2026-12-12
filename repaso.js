/* Lactac: recorrido del glosario en tarjetas (sin preguntas ni puntuación).
   Lo carga glosario.html. Todo sale de cada término: su nombre, el primer párrafo (definición) y su fuente.
   No guarda nada. Solo emite 'lactac:logro' con id 'repaso-tarjetas-recorrido' cuando se han girado todas. */
(function () {
  "use strict";

  var host = document.querySelector("[data-repaso]");
  if (!host) return;

  var avisado = false;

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

  function leerTerminos() {
    var out = [];
    document.querySelectorAll("article.term").forEach(function (art) {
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

  function montar(terminos) {
    var vistas = {};
    var orden = terminos.slice();
    var i = 0;

    host.textContent = "";
    var cab = el("div", "rep-cabecera");
    var titulo = el("h2", "rep-titulo", "Recorre el glosario");
    titulo.id = "repaso-titulo";
    cab.appendChild(titulo);
    cab.appendChild(el("p", "rep-intro", "Pasa las tarjetas a tu ritmo. Cada una lleva la definición y de dónde sale."));
    host.appendChild(cab);
    host.setAttribute("aria-labelledby", "repaso-titulo");

    var marco = el("div", "rep-marco");
    var tarjeta = el("div", "rep-tarjeta");
    var giro = el("div", "rep-giro");
    var frente = el("div", "rep-cara rep-frente");
    frente.appendChild(el("span", "rep-etiqueta", "Término"));
    var nombre = el("span", "rep-nombre");
    frente.appendChild(nombre);
    frente.appendChild(el("span", "rep-pista", "Pulsa «Ver definición» para girarla"));
    var dorso = el("div", "rep-cara rep-dorso");
    var def = el("p", "rep-def");
    var fuente = el("p", "rep-fuente");
    dorso.appendChild(def);
    dorso.appendChild(fuente);
    giro.appendChild(frente);
    giro.appendChild(dorso);
    tarjeta.appendChild(giro);
    marco.appendChild(tarjeta);
    host.appendChild(marco);

    var controles = el("div", "rep-controles");
    var ant = el("button", "btn-ghost rep-btn", "Anterior");
    var girar = el("button", "btn rep-btn rep-girar", "Ver definición");
    var sig = el("button", "btn-ghost rep-btn", "Siguiente");
    var mezclar = el("button", "btn-ghost rep-btn", "Barajar");
    var contador = el("span", "rep-contador");
    ant.type = girar.type = sig.type = mezclar.type = "button";
    girar.setAttribute("aria-pressed", "false");
    controles.appendChild(ant);
    controles.appendChild(girar);
    controles.appendChild(sig);
    controles.appendChild(mezclar);
    controles.appendChild(contador);
    host.appendChild(controles);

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
        if (!avisado && Object.keys(vistas).length === orden.length) {
          avisado = true;
          document.dispatchEvent(new CustomEvent("lactac:logro", {
            detail: { id: "repaso-tarjetas-recorrido" }, bubbles: true
          }));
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
    mezclar.addEventListener("click", function () { orden = barajar(terminos); i = 0; pintar(); mezclar.blur(); });
    host.addEventListener("keydown", function (e) {
      if (e.target.tagName === "A") return;
      if (e.key === "ArrowLeft" && i > 0) { i--; pintar(); }
      if (e.key === "ArrowRight" && i < orden.length - 1) { i++; pintar(); }
    });

    pintar();
  }

  var terminos = leerTerminos();
  if (terminos.length < 2) { host.hidden = true; return; }
  montar(terminos);
})();
