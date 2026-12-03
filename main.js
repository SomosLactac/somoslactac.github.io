(function () {
  "use strict";

  var $ = function (s, scope) { return (scope || document).querySelector(s); };
  var $$ = function (s, scope) { return Array.prototype.slice.call((scope || document).querySelectorAll(s)); };
  var reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;

  function safe(fn, name) { try { fn(); } catch (e) { console.warn("[" + name + "]", e); } }

  function initNav() {
    var nav = $("[data-nav]");
    if (!nav) return;
    var update = function () { nav.classList.toggle("is-solid", window.scrollY > 24); };
    window.addEventListener("scroll", update, { passive: true });
    update();
  }

  function initMenu() {
    var nav = $("[data-nav]");
    var toggle = $("[data-menu-toggle]");
    if (!nav || !toggle) return;
    var set = function (open) {
      nav.classList.toggle("is-open", open);
      toggle.setAttribute("aria-expanded", String(open));
      toggle.textContent = open ? "Cerrar" : "Menú";
    };
    toggle.addEventListener("click", function () { set(!nav.classList.contains("is-open")); });
    $$(".nav-links a", nav).forEach(function (a) { a.addEventListener("click", function () { set(false); }); });
  }

  // Dibuja las curvas de una gráfica y, al final, muestra sus etiquetas.
  // Sin JavaScript o con movimiento reducido, las gráficas ya se ven completas.
  function chartTimeline(svg, vars) {
    var tl = gsap.timeline(vars);
    // autoRound: false porque GSAP redondea los píxeles y la curva saltaría de golpe en vez de dibujarse
    tl.fromTo($$(".draw", svg), { strokeDashoffset: 1.05 }, { strokeDashoffset: 0, autoRound: false, duration: 1, ease: "none", stagger: 0.08 }, 0);
    var after = $$(".after", svg);
    if (after.length) tl.from(after, { opacity: 0, duration: 0.2, ease: "none", stagger: 0.03 }, 0.55);
    return tl;
  }

  // La firma de la web: la curva del hero se dibuja al cargar
  function initHeroCurve() {
    var svg = $('[data-chart="load"]');
    if (svg) chartTimeline(svg, { delay: 0.2, defaults: { ease: "none" } }).duration(2);
  }

  // Las gráficas de los pilares se dibujan al hacer scroll
  function initScrollCharts() {
    $$('[data-chart="scroll"]').forEach(function (svg) {
      chartTimeline(svg, {
        scrollTrigger: { trigger: svg, start: "top 88%", end: "top 30%", scrub: 0.5 }
      });
    });
  }

  // Las barras crecen al hacer scroll y su número cuenta a la vez, de 0 a su valor.
  // Los valores sin número («Sin efecto») se quedan como están.
  function initBars() {
    $$("[data-bars]").forEach(function (fig) {
      var tl = gsap.timeline({ scrollTrigger: { trigger: fig, start: "top 85%", end: "top 40%", scrub: 0.5 } });
      $$(".bar-row", fig).forEach(function (row, i) {
        var bar = $(".bar", row), val = $(".bar-value", row);
        if (bar) tl.from(bar, { scaleX: 0, ease: "none", duration: 0.5 }, i * 0.12);
        var txt = val ? val.textContent : "";
        if (!/\d/.test(txt)) return;
        // Cuentan todos los números del valor a la vez (también los dos de un rango como «210–420 mg»)
        var o = { k: 0 };
        var show = function () {
          val.textContent = txt.replace(/\d+(?:,\d+)?/g, function (n) {
            var d = (n.split(",")[1] || "").length;
            return (parseFloat(n.replace(",", ".")) * o.k).toLocaleString("es-ES", { minimumFractionDigits: d, maximumFractionDigits: d, useGrouping: false });
          });
        };
        tl.to(o, { k: 1, ease: "none", duration: 0.5, onUpdate: show }, i * 0.12);
        show();
      });
    });
  }

  // Los bloques que aún no se ven entran deslizándose hacia arriba al llegar a ellos, escalonados.
  // Lo que ya se ve al cargar no se toca, para que no parpadee.
  function initReveal() {
    var SEL = "main h2, .news-item, .pillar-card, .study, .ficha-text > h3, .ficha-block, .ficha > figure, .term, .tool, .join-form, .idea p, .fuentes";
    var all = $$(SEL);
    var els = all.filter(function (el) {
      var up = el.parentElement && el.parentElement.closest(SEL);
      return !up && el.getBoundingClientRect().top > window.innerHeight * 0.92;
    });
    if (!els.length) return;
    gsap.set(els, { opacity: 0, y: 28 });
    ScrollTrigger.batch(els, {
      start: "top 92%", once: true,
      onEnter: function (batch) {
        gsap.to(batch, { opacity: 1, y: 0, duration: 0.7, ease: "power3.out", stagger: 0.08, clearProps: "opacity,transform" });
      }
    });
  }

  // Calculadoras de herramientas.html: calculan al escribir, sin enviar nada
  function initTools() {
    var fmt = function (n, d) { return n.toLocaleString("es-ES", { minimumFractionDigits: d, maximumFractionDigits: d }); };
    var num = function (form, name) {
      var el = form.elements[name];
      if (!el || el.value === "") return null;
      var v = parseFloat(String(el.value).replace(",", "."));
      return isFinite(v) ? v : NaN;
    };
    // Repeticiones medias a cada % del 1RM (Nuzzo et al., 2024, Sports Med, figuras 2 a 4).
    // Se añade el punto que define el propio 1RM: al 100 % se hace 1 repetición.
    var PCT = [100, 95, 90, 85, 80, 75, 70, 65, 60, 55, 50];
    var REPS = {
      general: [1, 3.28, 4.94, 7.15, 9.75, 12.37, 14.80, 17.11, 19.53, 22.43, 25.99],
      banca: [1, 2.59, 4.11, 6.23, 8.82, 11.51, 14.08, 16.59, 19.34, 22.79, 27.25],
      prensa: [1, 7.04, 8.69, 10.69, 13.05, 15.79, 18.96, 22.59, 26.74, 31.47, 36.86]
    };
    var NAMES = { general: "la tabla general", banca: "la tabla de press de banca", prensa: "la tabla de prensa de piernas" };
    var pctFromReps = function (ex, r) {
      var reps = REPS[ex] || REPS.general;
      for (var i = 1; i < reps.length; i++) {
        if (r <= reps[i]) {
          var t = (r - reps[i - 1]) / (reps[i] - reps[i - 1]);
          return PCT[i - 1] + t * (PCT[i] - PCT[i - 1]);
        }
      }
      return PCT[PCT.length - 1];
    };
    var calc = {
      "1rm": function (f) {
        var p = num(f, "peso"), r = num(f, "reps");
        var ex = f.elements.ejercicio ? f.elements.ejercicio.value : "general";
        if (p === null || r === null) return [null, "Rellena el peso y las repeticiones."];
        if (!(p > 0) || p > 500) return [false, "Escribe un peso entre 1 y 500 kg."];
        if (!(r >= 1 && r <= 10) || Math.round(r) !== r) return [false, "Usa una serie de 1 a 10 repeticiones."];
        var pct = pctFromReps(ex, r);
        var html = "<strong>" + fmt(p / (pct / 100), 1) + " kg</strong>1RM estimado (" + fmt(pct, 0) + " % del 1RM según " + NAMES[ex] + ")";
        if (ex === "general") html += "<br>Con la fórmula de Brzycki: " + fmt(p * 36 / (37 - r), 1) + " kg";
        return [true, html];
      },
      subir: function (f) {
        var p = num(f, "peso");
        if (p === null) return [null, "Escribe el peso con el que entrenas."];
        if (!(p > 0) || p > 500) return [false, "Escribe un peso entre 1 y 500 kg."];
        return [true, "<strong>" + fmt(p * 1.02, 1) + "–" + fmt(p * 1.10, 1) + " kg</strong>Siguiente peso a probar"];
      },
      fcmax: function (f) {
        var e = num(f, "edad");
        if (e === null) return [null, "Escribe tu edad."];
        if (!(e >= 18 && e <= 90)) return [false, "La fórmula es para adultos: escribe una edad entre 18 y 90 años."];
        return [true, "<strong>" + fmt(208 - 0.7 * e, 0) + " ppm</strong>Frecuencia cardíaca máxima estimada (Tanaka)<br>Con la fórmula de Nes: " + fmt(211 - 0.64 * e, 0) + " ppm"];
      },
      // Clasificación de la intensidad del ACSM (Garber et al., 2011): % FC máx y % FC de reserva.
      zonas: function (f) {
        var m = num(f, "fcmax"), e = num(f, "edad"), r = num(f, "reposo"), est = false;
        if (m === null) {
          if (e === null) return [null, "Escribe tu FC máxima o tu edad."];
          if (!(e >= 18 && e <= 90)) return [false, "La fórmula es para adultos: escribe una edad entre 18 y 90 años."];
          m = Math.round(208 - 0.7 * e); est = true;
        }
        if (!(m >= 120 && m <= 230)) return [false, "Escribe una FC máxima entre 120 y 230 ppm."];
        if (r !== null && !(r >= 30 && r <= 110 && r < m - 40)) return [false, "Escribe una FC en reposo entre 30 y 110 ppm."];
        var names = ["Muy ligera", "Ligera", "Moderada", "Vigorosa", "Casi máxima"];
        var cuts = r === null ? [57, 64, 77, 96] : [30, 40, 60, 90];
        var hr = function (p) { return Math.round(r === null ? m * p / 100 : r + (m - r) * p / 100); };
        var rows = "";
        for (var i = 0; i < 5; i++) {
          var lo = i === 0 ? null : hr(cuts[i - 1]), hi = i === 4 ? m : hr(cuts[i]) - 1;
          var pct = i === 0 ? "&lt; " + cuts[0] + " %" : i === 4 ? "≥ " + cuts[3] + " %" : cuts[i - 1] + "–" + (cuts[i] - 1) + " %";
          var ppm = i === 0 ? "&lt; " + hr(cuts[0]) : lo + "–" + hi;
          rows += "<tr><th scope=\"row\"><span class=\"tool-zone-n\">Zona " + (i + 1) + "</span>" + names[i] + "</th><td>" + pct + "</td><td>" + ppm + "</td></tr>";
        }
        var head = "<strong>" + m + " ppm</strong>" + (est ? "FC máxima estimada con tu edad (Tanaka)" : "Tu FC máxima") + (r === null ? "" : " · reposo " + fmt(r, 0) + " ppm");
        var table = "<table class=\"tool-zones\"><thead><tr><th scope=\"col\">Intensidad</th><th scope=\"col\">" + (r === null ? "% FC máx" : "% FC reserva") + "</th><th scope=\"col\">ppm</th></tr></thead><tbody>" + rows + "</tbody></table>";
        return [true, head + table];
      }
    };
    // El número grande del resultado cuenta desde el anterior hasta el nuevo en vez de cambiar de golpe.
    // Mientras cuenta, aria-busy evita que el lector de pantalla lea cada paso.
    var NUM = /\d+(?:\.\d{3})*(?:,\d+)?/g;
    var countUp = function (out) {
      var s = out.querySelector("strong");
      cancelAnimationFrame(out._raf);
      if (!s) return;
      var txt = s.textContent, parts = [], to = [], m, last = 0;
      NUM.lastIndex = 0;
      while ((m = NUM.exec(txt))) {
        parts.push(txt.slice(last, m.index));
        var c = m[0].indexOf(",");
        to.push({ v: parseFloat(m[0].replace(/\./g, "").replace(",", ".")), d: c < 0 ? 0 : m[0].length - c - 1 });
        last = NUM.lastIndex;
      }
      parts.push(txt.slice(last));
      var from = out._shown && out._shown.length === to.length ? out._shown : to.map(function () { return 0; });
      out._shown = to.map(function (n) { return n.v; });
      if (reduced || !to.length || from.every(function (v, i) { return v === to[i].v; })) return;
      var t0 = performance.now(), dur = 550;
      out.setAttribute("aria-busy", "true");
      var step = function (t) {
        var k = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - k, 3), html = parts[0];
        to.forEach(function (n, i) { html += fmt(from[i] + (n.v - from[i]) * e, n.d) + parts[i + 1]; });
        s.textContent = html;
        if (k < 1) out._raf = requestAnimationFrame(step);
        else out.removeAttribute("aria-busy");
      };
      out._raf = requestAnimationFrame(step);
    };
    // Cuando sale un resultado nuevo y dejas de escribir, Lac levanta el pulgar (la primera vez, además, habla)
    var lacTimer, lacDijo = false;
    var lacReacts = function () {
      clearTimeout(lacTimer);
      lacTimer = setTimeout(function () {
        if (!window.LAC || !window.LAC.reacciona) return;
        window.LAC.reacciona("pulgar", lacDijo ? "" : "¡Ahí lo tienes!");
        lacDijo = true;
      }, 700);
    };
    $$("[data-tool]").forEach(function (form) {
      var fn = calc[form.getAttribute("data-tool")];
      var out = form.parentNode.querySelector(".tool-result");
      if (!fn || !out) return;
      var lastOk = "";
      var run = function () {
        var res = fn(form);
        out.innerHTML = res[1];
        out.classList.toggle("is-error", res[0] === false);
        if (res[0] === true) {
          countUp(out);
          if (res[1] !== lastOk) { lastOk = res[1]; lacReacts(); }
        } else {
          cancelAnimationFrame(out._raf);
          out.removeAttribute("aria-busy");
        }
      };
      form.addEventListener("input", run);
      form.addEventListener("change", run);
      form.addEventListener("submit", function (e) { e.preventDefault(); run(); });
    });
  }

  // Formularios de mensajes (Contacto y Glosario): se envían a Google Forms sin salir de la página.
  // Google no deja leer la respuesta (no-cors), así que se da por enviado si la petición sale.
  function initMessageForms() {
    $$("form[data-msg-form]").forEach(function (form) {
      var status = $(".msg-status", form);
      var button = $("button[type=submit]", form);
      form.addEventListener("submit", function (e) {
        if (!window.fetch || !window.URLSearchParams || !window.FormData) return; // envío normal a Google
        e.preventDefault();
        button.disabled = true;
        status.textContent = "Enviando…";
        fetch(form.action, { method: "POST", mode: "no-cors", body: new URLSearchParams(new FormData(form)) })
          .then(function () {
            form.reset();
            status.textContent = "¡Recibido! Gracias por escribir.";
          })
          .catch(function () {
            status.textContent = "No se ha podido enviar. Prueba otra vez o escribe a lactac.es@gmail.com.";
          })
          .then(function () { button.disabled = false; });
      });
    });
  }

  // Vídeos en bucle: solo se cargan y se mueven en pantallas de 720 px o más, cuando están a la vista
  // y si no se ha pedido reducir el movimiento. En móvil se queda la imagen fija (poster).
  function initClips() {
    if (reduced || !window.IntersectionObserver || !matchMedia("(min-width: 720px)").matches) return;
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        var v = en.target;
        if (en.isIntersecting) { var p = v.play(); if (p && p.catch) p.catch(function () {}); }
        else v.pause();
      });
    }, { threshold: 0.25 });
    $$("video[data-autoplay]").forEach(function (v) { v.preload = "auto"; io.observe(v); });
  }

  // Glosario en tarjetas que giran: delante el término (con su foto o gráfica y su pilar), detrás la definición.
  // Si llegas con un enlace (glosario.html#1rm o #termino dentro de la página), esa tarjeta sale ya girada.
  // Sin JavaScript, el glosario se ve como una lista normal.
  function initGlossaryCards() {
    var gl = $(".glossary");
    var terms = gl ? $$("article.term", gl) : [];
    if (!terms.length) return;
    var mkBtn = function (text) {
      var b = document.createElement("button");
      b.type = "button"; b.className = "term-flip"; b.textContent = text;
      return b;
    };
    var cards = terms.map(function (t) {
      var h = $("h2", t), body = $(".term-body", t), media = $(".term-photo, .term-figure", t);
      var pilarLink = $$('.term-meta a[href^="aprende.html"]', t).pop();
      var inner = document.createElement("div"), front = document.createElement("div"), back = document.createElement("div");
      inner.className = "term-inner";
      front.className = "term-face term-front";
      back.className = "term-face term-back";
      if (pilarLink) {
        var pil = document.createElement("p");
        pil.className = "term-pilar"; pil.textContent = pilarLink.textContent;
        front.appendChild(pil);
      }
      front.appendChild(h);
      if (media) front.appendChild(media);
      var bOpen = mkBtn("Ver definición"), bBack = mkBtn("Volver");
      bOpen.setAttribute("aria-expanded", "false");
      front.appendChild(bOpen);
      var title = document.createElement("p");
      title.className = "term-back-title"; title.textContent = h.textContent; title.setAttribute("aria-hidden", "true");
      back.appendChild(title);
      if (body) back.appendChild(body);
      back.appendChild(bBack);
      inner.appendChild(front); inner.appendChild(back);
      t.appendChild(inner);
      var card = { el: t, set: function (on, focus) {
        t.classList.toggle("is-flipped", on);
        back.inert = !on;
        bOpen.tabIndex = on ? -1 : 0;
        bOpen.setAttribute("aria-expanded", String(on));
        if (media) media.setAttribute("aria-hidden", String(on));
        if (focus) (on ? bBack : bOpen).focus({ preventScroll: true });
      } };
      card.set(false);
      bOpen.addEventListener("click", function () { card.set(true, true); });
      bBack.addEventListener("click", function () { card.set(false, true); });
      t.addEventListener("click", function (e) {
        if (e.target.closest("a, button") || String(window.getSelection && window.getSelection())) return;
        card.set(!t.classList.contains("is-flipped"));
      });
      return card;
    });

    var tools = document.createElement("div");
    tools.className = "glossary-tools";
    var all = document.createElement("button");
    all.type = "button"; all.className = "term-flip"; all.textContent = "Ver todas las definiciones";
    all.setAttribute("aria-pressed", "false");
    var hint = document.createElement("p");
    hint.textContent = "Toca una tarjeta para darle la vuelta.";
    tools.appendChild(all); tools.appendChild(hint);
    gl.insertBefore(tools, terms[0]);
    all.addEventListener("click", function () {
      var on = all.getAttribute("aria-pressed") !== "true";
      all.setAttribute("aria-pressed", String(on));
      all.textContent = on ? "Volver a las tarjetas" : "Ver todas las definiciones";
      cards.forEach(function (c) { c.set(on); });
    });

    var openHash = function () {
      var id = decodeURIComponent(location.hash.slice(1));
      cards.forEach(function (c) { if (id && c.el.id === id) c.set(true); });
    };
    openHash();
    window.addEventListener("hashchange", openHash);
    gl.classList.add("is-cards");
  }

  // Fichas de Estudios y tarjetas de pilares: se inclinan un poco hacia el ratón.
  // Solo con ratón (en móvil no hay «pasar por encima») y sin movimiento reducido.
  function initTilt() {
    if (reduced || !matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    $$(".study, .pillar-card").forEach(function (c) {
      var raf;
      c.classList.add("is-tilt");
      c.addEventListener("pointermove", function (e) {
        var b = c.getBoundingClientRect();
        var x = (e.clientX - b.left) / b.width - 0.5, y = (e.clientY - b.top) / b.height - 0.5;
        var max = Math.min(5, 1800 / b.width); // las fichas anchas se inclinan menos
        cancelAnimationFrame(raf);
        raf = requestAnimationFrame(function () {
          c.style.transform = "perspective(1000px) rotateX(" + (-y * max).toFixed(2) + "deg) rotateY(" + (x * max).toFixed(2) + "deg) translateY(-4px)";
        });
      });
      c.addEventListener("pointerleave", function () { cancelAnimationFrame(raf); c.style.transform = ""; });
    });
  }

  // Portada: el lema corre por una curva de lactato (plana y luego se dispara).
  // Es decorativo (aria-hidden): sin JavaScript no sale, y con movimiento reducido se queda quieto.
  function initTicker() {
    var box = $("[data-ticker]");
    if (!box) return;
    var NS = "http://www.w3.org/2000/svg";
    var FRASE = ["Entiende", "Aplica", "Progresa", "Cada dato, con su fuente"];
    var svg = document.createElementNS(NS, "svg");
    svg.setAttribute("focusable", "false");
    var curva = document.createElementNS(NS, "path");
    curva.id = "ticker-curva";
    curva.setAttribute("class", "ticker-line");
    var texto = document.createElementNS(NS, "text");
    texto.setAttribute("class", "ticker-text");
    texto.setAttribute("dy", "-12");
    var tp = document.createElementNS(NS, "textPath");
    tp.setAttribute("href", "#ticker-curva");
    texto.appendChild(tp);
    svg.appendChild(curva);
    svg.appendChild(texto);
    box.appendChild(svg);

    var frase = 0, offset = 0, last = 0, raf = 0, visible = false;
    function rellena(n) {
      while (tp.firstChild) tp.removeChild(tp.firstChild);
      for (var r = 0; r < n; r++) FRASE.forEach(function (p) {
        tp.appendChild(document.createTextNode(p + " "));
        var sep = document.createElementNS(NS, "tspan");
        sep.setAttribute("class", "ticker-sep");
        sep.textContent = "/";
        tp.appendChild(sep);
        tp.appendChild(document.createTextNode(" "));
      });
    }
    function dibuja() {
      var w = box.clientWidth, h = box.clientHeight;
      if (!w || !h) return;
      svg.setAttribute("viewBox", "0 0 " + w + " " + h);
      var b = h - 10, t = 34;
      curva.setAttribute("d", "M0 " + b + " C " + w * .42 + " " + b + ", " + w * .58 + " " + (b - 4) + ", " + w * .7 + " " + (b - (b - t) * .3) +
        " C " + w * .8 + " " + (b - (b - t) * .55) + ", " + w * .9 + " " + (t + 8) + ", " + w + " " + t);
      rellena(1);
      frase = texto.getComputedTextLength() || 400;
      rellena(Math.ceil(curva.getTotalLength() / frase) + 2);
    }
    function paso(now) {
      var dt = Math.min(now - (last || now), 50);
      last = now;
      offset = (offset + dt * 0.045) % frase;
      tp.setAttribute("startOffset", (-offset).toFixed(1));
      raf = visible ? requestAnimationFrame(paso) : 0;
    }
    dibuja();
    var ancho = box.clientWidth;
    window.addEventListener("resize", function () {
      if (box.clientWidth === ancho) return;
      ancho = box.clientWidth;
      dibuja();
    });
    if (reduced || !("IntersectionObserver" in window)) return;
    new IntersectionObserver(function (es) {
      visible = es[0].isIntersecting;
      if (visible && !raf) { last = 0; raf = requestAnimationFrame(paso); }
    }).observe(box);
  }

  // Estudios: los enlaces de los pilares filtran en vez de saltar. Las fichas del pilar elegido
  // llegan desde posiciones revueltas y se colocan. Sin JavaScript siguen siendo enlaces normales.
  function initStudyFilter() {
    var nav = $(".subnav[aria-label='Pilares']");
    var grupos = $$(".study-group");
    if (!nav || !grupos.length) return;
    var todos = document.createElement("a");
    todos.href = "#contenido";
    // El total sale de sumar los números de los pilares (la ficha destacada no lleva la clase .study)
    var links = $$("a", nav);
    var total = links.reduce(function (s, a) { var m = a.textContent.match(/\((\d+)\)/); return s + (m ? +m[1] : 0); }, 0);
    todos.textContent = "Todos (" + total + ")";
    nav.insertBefore(todos, nav.firstChild);
    links.unshift(todos);
    nav.classList.add("is-filter");

    function filtra(id, animar) {
      links.forEach(function (a) {
        var on = id ? a.getAttribute("href") === "#" + id : a === todos;
        if (on) a.setAttribute("aria-current", "true"); else a.removeAttribute("aria-current");
      });
      grupos.forEach(function (g) { g.hidden = !!id && g.id !== id; });
      if (window.ScrollTrigger) ScrollTrigger.refresh();
      if (!animar || reduced || !window.gsap) return;
      var cards = $$(".study, .study-featured", id ?document.getElementById(id) : document)
        .filter(function (c) { return c.getBoundingClientRect().top < window.innerHeight; });
      gsap.killTweensOf(cards);
      gsap.fromTo(cards, {
        opacity: 0,
        x: function () { return gsap.utils.random(-140, 140); },
        y: function () { return gsap.utils.random(40, 160); },
        rotation: function () { return gsap.utils.random(-10, 10); },
        scale: 0.85
      }, { opacity: 1, x: 0, y: 0, rotation: 0, scale: 1, duration: 0.75, ease: "back.out(1.4)", stagger: 0.05, clearProps: "opacity,transform" });
    }

    links.forEach(function (a) {
      a.addEventListener("click", function (e) {
        e.preventDefault();
        var id = a === todos ? "" : a.getAttribute("href").slice(1);
        filtra(id, true);
        if (nav.getBoundingClientRect().top < 0) nav.scrollIntoView({ behavior: reduced ? "auto" : "smooth" });
      });
    });
    // Si un enlace lleva a un estudio que está escondido por el filtro, se vuelve a ver todo
    window.addEventListener("hashchange", function () {
      var t = location.hash && document.getElementById(location.hash.slice(1));
      if (t && t.closest(".study-group[hidden]")) { filtra("", false); t.scrollIntoView(); }
    });
    filtra("", false);
  }

  // Novedades: una línea vertical en el margen une los días, con un punto en cada fecha.
  function initTimeline() {
    var dias = $$(".news-day");
    if (!dias.length) return;
    dias.forEach(function (d) {
      var l = document.createElement("span");
      l.className = "tl-line";
      l.setAttribute("aria-hidden", "true");
      d.insertBefore(l, d.firstChild);
      var f = $(".news-date", d);
      if (f) {
        var p = document.createElement("span");
        p.className = "tl-dot";
        p.setAttribute("aria-hidden", "true");
        f.appendChild(p);
      }
    });
    document.documentElement.classList.add("has-timeline");
  }

  // Al bajar, la línea se rellena de lima y cada punto se enciende cuando la línea llega a él
  function initTimelineScroll() {
    $$(".news-day").forEach(function (d) {
      var l = $(".tl-line", d), f = $(".news-date", d);
      if (l) gsap.fromTo(l, { "--tl": 0 }, { "--tl": 1, ease: "none", scrollTrigger: { trigger: d, start: "top 60%", end: "bottom 60%", scrub: 0.3 } });
      if (f) ScrollTrigger.create({ trigger: f, start: "top 60%", toggleClass: { targets: f, className: "is-on" } });
    });
  }

  function trasIntro(fn) {
    if (document.documentElement.classList.contains("lac-intro")) document.addEventListener("lac-intro-fin", fn, { once: true });
    else fn();
  }

  function boot() {
    safe(initGlossaryCards, "initGlossaryCards");
    safe(initTilt, "initTilt");
    safe(initNav, "initNav");
    safe(initMenu, "initMenu");
    safe(initTools, "initTools");
    safe(initMessageForms, "initMessageForms");
    safe(initClips, "initClips");
    safe(initTicker, "initTicker");
    safe(initStudyFilter, "initStudyFilter");
    safe(initTimeline, "initTimeline");

    if (!reduced && window.gsap && window.ScrollTrigger) {
      try { gsap.registerPlugin(ScrollTrigger); } catch (_) {}
      // Lo que se anima al cargar espera a que acabe el intro (intro.js), para que no pase escondido
      trasIntro(function () {
        safe(initHeroCurve, "initHeroCurve");
        safe(initScrollCharts, "initScrollCharts");
        safe(initBars, "initBars");
        safe(initReveal, "initReveal");
        safe(initTimelineScroll, "initTimelineScroll");
      });
    }

    if (window.__BRAND__) window.__BRAND__.booted = true;
    document.documentElement.classList.add("is-ready");
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
