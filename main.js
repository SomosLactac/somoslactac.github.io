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
    $$(".nav-links a", nav).forEach(function (a, i) { a.style.setProperty("--i", i); });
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
        // En las gráficas que se recalculan (data-calc) el número lo pone initCalc, no se cuenta aquí
        if (!/\d/.test(txt) || fig.hasAttribute("data-calc")) return;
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
    // Las fichas de Estudios ya entran con el efecto genie (initGenie)
    var SEL = "main h2, .news-item, .pillar-card, .ficha-text > h3, .ficha-block, .ficha > figure, .term, .tool, .join-form, .idea p, .fuentes";
    var all = $$(SEL);
    var els = all.filter(function (el) {
      var up = el.parentElement && el.parentElement.closest(SEL);
      return !up && !el.closest(".study") && el.getBoundingClientRect().top > window.innerHeight * 0.92;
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
    // Lo que escribes se guarda solo en este navegador (localStorage «lac-calc»), para no repetirlo.
    // Un enlace puede traer los datos dentro: herramientas.html?zonas-edad=30#zonas (id del campo)
    // o ?edad=30 (nombre del campo, rellena todas las calculadoras que lo tengan).
    var GUARDA = "lac-calc";
    var guardado = {};
    try { guardado = JSON.parse(localStorage.getItem(GUARDA) || "{}") || {}; } catch (_) {}
    var params = {};
    try { new URLSearchParams(location.search).forEach(function (v, k) { params[k] = v; }); } catch (_) {}
    var forms = {};
    var guarda = function () {
      var datos = {};
      $$("[data-tool] [name]").forEach(function (el) { if (el.id && el.value !== "") datos[el.id] = el.value; });
      try { localStorage.setItem(GUARDA, JSON.stringify(datos)); } catch (_) {}
    };
    var enlace = function (form) {
      var art = form.closest("article"), q = [];
      $$("[name]", form).forEach(function (el) { if (el.id && el.value !== "") q.push(encodeURIComponent(el.id) + "=" + encodeURIComponent(el.value)); });
      return location.origin + location.pathname + (q.length ? "?" + q.join("&") : "") + (art && art.id ? "#" + art.id : "");
    };
    // Pasa un dato de una calculadora a otra, la calcula y lleva a ella
    var pasa = function (tool, valores) {
      var f = forms[tool];
      if (!f) return;
      Object.keys(valores).forEach(function (k) { if (f.form.elements[k]) f.form.elements[k].value = valores[k]; });
      f.run();
      guarda();
      var art = f.form.closest("article");
      art.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" });
      art.classList.remove("is-flash"); void art.offsetWidth; art.classList.add("is-flash");
      var foco = f.form.querySelector("input");
      if (foco) setTimeout(function () { foco.focus({ preventScroll: true }); }, reduced ? 0 : 600);
    };
    var CONEXIONES = {
      fcmax: function (form) {
        var e = num(form, "edad");
        return { texto: "Ver mis zonas con " + fmt(e, 0) + " años →", hace: function () { pasa("zonas", { fcmax: "", edad: form.elements.edad.value }); } };
      },
      "1rm": function (form) {
        var p = num(form, "peso");
        return { texto: "Cuánto subir desde " + fmt(p, 1) + " kg →", hace: function () { pasa("subir", { peso: form.elements.peso.value }); } };
      }
    };
    $$("[data-tool]").forEach(function (form) {
      var tool = form.getAttribute("data-tool");
      var fn = calc[tool];
      var out = form.parentNode.querySelector(".tool-result");
      if (!fn || !out) return;
      var lastOk = "";
      // Botones bajo el resultado: compartirlo y pasarlo a otra calculadora
      var acc = document.createElement("div");
      acc.className = "tool-actions";
      acc.hidden = true;
      var bShare = boton("Compartir resultado", "mini-share");
      var bPasa = CONEXIONES[tool] ? boton("", "mini-go") : null;
      if (bPasa) acc.appendChild(bPasa);
      acc.appendChild(bShare);
      out.parentNode.insertBefore(acc, out.nextSibling);
      bShare.addEventListener("click", function () {
        var h = form.closest("article").querySelector("h2");
        var r = out.querySelector("strong");
        compartir(bShare, { title: (h ? h.textContent : "Lactac") + " · Lactac", text: (h ? h.textContent + ": " : "") + (r ? r.textContent : ""), url: enlace(form) });
      });
      var run = function () {
        var res = fn(form);
        out.innerHTML = res[1];
        out.classList.toggle("is-error", res[0] === false);
        acc.hidden = res[0] !== true;
        if (res[0] === true) {
          countUp(out);
          if (bPasa) { var c = CONEXIONES[tool](form); bPasa.textContent = c.texto; bPasa.onclick = c.hace; }
          if (res[1] !== lastOk) { lastOk = res[1]; lacReacts(); }
        } else {
          cancelAnimationFrame(out._raf);
          out.removeAttribute("aria-busy");
        }
      };
      forms[tool] = { form: form, run: run };
      // Primero lo guardado; encima, lo que traiga el enlace
      var lleno = false;
      $$("[name]", form).forEach(function (el) {
        var v = el.id && params[el.id] != null ? params[el.id] : params[el.name] != null ? params[el.name] : el.id ? guardado[el.id] : null;
        if (v == null) return;
        if (el.tagName === "SELECT" && !$$("option", el).some(function (o) { return o.value === v; })) return;
        el.value = String(v).slice(0, 12);
        lleno = true;
      });
      if (lleno) run();
      form.addEventListener("input", function () { run(); guarda(); });
      form.addEventListener("change", function () { run(); guarda(); });
      form.addEventListener("submit", function (e) { e.preventDefault(); run(); });
    });
    if (Object.keys(params).length) guarda();
    // «Borrar mis datos»: vacía las calculadoras y lo guardado
    var nota = $("[data-tools-note]");
    if (nota && Object.keys(forms).length) {
      var borra = boton("Borrar mis datos", "mini-link");
      borra.addEventListener("click", function () {
        try { localStorage.removeItem(GUARDA); } catch (_) {}
        Object.keys(forms).forEach(function (k) { forms[k].form.reset(); forms[k].run(); });
        borra.textContent = "Borrados";
        lacDice("encoge", "Borrado. Empezamos de cero.");
        setTimeout(function () { borra.textContent = "Borrar mis datos"; }, 2000);
      });
      nota.appendChild(document.createTextNode(" "));
      nota.appendChild(borra);
    }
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

  // Vídeos con sonido (videos.html, Inicio, Sobre Lactac): al darle a uno, se paran los demás.
  document.addEventListener("play", function (e) {
    var v = e.target;
    if (!v || v.tagName !== "VIDEO" || !v.controls) return;
    $$("video[controls]").forEach(function (o) { if (o !== v && !o.paused) o.pause(); });
  }, true);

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

  /* =============================================================
     Índice de la web (buscador, definiciones del glosario y «Sigue por aquí»)
     Se monta leyendo las propias páginas la primera vez que hace falta: así nunca se queda viejo.
     ============================================================= */
  var PAGINAS = ["glosario.html", "estudios.html", "aprende.html", "por-deporte.html", "herramientas.html", "videos.html"];
  var indiceP = null;
  var limpio = function (s) { return String(s || "").replace(/\s+/g, " ").trim(); };
  var norm = function (s) { return limpio(s).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, ""); };
  function cargaIndice() {
    if (indiceP) return indiceP;
    indiceP = Promise.all(PAGINAS.map(function (p) {
      return fetch("/" + p).then(function (r) { return r.ok ? r.text() : ""; })
        .then(function (html) { return [p, html ? new DOMParser().parseFromString(html, "text/html") : null]; })
        .catch(function () { return [p, null]; });
    })).then(function (docs) {
      var items = [], terms = {}, studies = {};
      docs.forEach(function (d) {
        var pag = d[0], doc = d[1];
        if (!doc) return;
        $$("article.term", doc).forEach(function (t) {
          var h = $("h2", t), def = $$(".term-body p:not(.term-meta)", t).map(function (p) { return limpio(p.textContent); }).join(" ");
          if (!h) return;
          terms[t.id] = { nombre: limpio(h.textContent), def: def };
          items.push({ tipo: "Glosario", titulo: limpio(h.textContent), texto: def, url: pag + "#" + t.id });
        });
        $$("article.study, article.study-featured", doc).forEach(function (s) {
          var h = $("h3", s), meta = $(".ficha-meta", s);
          if (!h || !s.id) return;
          var fuente = $$(".ficha-block", s).pop();
          studies[s.id] = { titulo: limpio(h.textContent), cita: fuente ? limpio(fuente.textContent).replace(/^Fuente\s*/, "") : "", usos: $$(".study-uses a", s).map(function (a) { return a.getAttribute("href"); }) };
          items.push({ tipo: "Estudio", titulo: limpio(h.textContent), texto: (meta ? limpio(meta.textContent) + " · " : "") + limpio(s.textContent).slice(0, 600), url: pag + "#" + s.id });
        });
        if (pag !== "estudios.html") $$("article.ficha", doc).forEach(function (f) {
          var h = $("h3", f);
          if (!h || !f.id) return;
          items.push({ tipo: pag === "por-deporte.html" ? "Por deporte" : "Ficha", titulo: limpio(h.textContent), texto: limpio($(".ficha-text", f) ? $(".ficha-text", f).textContent : f.textContent).slice(0, 900), url: pag + "#" + f.id });
        });
        $$("article.vid", doc).forEach(function (v) {
          var h = $("h2", v);
          if (!h || !v.id) return;
          items.push({ tipo: "Vídeo", titulo: limpio(h.textContent), texto: limpio(v.textContent).slice(0, 900), url: pag + "#" + v.id });
        });
        $$("article.tool", doc).forEach(function (t) {
          var h = $("h2", t);
          if (!h || !t.id) return;
          items.push({ tipo: "Herramienta", titulo: limpio(h.textContent), texto: limpio(($("p", t) || t).textContent), url: pag + "#" + t.id });
        });
      });
      items.forEach(function (it) { it.nt = norm(it.titulo); it.nx = norm(it.texto); });
      return { items: items, terms: terms, studies: studies };
    });
    return indiceP;
  }
  // Rutas absolutas: así valen también desde 404.html, que GitHub sirve en cualquier dirección
  var ruta = function (u) { return "/" + u; };

  /* ---------- a) Buscador: botón de lupa en el menú y Ctrl+K (o «/») ---------- */
  function initSearch() {
    var nav = $("[data-nav]");
    if (!nav || !window.fetch || !window.DOMParser) return;
    var btn = document.createElement("button");
    btn.type = "button";
    btn.className = "nav-search";
    btn.setAttribute("aria-haspopup", "dialog");
    btn.innerHTML = '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false"><circle cx="10.5" cy="10.5" r="6.5" fill="none" stroke="currentColor" stroke-width="2.2"/><path d="M15.5 15.5 21 21" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg><span>Buscar</span><kbd>Ctrl K</kbd>';
    btn.setAttribute("aria-label", "Buscar en Lactac (Ctrl + K)");
    var toggle = $("[data-menu-toggle]", nav);
    nav.insertBefore(btn, toggle || null);

    var dlg = document.createElement("dialog");
    dlg.className = "search";
    dlg.setAttribute("aria-label", "Buscar en Lactac");
    dlg.innerHTML = '<form class="search-box" method="dialog" role="search"><svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" focusable="false"><circle cx="10.5" cy="10.5" r="6.5" fill="none" stroke="currentColor" stroke-width="2.2"/><path d="M15.5 15.5 21 21" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>' +
      '<input type="search" name="q" placeholder="Busca un término, un estudio o una ficha" autocomplete="off" spellcheck="false" aria-label="Qué buscas" aria-controls="search-res" aria-autocomplete="list">' +
      '<button type="button" class="search-close" aria-label="Cerrar">Esc</button></form>' +
      '<p class="search-hint" aria-live="polite"></p><ul class="search-res" id="search-res" role="listbox" aria-label="Resultados"></ul>';
    document.body.appendChild(dlg);
    var input = $("input", dlg), list = $(".search-res", dlg), hint = $(".search-hint", dlg), sel = -1, res = [];
    var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); };
    var trozo = function (it, q) {
      var i = it.nx.indexOf(q.split(" ")[0]);
      if (i < 0) return it.texto.slice(0, 120) + (it.texto.length > 120 ? "…" : "");
      var a = Math.max(0, i - 50);
      return (a ? "…" : "") + it.texto.slice(a, a + 140) + "…";
    };
    var PESO = { Herramienta: 3, Glosario: 2, Ficha: 2, "Por deporte": 2, Estudio: 0 };
    function busca() {
      var q = norm(input.value);
      sel = -1;
      if (!q) { list.innerHTML = ""; hint.textContent = "Escribe para buscar en el glosario, los estudios, las fichas y las herramientas."; return; }
      cargaIndice().then(function (ix) {
        var palabras = q.split(" ");
        res = ix.items.map(function (it) {
          if (!palabras.every(function (w) { return it.nt.indexOf(w) > -1 || it.nx.indexOf(w) > -1; })) return null;
          var s = PESO[it.tipo] || 0;
          if (it.nt === q) s += 40; else if (it.nt.indexOf(q) === 0) s += 25; else if (it.nt.indexOf(q) > -1) s += 15;
          palabras.forEach(function (w) { if (it.nt.indexOf(w) > -1) s += 5; });
          return { it: it, s: s };
        }).filter(Boolean).sort(function (a, b) { return b.s - a.s; }).slice(0, 12).map(function (r) { return r.it; });
        list.innerHTML = res.map(function (it, i) {
          return '<li role="option" id="sr-' + i + '" aria-selected="false"><a href="' + esc(ruta(it.url)) + '"><span class="search-tipo">' + esc(it.tipo) + '</span><strong>' + esc(it.titulo) + '</strong><span class="search-txt">' + esc(trozo(it, q)) + '</span></a></li>';
        }).join("");
        hint.textContent = res.length ? res.length + (res.length === 1 ? " resultado" : " resultados") : "No hay nada con «" + input.value.trim() + "». Prueba con otra palabra.";
      });
    }
    function marca(i) {
      var lis = $$("li", list);
      if (!lis.length) return;
      sel = (i + lis.length) % lis.length;
      lis.forEach(function (li, k) { li.setAttribute("aria-selected", String(k === sel)); });
      input.setAttribute("aria-activedescendant", "sr-" + sel);
      lis[sel].scrollIntoView({ block: "nearest" });
    }
    function abre() {
      if (dlg.open) return;
      cargaIndice();
      dlg.showModal();
      input.select();
      busca();
    }
    btn.addEventListener("click", abre);
    $$("[data-open-search]").forEach(function (b) { b.addEventListener("click", abre); });
    $(".search-close", dlg).addEventListener("click", function () { dlg.close(); });
    dlg.addEventListener("click", function (e) { if (e.target === dlg) dlg.close(); });
    // Al ir a un resultado de la misma página, se cierra el buscador
    list.addEventListener("click", function (e) { if (e.target.closest("a")) dlg.close(); });
    input.addEventListener("input", busca);
    input.addEventListener("keydown", function (e) {
      if (e.key === "ArrowDown") { e.preventDefault(); marca(sel + 1); }
      else if (e.key === "ArrowUp") { e.preventDefault(); marca(sel - 1); }
      else if (e.key === "Enter") {
        e.preventDefault();
        var a = $$("li a", list)[sel < 0 ? 0 : sel];
        if (a) { dlg.close(); location.href = a.href; }
      }
    });
    document.addEventListener("keydown", function (e) {
      var escribiendo = /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement && document.activeElement.tagName) || (document.activeElement && document.activeElement.isContentEditable);
      if ((e.key === "k" || e.key === "K") && (e.ctrlKey || e.metaKey)) { e.preventDefault(); abre(); }
      else if (e.key === "/" && !escribiendo && !dlg.open) { e.preventDefault(); abre(); }
    });
  }

  /* ---------- e) Compartir: navigator.share y, si no hay, copiar el enlace ---------- */
  function boton(texto, clase) {
    var b = document.createElement("button");
    b.type = "button"; b.className = "mini-btn" + (clase ? " " + clase : ""); b.textContent = texto;
    return b;
  }
  function compartir(b, datos) {
    var orig = b.textContent;
    var aviso = function (t) { b.textContent = t; setTimeout(function () { b.textContent = orig; }, 2200); };
    if (navigator.share) {
      navigator.share(datos).catch(function () {});
      return;
    }
    var copia = navigator.clipboard && navigator.clipboard.writeText ? navigator.clipboard.writeText(datos.url) : Promise.reject();
    copia.then(function () { aviso("Enlace copiado"); lacDice("pulgar", "¡Enlace copiado!"); }, function () { window.prompt("Copia el enlace:", datos.url); });
  }
  function lacDice(pose, frase) { if (window.LAC && window.LAC.reacciona) window.LAC.reacciona(pose, frase); }

  /* ---------- c) Definición del glosario al pasar el ratón (o al tocar en el móvil) ---------- */
  function initGlossaryTips() {
    var enlaces = $$('main a[href^="glosario.html#"]');
    if (!enlaces.length || !/aprende|por-deporte|herramientas/.test(location.pathname) || !window.fetch) return;
    var tip = document.createElement("div");
    tip.className = "gl-tip";
    tip.id = "gl-tip";
    tip.setAttribute("role", "tooltip");
    tip.hidden = true;
    document.body.appendChild(tip);
    var actual = null, timer = 0, raton = matchMedia("(hover: hover) and (pointer: fine)").matches;
    function coloca(a) {
      var r = a.getBoundingClientRect(), w = Math.min(340, window.innerWidth - 24);
      tip.style.width = w + "px";
      var x = Math.min(Math.max(12, r.left + r.width / 2 - w / 2), window.innerWidth - w - 12);
      tip.style.left = x + "px";
      var h = tip.offsetHeight, arriba = r.top - h - 10 > 64;
      tip.style.top = (arriba ? r.top - h - 10 : r.bottom + 10) + "px";
      tip.classList.toggle("is-below", !arriba);
    }
    function muestra(a) {
      var id = decodeURIComponent(a.getAttribute("href").split("#")[1] || "");
      cargaIndice().then(function (ix) {
        var t = ix.terms[id];
        if (!t || (actual && actual !== a)) return;
        actual = a;
        tip.innerHTML = "<strong></strong><p></p>" + (raton ? "" : '<a class="gl-tip-go">Ver en el glosario →</a>');
        tip.firstChild.textContent = t.nombre;
        tip.children[1].textContent = t.def;
        var go = $(".gl-tip-go", tip);
        if (go) go.href = a.getAttribute("href");
        tip.hidden = false;
        a.setAttribute("aria-describedby", "gl-tip");
        coloca(a);
        tip.classList.remove("is-in");
        void tip.offsetWidth;
        tip.classList.add("is-in");
      });
    }
    function oculta() {
      clearTimeout(timer);
      if (actual) actual.removeAttribute("aria-describedby");
      actual = null;
      tip.hidden = true;
    }
    enlaces.forEach(function (a) {
      a.addEventListener("mouseenter", function () { if (!raton) return; clearTimeout(timer); timer = setTimeout(function () { actual = null; muestra(a); }, 220); });
      a.addEventListener("mouseleave", function () { if (raton) { clearTimeout(timer); timer = setTimeout(oculta, 120); } });
      a.addEventListener("focus", function () { actual = null; muestra(a); });
      a.addEventListener("blur", function () { setTimeout(function () { if (!tip.contains(document.activeElement)) oculta(); }, 0); });
      // En el móvil, el primer toque enseña la definición; el enlace «Ver en el glosario» lleva a él
      // (lo que cuenta es si ya estaba abierta al empezar el toque, no tras el focus que el toque provoca)
      a.addEventListener("pointerdown", function () { a._abierta = actual === a && !tip.hidden; });
      a.addEventListener("click", function (e) {
        if (raton || a._abierta) return;
        e.preventDefault();
        actual = null;
        muestra(a);
      });
    });
    tip.addEventListener("mouseenter", function () { clearTimeout(timer); });
    tip.addEventListener("mouseleave", function () { if (raton) timer = setTimeout(oculta, 120); });
    document.addEventListener("click", function (e) { if (actual && !tip.contains(e.target) && e.target.closest("a") !== actual) oculta(); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape") oculta(); });
    window.addEventListener("scroll", function () { if (actual) coloca(actual); }, { passive: true });
  }

  /* ---------- d) «Sigue por aquí» al final de cada ficha: herramienta, términos y estudios ---------- */
  var HERRAMIENTAS = {
    "1rm": "1RM estimado", "cuanto-subir": "Cuánto subir el peso", "fc-max": "Frecuencia cardíaca máxima",
    "zonas": "Zonas por frecuencia cardíaca", "simulador": "Simulador de ejercicios"
  };
  var FICHA_HERRAMIENTAS = {
    "vo2-max-todo": ["zonas"], "mismo-peso": ["cuanto-subir", "1rm"], "ritmo-running": ["zonas", "fc-max"],
    "progresar-fuerza": ["1rm", "cuanto-subir", "simulador"], "tiempo-hyrox": ["zonas"], "partido-balonmano": ["zonas"],
    "lanzamiento-balonmano": ["1rm"]
  };
  function initSigue() {
    var fichas = $$("main article.ficha").filter(function (f) { return f.id && !f.classList.contains("study-featured") && $(".ficha-text", f); });
    if (!fichas.length) return;
    fichas.forEach(function (f) {
      var txt = $(".ficha-text", f);
      var uniq = function (sel) {
        var vistos = {};
        return $$(sel, f).filter(function (a) { var h = a.getAttribute("href"); if (vistos[h]) return false; vistos[h] = 1; return true; });
      };
      var terminos = uniq('a[href^="glosario.html#"]').slice(0, 6);
      var estudios = uniq('a[href^="estudios.html#"]').slice(0, 4);
      var tools = FICHA_HERRAMIENTAS[f.id] || [];
      var box = document.createElement("aside");
      box.className = "sigue";
      box.setAttribute("aria-label", "Sigue por aquí");
      var html = '<p class="sigue-title">Sigue por aquí</p>';
      if (tools.length) html += '<div class="sigue-row"><span>Pruébalo</span><ul>' + tools.map(function (t) { return '<li><a class="sigue-tool" href="herramientas.html#' + t + '">' + HERRAMIENTAS[t] + " →</a></li>"; }).join("") + "</ul></div>";
      if (terminos.length) html += '<div class="sigue-row"><span>Términos</span><ul>' + terminos.map(function (a) { return '<li><a href="' + a.getAttribute("href") + '" data-sigue-term>' + limpio(a.textContent) + "</a></li>"; }).join("") + "</ul></div>";
      if (estudios.length) html += '<div class="sigue-row"><span>Estudios</span><ul>' + estudios.map(function (a) { return '<li><a href="' + a.getAttribute("href") + '" data-sigue-study>' + limpio(a.textContent) + "</a></li>"; }).join("") + "</ul></div>";
      box.innerHTML = html;
      var share = boton("Compartir esta ficha", "mini-share");
      share.addEventListener("click", function () {
        compartir(share, { title: limpio($("h3", f).textContent) + " · Lactac", text: limpio($("h3", f).textContent), url: location.origin + location.pathname + "#" + f.id });
      });
      box.appendChild(share);
      txt.appendChild(box);
    });
    // Con el índice cargado, los nombres de los términos salen como en el glosario y los estudios con su pregunta
    cargaIndice().then(function (ix) {
      // Fichas que citan PubMed directamente: sus estudios salen del «Lo usamos en» de Estudios
      fichas.forEach(function (f) {
        var box = $(".sigue", f);
        if (!box || $("[data-sigue-study]", box)) return;
        var pag = location.pathname.split("/").pop() || "index.html";
        var ids = Object.keys(ix.studies).filter(function (id) { return ix.studies[id].usos.indexOf(pag + "#" + f.id) > -1; }).slice(0, 4);
        if (!ids.length) return;
        var row = document.createElement("div");
        row.className = "sigue-row";
        row.innerHTML = "<span>Estudios</span><ul>" + ids.map(function (id) {
          return '<li><a href="estudios.html#' + id + '" class="sigue-study"></a></li>';
        }).join("") + "</ul>";
        $$(".sigue-study", row).forEach(function (a, k) { a.textContent = ix.studies[ids[k]].titulo; });
        box.insertBefore(row, $(".mini-btn", box));
      });
      $$("[data-sigue-term]").forEach(function (a) { var t = ix.terms[a.getAttribute("href").split("#")[1]]; if (t) a.textContent = t.nombre; });
      $$("[data-sigue-study]").forEach(function (a) { var s = ix.studies[a.getAttribute("href").split("#")[1]]; if (s) { a.title = s.titulo; a.insertAdjacentHTML("beforeend", '<span class="sigue-q"></span>'); a.lastChild.textContent = s.titulo; } });
    });
  }

  /* ---------- h) El subrayado de puntos de los enlaces al glosario se dibuja al llegar a él ---------- */
  function initUnderline() {
    if (reduced || !window.IntersectionObserver) return;
    var els = $$('main a[href^="glosario.html#"], .term-body p:not(.term-meta) a[href^="#"]');
    if (!els.length) return;
    document.documentElement.classList.add("u-draw");
    var io = new IntersectionObserver(function (es) {
      var k = 0;
      es.forEach(function (e) {
        if (!e.isIntersecting) return;
        io.unobserve(e.target);
        e.target.style.transitionDelay = (k++ * 70) + "ms";
        e.target.classList.add("is-drawn");
      });
    }, { rootMargin: "0px 0px -12% 0px" });
    els.forEach(function (a) { io.observe(a); });
  }

  /* ---------- f) Contador de visitas sin cookies (GoatCounter) ----------
     Apagado hasta que haya cuenta: pon aquí el código (lo de antes de .goatcounter.com, p. ej. "lactac")
     y añade a privacidad.html el párrafo preparado en claude-setup/memoria/project-lactac-web.md.
     Solo cuenta en la web publicada, nunca en local. */
  var GOATCOUNTER = "";
  function initStats() {
    if (!GOATCOUNTER || location.hostname !== "somoslactac.github.io") return;
    var s = document.createElement("script");
    s.async = true;
    s.src = "https://gc.zgo.at/count.js";
    s.setAttribute("data-goatcounter", "https://" + GOATCOUNTER + ".goatcounter.com/count");
    document.head.appendChild(s);
  }

  /* ---------- Rediseño 6-dic (REDESIGN.md) ---------- */

  // Alto real del menú fijo, para que el índice de cada página se pegue justo debajo
  function initNavHeight() {
    var nav = $("[data-nav]");
    if (!nav) return;
    var set = function () { if (!nav.classList.contains("is-open")) document.documentElement.style.setProperty("--nav-h", nav.offsetHeight + "px"); };
    set();
    window.addEventListener("resize", set, { passive: true });
  }

  // Portada: FC máxima estimada en vivo con la edad (misma fórmula que la calculadora: Tanaka, 208 − 0,7 × edad)
  function initTry() {
    var form = $("[data-try]");
    if (!form) return;
    var range = $("input[type=range]", form), edad = $("[data-try-edad]", form), fc = $("[data-try-fc]", form), link = $("[data-try-link]", form);
    var raf;
    var pinta = function () {
      var e = +range.value, v = Math.round(208 - 0.7 * e);
      edad.textContent = e;
      link.href = "herramientas.html?edad=" + e + "#zonas";
      cancelAnimationFrame(raf);
      var from = +fc.textContent || v;
      if (reduced || from === v) { fc.textContent = v; return; }
      var t0 = performance.now();
      var step = function (t) {
        var k = Math.min(1, (t - t0) / 260);
        fc.textContent = Math.round(from + (v - from) * (1 - Math.pow(1 - k, 3)));
        if (k < 1) raf = requestAnimationFrame(step);
      };
      raf = requestAnimationFrame(step);
    };
    // Si la persona ya usó las calculadoras, empieza con su edad
    try { var g = JSON.parse(localStorage.getItem("lac-calc") || "{}"); var e0 = Math.round(parseFloat(String(g["fcmax-edad"] || g["zonas-edad"] || "").replace(",", "."))); if (e0 >= 18 && e0 <= 90) range.value = e0; } catch (_) {}
    range.addEventListener("input", pinta);
    form.addEventListener("submit", function (ev) { ev.preventDefault(); });
    pinta();
  }

  // Índice de la página: marca la sección que estás leyendo y la mantiene a la vista en el carril
  function initSubnavSpy() {
    var nav = $(".subnav");
    if (!nav || nav.classList.contains("is-filter") || !("IntersectionObserver" in window)) return;
    var links = $$('a[href^="#"]', nav);
    var map = links.map(function (a) { return { a: a, el: document.getElementById(a.getAttribute("href").slice(1)) }; }).filter(function (x) { return x.el; });
    if (!map.length) return;
    var actual = null;
    var marca = function (x) {
      if (actual === x) return;
      if (actual) actual.a.classList.remove("is-here");
      actual = x;
      if (!x) return;
      x.a.classList.add("is-here");
      var izq = x.a.offsetLeft - nav.offsetLeft, der = izq + x.a.offsetWidth;
      if (izq < nav.scrollLeft || der > nav.scrollLeft + nav.clientWidth) nav.scrollTo({ left: izq - 16, behavior: reduced ? "auto" : "smooth" });
    };
    var calc = function () {
      var y = (parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--nav-h")) || 68) + nav.offsetHeight + 40, hit = null;
      map.forEach(function (x) { if (x.el.getBoundingClientRect().top <= y) hit = x; });
      marca(hit);
    };
    var tick = false;
    window.addEventListener("scroll", function () { if (!tick) { tick = true; requestAnimationFrame(function () { tick = false; calc(); }); } }, { passive: true });
    calc();
  }

  // Cada ficha dice cuánto se tarda en leer, cuántas fuentes tiene y lleva directo a «Cómo aplicarlo»
  function initFichaBar() {
    $$("main article.ficha").forEach(function (f) {
      var txt = $(".ficha-text", f), h = txt && $("h3", txt), apply = $(".ficha-apply[id]", f);
      if (!h || !apply || f.classList.contains("study-featured")) return;
      var palabras = 0;
      $$(".ficha-block p", txt).forEach(function (p) { palabras += p.textContent.trim().split(/\s+/).length; });
      var min = Math.max(1, Math.round(palabras / 200));
      var fuentes = $$("details.fuentes li", f).length;
      var bar = document.createElement("div");
      bar.className = "ficha-bar";
      bar.innerHTML = "<span>" + min + " min de lectura</span>" + (fuentes ? "<span>" + fuentes + (fuentes === 1 ? " fuente" : " fuentes") + "</span>" : "") +
        '<a class="ficha-jump" href="#' + apply.id + '">Ir a cómo aplicarlo ↓</a>';
      h.insertAdjacentElement("afterend", bar);
    });
  }

  // Barra fina de progreso en las páginas con varias fichas
  function initProgress() {
    if ($$("main article.ficha").length < 2) return;
    var bar = document.createElement("div");
    bar.className = "read-progress";
    bar.setAttribute("aria-hidden", "true");
    document.body.appendChild(bar);
    var tick = false;
    var pinta = function () {
      tick = false;
      var max = document.documentElement.scrollHeight - innerHeight;
      bar.style.transform = "scaleX(" + (max > 0 ? Math.min(1, scrollY / max) : 0) + ")";
    };
    window.addEventListener("scroll", function () { if (!tick) { tick = true; requestAnimationFrame(pinta); } }, { passive: true });
    pinta();
  }

  // Portada, «Así se usa Lactac»: la curva que une los tres pasos se dibuja al llegar a ella (una vez).
  // Con movimiento reducido o sin IntersectionObserver se queda dibujada desde el principio.
  function initSteps() {
    var sec = $(".steps");
    if (!sec || reduced || !("IntersectionObserver" in window)) return;
    var io = new IntersectionObserver(function (es) {
      if (es[0].isIntersecting) { sec.classList.add("is-draw"); io.disconnect(); }
    }, { threshold: 0.35 });
    io.observe(sec);
  }
  // Fotos de los pilares: al bajar, la foto se abre desde un recorte pequeño hasta llenar su hueco
  // (idea del «clip-path reveal» de metalab.com, hecho desde cero). Va ligado al scroll: si subes, se cierra.
  function initClipReveal() {
    $$(".pillar-photo").forEach(function (img) {
      gsap.fromTo(img,
        { clipPath: "inset(16% 24% 16% 24% round 18px)", scale: 1.18 },
        { clipPath: "inset(0% 0% 0% 0% round 0px)", scale: 1, ease: "none",
          scrollTrigger: { trigger: img, start: "top 95%", end: "center 55%", scrub: 0.4 } });
    });
  }

  // Fotos de los pilares: al pasar el ratón, un círculo a todo color sigue al cursor y el resto se apaga
  // (versión ligera del «liquid cursor» de landonorris.com, hecha desde cero: una copia de la foto con máscara).
  // Solo con ratón; en el móvil y con «reducir movimiento» la foto se queda como siempre.
  function initFoco() {
    if (reduced || !matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    if (!window.CSS || !CSS.supports("mask-image", "radial-gradient(#000, transparent)")) return;
    $$(".pillar-photo").forEach(function (img) {
      var zona = img.closest(".pillar-card") || img.parentElement;
      var copia = null, raf = 0, ev = null;
      function crea() {
        copia = img.cloneNode(false);
        copia.className = "foco-color";
        copia.alt = "";
        copia.setAttribute("aria-hidden", "true");
        copia.removeAttribute("loading");
        if (getComputedStyle(img.parentElement).position === "static") img.parentElement.style.position = "relative";
        img.insertAdjacentElement("afterend", copia);
      }
      function coloca() {
        raf = 0;
        if (!copia || !ev) return;
        var r = img.getBoundingClientRect();
        var dentro = ev.clientX >= r.left && ev.clientX <= r.right && ev.clientY >= r.top && ev.clientY <= r.bottom;
        zona.classList.toggle("is-foco", dentro);
        if (!dentro) return;
        // La copia ocupa el mismo hueco y lleva el mismo recorte que la foto (por si aún se está abriendo al bajar)
        var s = copia.style, cs = getComputedStyle(img);
        s.left = img.offsetLeft + "px"; s.top = img.offsetTop + "px";
        s.width = img.offsetWidth + "px"; s.height = img.offsetHeight + "px";
        s.clipPath = cs.clipPath; s.transform = cs.transform === "none" ? "" : cs.transform;
        s.setProperty("--mx", (ev.clientX - r.left) / r.width * 100 + "%");
        s.setProperty("--my", (ev.clientY - r.top) / r.height * 100 + "%");
      }
      zona.addEventListener("pointermove", function (e) {
        if (!copia) crea();
        ev = e;
        if (!raf) raf = requestAnimationFrame(coloca);
      });
      zona.addEventListener("pointerleave", function () { ev = null; zona.classList.remove("is-foco"); });
    });
  }

  // Fichas «toca y cambia»: gráficas de barras que se recalculan con un deslizador (por ejemplo, tu peso).
  // Pieza común: en la figura, data-calc y data-unidad; el deslizador lleva data-calc-in; cada valor,
  //   data-fijo="200"  → siempre igual (un límite)
  //   data-por="2"     → el número del deslizador × 2;  data-por="3-6" → un rango, que se dibuja como tramo
  // y data-calc-dice="… {peso} … {por:3} …" es una frase que se rehace (con {peso} = el valor del deslizador).
  // Nada se guarda ni se envía.
  function initCalc() {
    $$("figure[data-calc]").forEach(function (fig) {
      var input = $("input[data-calc-in]", fig), out = $("[data-calc-out]", fig), dice = $("[data-calc-dice]", fig);
      if (!input) return;
      var u = fig.getAttribute("data-unidad") || "";
      var fmt = function (n) { return Math.round(n).toLocaleString("es-ES", { useGrouping: false }); };
      function pinta() {
        var x = +input.value, filas = [];
        $$(".bar-row", fig).forEach(function (row) {
          var val = $("[data-fijo], [data-por]", row);
          if (!val) return;
          var lo, hi;
          if (val.hasAttribute("data-fijo")) { lo = hi = +val.getAttribute("data-fijo"); }
          else { var r = val.getAttribute("data-por").split("-"); lo = +r[0] * x; hi = +(r[1] || r[0]) * x; }
          filas.push({ row: row, val: val, lo: lo, hi: hi, tramo: lo !== hi });
        });
        var max = Math.max.apply(null, filas.map(function (f) { return f.hi; }));
        filas.forEach(function (f) {
          var bar = $(".bar", f.row);
          f.val.textContent = (f.tramo ? fmt(f.lo) + "–" + fmt(f.hi) : fmt(f.hi)) + (u ? " " + u : "");
          if (!bar) return;
          bar.style.setProperty("--v", ((f.tramo ? f.hi - f.lo : f.hi) / max * 100).toFixed(1) + "%");
          bar.style.marginLeft = f.tramo ? (f.lo / max * 100).toFixed(1) + "%" : "";
        });
        if (out) out.textContent = input.value + " " + input.getAttribute("data-calc-in");
        if (dice) dice.textContent = dice.getAttribute("data-calc-dice")
          .replace(/\{peso\}/g, input.value)
          .replace(/\{por:([\d.]+)\}/g, function (_, k) { return fmt(+k * x); });
      }
      input.addEventListener("input", pinta);
      pinta();
    });
  }

  // Fichas «toca y elige»: en una gráfica de barras con data-elige, cada fila con data-dice se puede tocar;
  // se resalta y su explicación sale en [data-elige-dice]. La que ya lleva .is-key es la de partida.
  function initElige() {
    $$("figure[data-elige]").forEach(function (fig) {
      var filas = $$(".bar-row[data-dice]", fig), dice = $("[data-elige-dice]", fig);
      if (!filas.length || !dice) return;
      function elige(f) {
        filas.forEach(function (g) { g.classList.toggle("is-key", g === f); g.setAttribute("aria-pressed", g === f ? "true" : "false"); });
        dice.textContent = $(".bar-label", f).textContent + ": " + f.getAttribute("data-dice").replace(/^./, function (c) { return c.toLowerCase(); });
      }
      filas.forEach(function (f) {
        f.setAttribute("role", "button");
        f.setAttribute("tabindex", "0");
        f.setAttribute("aria-pressed", f.classList.contains("is-key") ? "true" : "false");
        f.addEventListener("click", function () { elige(f); });
        f.addEventListener("keydown", function (e) {
          if (e.key === "Enter" || e.key === " ") { e.preventDefault(); elige(f); }
        });
      });
      fig.classList.add("is-elige");
    });
  }

  // Fichas que se cuentan al bajar: el paso que está a media pantalla manda en la gráfica fija (.scrolly-fig).
  // Pieza común para todas las fichas; cada paso (li.paso) dice qué cambia con atributos:
  //   data-slot-NOMBRE="texto"  → escribe ese texto en el [data-slot="NOMBRE"] de la gráfica
  //   data-var-NOMBRE="valor"   → pone la variable CSS --NOMBRE en la gráfica (anchos, posiciones…)
  // Además, la gráfica lleva data-paso="1, 2…" para que el CSS de cada ficha resalte lo que toque,
  // y lo que tenga data-solo="1 3" solo se ve en esos pasos.
  // No es una animación decorativa: con «reducir movimiento» también cambia, solo que sin transiciones (las quita el CSS).
  function initScrolly() {
    $$(".scrolly").forEach(function (sc) {
      var pasos = $$(".paso", sc), fig = $(".scrolly-fig", sc);
      if (!pasos.length || !fig || !("IntersectionObserver" in window)) return;
      var solos = $$("[data-solo]", fig);
      document.documentElement.classList.add("has-scrolly");
      function activa(p) {
        if (p.classList.contains("is-on")) return;
        pasos.forEach(function (q) { q.classList.toggle("is-on", q === p); });
        var n = String(pasos.indexOf(p) + 1);
        fig.setAttribute("data-paso", n);
        Object.keys(p.dataset).forEach(function (k) {
          var v = p.dataset[k];
          if (k.indexOf("slot") === 0) {
            var nombre = k.charAt(4).toLowerCase() + k.slice(5);
            $$('[data-slot="' + nombre + '"]', fig).forEach(function (el) { el.textContent = v; });
          } else if (k.indexOf("var") === 0) {
            fig.style.setProperty("--" + k.charAt(3).toLowerCase() + k.slice(4), v);
          }
        });
        // toggleAttribute y no .hidden: .hidden no existe en los elementos SVG
        solos.forEach(function (el) { el.toggleAttribute("hidden", el.getAttribute("data-solo").split(/\s+/).indexOf(n) < 0); });
      }
      activa(pasos[0]);
      // Franja estrecha a media altura de lo que queda visible por debajo de la gráfica (en el móvil va arriba, fija)
      var io = new IntersectionObserver(function (es) {
        es.forEach(function (e) { if (e.isIntersecting) activa(e.target); });
      }, { rootMargin: "-55% 0px -40% 0px" });
      pasos.forEach(function (p) { io.observe(p); });
    });
  }

  // Estudios: las fichas entran por abajo y salen por arriba encogiéndose como una ventana que se minimiza
  // («genie», idea de synchronized.studio, hecho desde cero). Usa las propiedades «scale» y «clip-path»,
  // así no choca con la inclinación (initTilt) ni con el filtro de pilares, que mueven «transform».
  function initGenie() {
    var cards = $$(".study"); // la ficha destacada no: es muy alta y quedaría rara
    if (!cards.length || !window.CSS || !CSS.supports("scale", "1 0.5")) return;
    document.documentElement.classList.add("has-genie");
    var subnav = $(".subnav[aria-label='Pilares']");
    var raf = 0;
    function pinta() {
      raf = 0;
      // Arriba, la ficha sale por debajo del menú y la barra de pilares (fijos), no por el borde de la pantalla
      var techo = subnav ? Math.max(0, subnav.getBoundingClientRect().bottom) : 0;
      var vh = window.innerHeight, zonaIn = vh * 0.2, zonaOut = vh * 0.16;
      // Primero se mide todo y después se escribe, para no obligar al navegador a recolocar la página en cada ficha
      var cambios = [];
      cards.forEach(function (c) {
        if (c.offsetParent === null) return; // grupo escondido por el filtro
        // La posición se mide sin el propio efecto ni la inclinación (desde la rejilla, que no se mueve)
        var top = c.offsetParent.getBoundingClientRect().top + c.offsetTop, h = c.offsetHeight, bottom = top + h;
        var g = 0, dir = "", oy = 0;
        // La ficha se encoge hacia el borde de la pantalla (al entrar) o hacia la barra de pilares (al salir):
        // --oy es la altura de ese borde dentro de la ficha, en px
        if (top > vh - zonaIn && top < vh) { g = (top - (vh - zonaIn)) / zonaIn; dir = "in"; oy = vh - top; }
        else if (bottom < techo + zonaOut && bottom > techo) { g = (techo + zonaOut - bottom) / zonaOut; dir = "out"; oy = techo - top; }
        else if (bottom <= techo && bottom > techo - vh * 0.5) { g = 1; dir = "out"; oy = h; }
        g = Math.round(Math.min(1, Math.max(0, g)) * 1000) / 1000;
        oy = Math.round(oy);
        if (c._g !== g || (g > 0 && c._oy !== oy)) cambios.push([c, g, dir, oy]);
      });
      cambios.forEach(function (x) {
        var c = x[0], g = x[1];
        c._g = g; c._oy = x[3];
        c.style.setProperty("--g", g);
        c.style.setProperty("--oy", x[3] + "px");
        c.classList.toggle("genie-in", x[2] === "in" && g > 0);
        c.classList.toggle("genie-out", x[2] === "out" && g > 0);
      });
    }
    function pide() { if (!raf) raf = requestAnimationFrame(pinta); }
    window.addEventListener("scroll", pide, { passive: true });
    window.addEventListener("resize", pide);
    pinta();
  }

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
          var c = lee("c" + i, "la carrera " + i, 120, 1200, "un tramo de carrera"), e = lee("e" + i, "la estación " + i, 20, 1800, "una estación");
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
        html += '<span class="hyx-ref">Tu estación más larga: la ' + largas[0][0] + " (" + escribeTiempo(largas[0][1]) + ").</span>";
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
    var hero = box.parentNode, punto = $(".hc-punto", box), lect = $(".hc-lectura", box);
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
      if (escritorio.matches) {
        var w = lect.offsetWidth, h = lect.offsetHeight, derecha = x < 560;
        var lx = derecha ? px + 28 : px - 28 - w;
        var ly = Math.max(96, Math.min(py - h - 24, hr.height - h - 16));
        lect.style.left = Math.max(8, Math.min(lx, hr.width - w - 8)) + "px";
        lect.style.top = ly + "px";
      } else { lect.style.left = ""; lect.style.top = ""; }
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
        box.setAttribute("data-zona", z + 1);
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
      else if (k === "Escape") { box.classList.remove("is-tocado"); tocado = false; return; }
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
    var gl = $(".glossary"), datosEl = $("#mapa-datos"), tools = gl && $(".glossary-tools", gl);
    if (!gl || !datosEl || !tools) return;
    var D;
    try { D = JSON.parse(datosEl.textContent); } catch (_) { return; }
    var NS = "http://www.w3.org/2000/svg";
    var term = {}, ficha = {};
    D.terminos.forEach(function (t) { term[t.id] = t; t.vec = []; });
    D.fichas.forEach(function (f) { ficha[f.url] = f; });
    D.enlaces.forEach(function (e) { term[e.a].vec.push(e.b); term[e.b].vec.push(e.a); });
    var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); };
    var mk = function (tag, at) { var el = document.createElementNS(NS, tag); for (var k in at) el.setAttribute(k, at[k]); return el; };

    var btn = document.createElement("button");
    btn.type = "button"; btn.className = "term-flip mapa-btn"; btn.textContent = "Ver como mapa";
    btn.setAttribute("aria-pressed", "false"); btn.setAttribute("aria-controls", "mapa");
    tools.insertBefore(btn, tools.children[1] || null);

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

  function trasIntro(fn) {
    if (document.documentElement.classList.contains("lac-intro")) document.addEventListener("lac-intro-fin", fn, { once: true });
    else fn();
  }

  function boot() {
    safe(initGlossaryCards, "initGlossaryCards");
    safe(initMapaGlosario, "initMapaGlosario");
    safe(initTilt, "initTilt");
    safe(initFoco, "initFoco");
    safe(initScrolly, "initScrolly");
    safe(initCalc, "initCalc");
    safe(initElige, "initElige");
    safe(initHyrox, "initHyrox");
    safe(initCurvaLactato, "initCurvaLactato");
    safe(initNav, "initNav");
    safe(initMenu, "initMenu");
    safe(initSearch, "initSearch");
    safe(initSigue, "initSigue");
    safe(initTools, "initTools");
    safe(initGlossaryTips, "initGlossaryTips");
    safe(initMessageForms, "initMessageForms");
    safe(initStats, "initStats");
    safe(initClips, "initClips");
    safe(initTicker, "initTicker");
    safe(initStudyFilter, "initStudyFilter");
    safe(initComparar, "initComparar");
    safe(initTimeline, "initTimeline");
    safe(initNavHeight, "initNavHeight");
    safe(initTry, "initTry");
    safe(initFichaBar, "initFichaBar");
    safe(initSubnavSpy, "initSubnavSpy");
    safe(initProgress, "initProgress");
    safe(initSteps, "initSteps");

    if (!reduced && window.gsap && window.ScrollTrigger) {
      try { gsap.registerPlugin(ScrollTrigger); } catch (_) {}
      // Lo que se anima al cargar espera a que acabe el intro (intro.js), para que no pase escondido
      trasIntro(function () {
        safe(initHeroCurve, "initHeroCurve");
        safe(initScrollCharts, "initScrollCharts");
        safe(initBars, "initBars");
        safe(initReveal, "initReveal");
        safe(initTimelineScroll, "initTimelineScroll");
        safe(initUnderline, "initUnderline");
        safe(initClipReveal, "initClipReveal");
        safe(initGenie, "initGenie");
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
