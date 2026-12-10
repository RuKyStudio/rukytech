/* RuKyTech — tema claro/oscuro + capa viva (tinta, tilt y progreso).
   Vanilla, sin framework. Se carga como script clásico con defer para que
   también funcione al abrir el HTML directamente (file://).
   Todo es mejora progresiva: sin JS o con reduced-motion, el contenido sigue entero. */

(function () {
  "use strict";

  var root = document.documentElement;
  var STORAGE_KEY = "rukytech-theme";
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

  /* Marca para CSS: hay JS. El contenido nunca depende de esto para ser visible. */
  root.classList.add("js");

  /* Revelado progresivo al hacer scroll. Se instala antes que el resto de
     mejoras para que un fallo posterior nunca deje contenido oculto. */
  var revealEls = Array.prototype.slice.call(document.querySelectorAll(".reveal"));

  function markVisible(el) {
    if (el.classList.contains("is-visible")) return;
    el.classList.add("is-visible");
    var panel = el.closest(".product-panel");
    if (panel) panel.classList.add("is-visible");
  }

  function revealInView() {
    var vh = window.innerHeight || document.documentElement.clientHeight;
    var limit = vh * 0.96;
    /* Al llegar al final de la página no queda scroll para empujar los
       últimos bloques al área segura: se revelan igualmente. */
    var atBottom = window.scrollY + vh >= document.documentElement.scrollHeight - 4;
    revealEls.forEach(function (el) {
      if (el.classList.contains("is-visible")) return;
      var rect = el.getBoundingClientRect();
      if (atBottom || (rect.top < limit && rect.bottom > 0)) markVisible(el);
    });
  }

  if (reduceMotion) {
    revealEls.forEach(markVisible);
  } else {
    if ("IntersectionObserver" in window) {
      var io = new IntersectionObserver(function (entries, obs) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            markVisible(entry.target);
            obs.unobserve(entry.target);
          }
        });
      }, { rootMargin: "0px 0px -10% 0px", threshold: 0.01 });
      revealEls.forEach(function (el) { io.observe(el); });
    }
    /* Red de seguridad: revisar también en scroll. Cubre entornos donde
       el observer no dispara (iframes de vista previa, etc.) para que el
       contenido siempre aparezca al bajar. */
    var revealRaf = null;
    var onScrollReveal = function () {
      if (revealRaf) return;
      revealRaf = window.requestAnimationFrame(function () {
        revealRaf = null;
        revealInView();
      });
    };
    window.addEventListener("scroll", onScrollReveal, { passive: true });
    window.addEventListener("resize", onScrollReveal, { passive: true });
    window.addEventListener("load", revealInView);
    revealInView();
  }

  function currentTheme() {
    var explicit = root.getAttribute("data-theme");
    if (explicit === "light" || explicit === "dark") return explicit;
    return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  }

  function applyTheme(theme, persist) {
    /* Evitar transiciones cruzadas al cambiar tema. */
    root.setAttribute("data-theme-switching", "");
    root.setAttribute("data-theme", theme);
    if (persist) {
      try { localStorage.setItem(STORAGE_KEY, theme); } catch (e) {}
    }
    updateToggleLabel(theme);
    window.dispatchEvent(new CustomEvent("rukytech:theme", { detail: { theme: theme } }));
    window.requestAnimationFrame(function () {
      window.requestAnimationFrame(function () {
        root.removeAttribute("data-theme-switching");
      });
    });
  }

  function updateToggleLabel(theme) {
    var btn = document.querySelector("[data-theme-toggle]");
    if (!btn) return;
    var goingToDark = theme !== "dark";
    var label = goingToDark ? "Cambiar a modo oscuro" : "Cambiar a modo claro";
    btn.setAttribute("aria-label", label);
    btn.setAttribute("aria-pressed", theme === "dark" ? "true" : "false");
    btn.setAttribute("title", label);
    var slot = btn.querySelector("[data-theme-label]");
    if (slot) slot.textContent = goingToDark ? "Modo oscuro" : "Modo claro";
    var icon = btn.querySelector("[data-theme-icon]");
    if (icon) icon.textContent = theme === "dark" ? "☀" : "☾"; /* ☀ / ☾ */
  }

  /* Inicializar etiqueta del toggle. */
  updateToggleLabel(currentTheme());

  /* Botón de tema. */
  document.addEventListener("click", function (event) {
    var trigger = event.target.closest("[data-theme-toggle]");
    if (!trigger) return;
    var next = currentTheme() === "dark" ? "light" : "dark";
    applyTheme(next, true);
  });

  /* Un impacto de tinta acompaña cualquier clic de la página: la misma
     salpicadura del botón de tema, generalizada. No interrumpe campos de
     formulario y respeta reduced-motion. */
  document.addEventListener("click", function (event) {
    var target = event.target;
    if (target && target.closest && target.closest("input, textarea, select")) return;
    var x = event.clientX;
    var y = event.clientY;
    if (x <= 0 && y <= 0) {
      /* Clic sintetizado por teclado: usa el centro del elemento. */
      if (target && target.getBoundingClientRect) {
        var rect = target.getBoundingClientRect();
        x = rect.left + rect.width / 2;
        y = rect.top + rect.height / 2;
      } else {
        return;
      }
    }
    inkBurst(x, y);
  });

  function inkBurst(x, y) {
    if (reduceMotion) return;
    var burst = document.createElement("div");
    burst.className = "ink-burst";
    burst.style.left = x + "px";
    burst.style.top = y + "px";

    /* Núcleo irregular: da la sensación de tinta que se abre, no de círculo. */
    var core = document.createElement("span");
    core.className = "ink-core";
    core.style.setProperty("--blob", (18 + Math.random() * 14).toFixed(1) + "px");
    core.style.setProperty("--tilt", (Math.random() * 60 - 30).toFixed(0) + "deg");
    burst.appendChild(core);

    var count = 13;
    for (var i = 0; i < count; i++) {
      var dot = document.createElement("span");
      var angle = (Math.PI * 2 * i) / count + Math.random() * 0.55;
      var distance = 16 + Math.random() * 42;
      dot.style.setProperty("--dx", (Math.cos(angle) * distance).toFixed(1) + "px");
      dot.style.setProperty("--dy", (Math.sin(angle) * distance).toFixed(1) + "px");
      dot.style.setProperty("--size", (2.4 + Math.random() * 5.2).toFixed(1) + "px");
      dot.style.setProperty("--delay", Math.round(Math.random() * 70) + "ms");
      dot.className = i % 4 === 0 ? "ink-drop ink-drop-soft" : "ink-drop";
      burst.appendChild(dot);
    }

    document.body.appendChild(burst);
    window.setTimeout(function () { burst.remove(); }, 1000);
  }

  /* Reaccionar al cambio de preferencia del sistema si no hay elección guardada. */
  try {
    var mq = window.matchMedia("(prefers-color-scheme: dark)");
    var onChange = function (e) {
      var saved = null;
      try { saved = localStorage.getItem(STORAGE_KEY); } catch (err) {}
      if (saved !== "light" && saved !== "dark") {
        applyTheme(e.matches ? "dark" : "light", false);
      }
    };
    if (mq.addEventListener) mq.addEventListener("change", onChange);
    else if (mq.addListener) mq.addListener(onChange);
  } catch (e) {}

  /* Progreso de lectura: una línea de tinta que se llena. */
  var progressBar = document.querySelector("[data-scroll-progress]");
  if (progressBar) {
    var updateProgress = function () {
      var doc = document.documentElement;
      var max = doc.scrollHeight - window.innerHeight;
      var p = max > 0 ? window.scrollY / max : 0;
      p = Math.min(1, Math.max(0, p));
      progressBar.style.transform = "scaleX(" + p.toFixed(4) + ")";
      root.style.setProperty("--page-progress", p.toFixed(4));
    };
    updateProgress();
    window.addEventListener("scroll", updateProgress, { passive: true });
    window.addEventListener("resize", updateProgress, { passive: true });
  }

  /* Capas de arte que flotan con el desplazamiento, sin mover el contenido. */
  var parallaxEls = Array.prototype.slice.call(document.querySelectorAll("[data-scroll-parallax]"));
  var parallaxFrame = null;
  function updateParallax() {
    if (parallaxFrame) return;
    parallaxFrame = window.requestAnimationFrame(function () {
      parallaxFrame = null;
      var center = window.innerHeight * 0.5;
      parallaxEls.forEach(function (el) {
        var rect = el.getBoundingClientRect();
        var speed = parseFloat(el.getAttribute("data-scroll-parallax") || "0.04");
        var offset = Math.max(-32, Math.min(32, (center - rect.top - rect.height * 0.5) * speed));
        el.style.setProperty("--scroll-shift", offset.toFixed(1) + "px");
      });
    });
  }
  window.addEventListener("scroll", updateParallax, { passive: true });
  window.addEventListener("resize", updateParallax, { passive: true });
  updateParallax();

  /* Tilt 3D: las tarjetas se inclinan hacia el cursor. */
  if (finePointer && !reduceMotion) {
    document.querySelectorAll("[data-tilt]").forEach(function (el) {
      var max = parseFloat(el.getAttribute("data-tilt-max") || "6");
      var spotlight = el.hasAttribute("data-spotlight");

      el.addEventListener("pointermove", function (event) {
        var rect = el.getBoundingClientRect();
        var px = (event.clientX - rect.left) / rect.width - 0.5;
        var py = (event.clientY - rect.top) / rect.height - 0.5;
        el.style.setProperty("--ry", (px * max * 2).toFixed(2) + "deg");
        el.style.setProperty("--rx", (-py * max * 2).toFixed(2) + "deg");
        if (spotlight) {
          el.style.setProperty("--mx", ((px + 0.5) * 100).toFixed(1) + "%");
          el.style.setProperty("--my", ((py + 0.5) * 100).toFixed(1) + "%");
        }
      }, { passive: true });

      el.addEventListener("pointerleave", function () {
        el.style.setProperty("--rx", "0deg");
        el.style.setProperty("--ry", "0deg");
      });
    });
  }

  /* Botones magnéticos: se acercan un poco al cursor. */
  if (finePointer && !reduceMotion) {
    document.querySelectorAll("[data-magnetic]").forEach(function (el) {
      var strength = parseFloat(el.getAttribute("data-magnetic") || "8");
      el.addEventListener("pointermove", function (event) {
        var rect = el.getBoundingClientRect();
        var x = (event.clientX - (rect.left + rect.width / 2)) / (rect.width / 2);
        var y = (event.clientY - (rect.top + rect.height / 2)) / (rect.height / 2);
        el.style.setProperty("--btn-x", (x * strength).toFixed(1) + "px");
        el.style.setProperty("--btn-y", (y * strength).toFixed(1) + "px");
      }, { passive: true });
      el.addEventListener("pointerleave", function () {
        el.style.setProperty("--btn-x", "0px");
        el.style.setProperty("--btn-y", "0px");
      });
    });
  }

  /* Rastro de tinta en toda la página: ratón o lápiz, sin reduced-motion.
     Se decide por `pointerType` real (no por media query) para funcionar
     también en equipos híbridos con pantalla táctil. */
  var trailCanvas = document.querySelector("[data-ink-trail]");
  if (trailCanvas && !reduceMotion && trailCanvas.getContext) {
    var ctx = trailCanvas.getContext("2d");
    var dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    var points = [];
    var frame = null;
    var lastTime = 0;
    var accent = "#3b6fe0";
    var accentSoft = "#1e3a8a";

    function readColors() {
      var styles = window.getComputedStyle(root);
      accent = styles.getPropertyValue("--color-accent").trim() || "#3b6fe0";
      accentSoft = styles.getPropertyValue("--color-pastel-ink").trim() || "#1e3a8a";
    }
    readColors();
    new MutationObserver(readColors)
      .observe(root, { attributes: true, attributeFilter: ["data-theme"] });

    function sizeCanvas() {
      trailCanvas.width = Math.max(1, Math.round(window.innerWidth * dpr));
      trailCanvas.height = Math.max(1, Math.round(window.innerHeight * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    sizeCanvas();
    window.addEventListener("resize", sizeCanvas, { passive: true });

    function addPoint(x, y, life) {
      points.push({
        x: x + (Math.random() - 0.5) * 2.4,
        y: y + (Math.random() - 0.5) * 2.4,
        life: life == null ? 1 : life,
        soft: Math.random() < 0.24
      });
      if (points.length > 70) points.shift();
    }

    function start() {
      if (!frame) {
        lastTime = 0;
        frame = window.requestAnimationFrame(drawTrail);
      }
    }

    var cursor = document.querySelector("[data-brush-cursor]");
    window.addEventListener("pointermove", function (event) {
      if (event.pointerType === "touch") return;
      var x = event.clientX;
      var y = event.clientY;
      if (cursor) {
        cursor.style.setProperty("--cursor-x", x + "px");
        cursor.style.setProperty("--cursor-y", y + "px");
        cursor.classList.add("is-active");
      }
      var previous = points[points.length - 1];
      if (previous) {
        var dx = x - previous.x;
        var dy = y - previous.y;
        if (dx * dx + dy * dy < 16) return;
      }
      addPoint(x, y);
      start();
    }, { passive: true });
    window.addEventListener("pointerleave", function () {
      if (cursor) cursor.classList.remove("is-active");
    });
    window.addEventListener("pointerdown", function (event) {
      if (cursor && event.pointerType !== "touch") cursor.classList.add("is-pressing");
    }, { passive: true });
    window.addEventListener("pointerup", function () {
      if (cursor) cursor.classList.remove("is-pressing");
    }, { passive: true });

    function drawTrail(now) {
      var dt = lastTime ? Math.min(now - lastTime, 48) : 16;
      lastTime = now;
      var width = trailCanvas.width / dpr;
      var height = trailCanvas.height / dpr;
      ctx.clearRect(0, 0, width, height);

      for (var i = points.length - 1; i >= 0; i--) {
        points[i].life -= dt / 1250;
        if (points[i].life <= 0) points.splice(i, 1);
      }

      ctx.lineCap = "round";
      ctx.lineJoin = "round";

      /* Dos pasadas: halo ancho + trazo central. Así la tinta se lee
         sobre blanco puro y sobre la tinta nocturna. */
      for (var pass = 0; pass < 2; pass++) {
        for (var j = 1; j < points.length; j++) {
          var a = points[j - 1];
          var b = points[j];
          var alpha = Math.min(a.life, b.life);
          if (alpha <= 0.02) continue;
          ctx.beginPath();
          ctx.strokeStyle = accent;
          ctx.globalAlpha = pass === 0 ? alpha * 0.15 : alpha * 0.62;
          ctx.lineWidth = pass === 0 ? 9 + 15 * alpha : 2.2 + 5.2 * alpha;
          ctx.moveTo(a.x, a.y);
          ctx.quadraticCurveTo(a.x, a.y, (a.x + b.x) / 2, (a.y + b.y) / 2);
          ctx.stroke();
        }
      }

      /* Punto de tinta en cada muestra: visible incluso con un solo gesto. */
      for (var k = 0; k < points.length; k++) {
        var point = points[k];
        if (point.life <= 0.02) continue;
        ctx.beginPath();
        ctx.globalAlpha = point.life * 0.62;
        ctx.fillStyle = point.soft ? accentSoft : accent;
        ctx.ellipse(point.x, point.y, 2.2 + 4.2 * point.life, 1.1 + 1.8 * point.life, -0.42, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = point.life * 0.24;
        ctx.fillStyle = accentSoft;
        ctx.beginPath();
        ctx.ellipse(point.x - 3, point.y + 2, 1.2 + point.life, 0.7, 0.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.ellipse(point.x + 3, point.y - 2, 1.4 + point.life, 0.55, -0.7, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      if (points.length) {
        frame = window.requestAnimationFrame(drawTrail);
      } else {
        frame = null;
        lastTime = 0;
      }
    }
  }
})();
