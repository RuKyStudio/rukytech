/* RuKyTech — motor cósmico.
   Fondo vivo: cielo, Vía Láctea, polvo, nebulosas painterly (ruido fBm +
   filtro Kuwahara tipo Slime Rancher), plasma, estrellas con glow, estrellas
   fugaces y rayos cósmicos.

   Se dibuja en un canvas fijo detrás del contenido. Sin JS, la capa CSS
   .starfield-global sigue funcionando como respaldo. Con
   prefers-reduced-motion se pinta un fotograma estático y no hay bucle. */

(function () {
  "use strict";

  var canvas = document.querySelector("[data-cosmos]");
  if (!canvas || !canvas.getContext) return;

  var root = document.documentElement;
  var ctx = canvas.getContext("2d", { alpha: true, desynchronized: true });
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var TAU = Math.PI * 2;

  var W = 0;
  var H = 0;
  var dpr = 1;
  var theme = "light";
  var pal = null;

  var stars = [];
  var shooters = [];
  var rays = [];
  var sky = null;
  var bgCache = null;
  var bgCtx = null;
  var lastBg = 0;
  var nebulaA = null;
  var nebulaB = null;
  var glows = {};
  var fieldGrads = [];

  var ready = false;
  var running = false;
  var frameId = 0;
  var lastFrame = 0;
  var start = 0;
  var scrollNow = 0;
  var scrollSmooth = 0;
  var lastShooter = 0;
  var lastRay = 0;

  var textureKey = "";
  var textureBusy = false;
  var idleId = 0;
  var resizeTimer = 0;

  /* ---------- Utilidades ---------- */

  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }

  function smoothstep(edge0, edge1, x) {
    var t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
    return t * t * (3 - 2 * t);
  }

  function makeRng(seed) {
    var s = seed >>> 0;
    return function () {
      s = (s + 0x6d2b79f5) >>> 0;
      var t = s;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  /* Ruido de gradiente 2D (Perlin simplificado). */
  function makeNoise(seed) {
    var rng = makeRng(seed);
    var p = new Uint8Array(256);
    var perm = new Uint8Array(512);
    var i;
    for (i = 0; i < 256; i++) p[i] = i;
    for (i = 255; i > 0; i--) {
      var j = (rng() * (i + 1)) | 0;
      var tmp = p[i]; p[i] = p[j]; p[j] = tmp;
    }
    for (i = 0; i < 512; i++) perm[i] = p[i & 255];

    function grad(hash, x, y) {
      switch (hash & 3) {
        case 0: return x + y;
        case 1: return -x + y;
        case 2: return x - y;
        default: return -x - y;
      }
    }
    function fade(t) { return t * t * (3 - 2 * t); }

    return function (x, y) {
      var X = Math.floor(x) & 255;
      var Y = Math.floor(y) & 255;
      var xf = x - Math.floor(x);
      var yf = y - Math.floor(y);
      var u = fade(xf);
      var v = fade(yf);
      var aa = perm[perm[X] + Y];
      var ab = perm[perm[X] + Y + 1];
      var ba = perm[perm[X + 1] + Y];
      var bb = perm[perm[X + 1] + Y + 1];
      var x1 = grad(aa, xf, yf) * (1 - u) + grad(ba, xf - 1, yf) * u;
      var x2 = grad(ab, xf, yf - 1) * (1 - u) + grad(bb, xf - 1, yf - 1) * u;
      return (x1 * (1 - v) + x2 * v) * 0.5 + 0.5;
    };
  }

  function fbm(noise, x, y, octaves) {
    var value = 0;
    var amp = 0.5;
    var freq = 1;
    var total = 0;
    for (var i = 0; i < octaves; i++) {
      value += noise(x * freq, y * freq) * amp;
      total += amp;
      amp *= 0.5;
      freq *= 2.03;
    }
    return value / total;
  }

  /* Filtro Kuwahara: convierte ruido en manchas de pincelada.
     Cada píxel toma la media del cuadrante con menor varianza. */
  function kuwahara(src, w, h, radius) {
    var out = new Uint8ClampedArray(src.length);
    for (var y = 0; y < h; y++) {
      for (var x = 0; x < w; x++) {
        var bestVar = Infinity;
        var bR = 0, bG = 0, bB = 0, bA = 0;
        for (var q = 0; q < 4; q++) {
          var x0 = x + ((q === 1 || q === 3) ? 0 : -radius);
          var x1 = x + ((q === 1 || q === 3) ? radius : 0);
          var y0 = y + (q >= 2 ? 0 : -radius);
          var y1 = y + (q >= 2 ? radius : 0);
          if (x0 < 0) x0 = 0;
          if (y0 < 0) y0 = 0;
          if (x1 > w - 1) x1 = w - 1;
          if (y1 > h - 1) y1 = h - 1;

          var n = 0, sr = 0, sg = 0, sb = 0, sa = 0;
          var sr2 = 0, sg2 = 0, sb2 = 0, sa2 = 0;
          for (var yy = y0; yy <= y1; yy++) {
            var row = yy * w * 4;
            for (var xx = x0; xx <= x1; xx++) {
              var i = row + xx * 4;
              var r = src[i], g = src[i + 1], b = src[i + 2], a = src[i + 3];
              sr += r; sg += g; sb += b; sa += a;
              sr2 += r * r; sg2 += g * g; sb2 += b * b; sa2 += a * a;
              n++;
            }
          }
          var mr = sr / n, mg = sg / n, mb = sb / n, ma = sa / n;
          var variance =
            (sr2 / n - mr * mr) +
            (sg2 / n - mg * mg) +
            (sb2 / n - mb * mb) +
            (sa2 / n - ma * ma) * 0.35;
          if (variance < bestVar) {
            bestVar = variance;
            bR = mr; bG = mg; bB = mb; bA = ma;
          }
        }
        var o = (y * w + x) * 4;
        out[o] = bR; out[o + 1] = bG; out[o + 2] = bB; out[o + 3] = bA;
      }
    }
    return out;
  }

  /* ---------- Paletas ---------- */

  function palette() {
    if (theme === "dark") {
      return {
        sky: ["#070b13", "#0b1424", "#111827"],
        nebulaA: ["#3b6fe0", "#7aa2f7", "#bfdbfe", "#6b55c9"],
        nebulaB: ["#1e3a8a", "#6b55c9", "#dbeafe", "#3b6fe0"],
        milky: "191,219,254",
        starCore: "#f7faff",
        starSoft: "#bfdbfe",
        starWarm: "#dbeafe",
        starAlpha: 1,
        nebulaAlpha: 0.62,
        accentRgb: "122,162,247",
        violetRgb: "139,123,216",
        glow: ["rgba(122,162,247,1)", "rgba(219,234,254,1)", "rgba(107,85,201,1)"]
      };
    }
    return {
      sky: ["#ffffff", "#f6f9ff", "#eaf1ff"],
      nebulaA: ["#c7d7ff", "#9db9ff", "#eef4ff", "#d9c9ff"],
      nebulaB: ["#b9c9ff", "#d9c9ff", "#ffffff", "#8fa7f5"],
      milky: "47,95,207",
      starCore: "#0f2c64",
      starSoft: "#2f5fcf",
      starWarm: "#3b6fe0",
      starAlpha: 0.95,
      nebulaAlpha: 0.34,
      accentRgb: "59,111,224",
      violetRgb: "139,123,216",
      glow: ["rgba(59,111,224,1)", "rgba(15,44,100,1)", "rgba(139,123,216,1)"]
    };
  }

  function hexToRgb(hex) {
    var h = hex.replace("#", "");
    return [
      parseInt(h.slice(0, 2), 16),
      parseInt(h.slice(2, 4), 16),
      parseInt(h.slice(4, 6), 16)
    ];
  }

  function mixColor(a, b, t) {
    return [
      Math.round(a[0] + (b[0] - a[0]) * t),
      Math.round(a[1] + (b[1] - a[1]) * t),
      Math.round(a[2] + (b[2] - a[2]) * t)
    ];
  }

  function ramp(stops, t) {
    t = clamp(t, 0, 1);
    for (var i = 0; i < stops.length - 1; i++) {
      var a = stops[i];
      var b = stops[i + 1];
      if (t <= b.at) {
        var local = (t - a.at) / (b.at - a.at || 1);
        return mixColor(a.c, b.c, local);
      }
    }
    return stops[stops.length - 1].c;
  }

  /* ---------- Texturas painterly ---------- */

  function buildNebula(size, colors, seed, squash) {
    var c = document.createElement("canvas");
    c.width = c.height = size;
    var g = c.getContext("2d");
    var img = g.createImageData(size, size);
    var data = img.data;
    var noise = makeNoise(seed);
    var noise2 = makeNoise(seed + 977);
    var stops = [
      { at: 0.0, c: hexToRgb(colors[0]) },
      { at: 0.4, c: hexToRgb(colors[1]) },
      { at: 0.7, c: hexToRgb(colors[2]) },
      { at: 1.0, c: hexToRgb(colors[3]) }
    ];

    for (var y = 0; y < size; y++) {
      for (var x = 0; x < size; x++) {
        var nx = x / size;
        var ny = y / size;
        var v = fbm(noise, nx * 3.1, ny * 3.1, 5) * 0.66 +
                fbm(noise2, nx * 7.6, ny * 7.6, 4) * 0.34;
        var dx = (nx - 0.5) * 2;
        var dy = (ny - 0.5) * 2;
        var dist = Math.sqrt(dx * dx * (squash || 0.9) + dy * dy * 1.12);
        var mask = smoothstep(1.08, 0.14, dist) * smoothstep(0.3, 0.72, v);
        var col = ramp(stops, (v - 0.28) / 0.58);
        var alpha = mask * 255 * (0.36 + 0.64 * clamp((v - 0.3) / 0.48, 0, 1));
        var i = (y * size + x) * 4;
        data[i] = col[0];
        data[i + 1] = col[1];
        data[i + 2] = col[2];
        data[i + 3] = alpha;
      }
    }

    img.data.set(kuwahara(data, size, size, 2));
    g.putImageData(img, 0, 0);
    return c;
  }

  /* ---------- Glow sprites ---------- */

  function buildGlow(color, size) {
    var c = document.createElement("canvas");
    c.width = c.height = size;
    var g = c.getContext("2d");
    var grd = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    grd.addColorStop(0, "rgba(255,255,255,0.95)");
    grd.addColorStop(0.16, color.replace("1)", "0.86)"));
    grd.addColorStop(0.42, color.replace("1)", "0.26)"));
    grd.addColorStop(1, color.replace("1)", "0)"));
    g.fillStyle = grd;
    g.fillRect(0, 0, size, size);
    return c;
  }

  function buildGlows(p) {
    glows.blue = buildGlow(p.glow[0], 128);
    glows.ink = buildGlow(p.glow[1], 128);
    glows.violet = buildGlow(p.glow[2], 128);
  }

  /* ---------- Estrellas ---------- */

  function buildStars(p) {
    var rng = makeRng(theme === "dark" ? 90210 : 12077);
    var count = Math.round(clamp((W * H) / 6400, 120, 280));
    var colors = [p.starCore, p.starSoft, p.starWarm];
    var arr = [];

    for (var i = 0; i < count; i++) {
      var near = i < count * 0.22;
      var hero = i < count * 0.07;
      var band = i >= count * 0.07 && i < count * 0.42;
      var x = rng();
      var y = rng();

      if (band) {
        /* Parte de las estrellas se concentra en la Vía Láctea. */
        var t = rng();
        x = 0.04 + t * 0.94;
        y = 0.18 + t * 0.38 + (rng() - 0.5) * 0.24;
        y = clamp(y, 0, 1);
      }

      var size = hero
        ? 1.5 + Math.pow(rng(), 1.6) * 2.1
        : near
          ? 0.7 + Math.pow(rng(), 2.1) * 1.5
          : 0.3 + Math.pow(rng(), 2.6) * 0.95;

      arr.push({
        x: x,
        y: y,
        size: size,
        alpha: (hero ? 0.82 : near ? 0.55 : 0.3) + rng() * 0.45,
        phase: rng() * TAU,
        speed: 0.28 + rng() * 1.5,
        parallax: hero ? 0.012 : near ? 0.035 + rng() * 0.07 : 0.008 + rng() * 0.03,
        wobble: 1 + rng() * 6,
        wobbleSpeed: 0.08 + rng() * 0.28,
        color: colors[(rng() * colors.length) | 0],
        glow: hero ? "blue" : (near && rng() > 0.45 ? (rng() > 0.5 ? "ink" : "blue") : null),
        sparkle: hero || rng() > 0.93,
        cross: hero
      });
    }
    stars = arr;
  }

  /* ---------- Cielo (Vía Láctea + polvo + viñeta) ---------- */

  function buildSky(p) {
    var c = document.createElement("canvas");
    c.width = Math.round(W * dpr);
    c.height = Math.round(H * dpr);
    var g = c.getContext("2d");
    g.setTransform(dpr, 0, 0, dpr, 0, 0);

    var grad = g.createLinearGradient(W * 0.12, 0, W * 0.82, H);
    grad.addColorStop(0, p.sky[0]);
    grad.addColorStop(0.52, p.sky[1]);
    grad.addColorStop(1, p.sky[2]);
    g.fillStyle = grad;
    g.fillRect(0, 0, W, H);

    /* Vía Láctea: banda diagonal con polvo y grumos. */
    g.save();
    g.translate(W * 0.5, H * 0.5);
    g.rotate(-0.36);
    var band = g.createLinearGradient(0, -H * 0.46, 0, H * 0.46);
    var a1 = theme === "dark" ? 0.16 : 0.1;
    var a2 = theme === "dark" ? 0.28 : 0.17;
    var a3 = theme === "dark" ? 0.12 : 0.08;
    band.addColorStop(0, "rgba(" + p.milky + ",0)");
    band.addColorStop(0.32, "rgba(" + p.milky + "," + a1 + ")");
    band.addColorStop(0.5, "rgba(" + p.milky + "," + a2 + ")");
    band.addColorStop(0.68, "rgba(" + p.milky + "," + a3 + ")");
    band.addColorStop(1, "rgba(" + p.milky + ",0)");
    g.fillStyle = band;
    g.fillRect(-W * 0.9, -H * 0.46, W * 1.8, H * 0.92);

    var rng = makeRng(771);
    for (var d = 0; d < 760; d++) {
      var dx = (rng() - 0.5) * W * 1.7;
      var dy = (rng() - 0.5) * H * 0.6;
      var r = 0.25 + rng() * 1.15;
      g.globalAlpha = 0.1 + rng() * 0.48;
      g.fillStyle = rng() > 0.72 ? p.starSoft : (theme === "dark" ? "#ffffff" : p.starCore);
      g.beginPath();
      g.arc(dx, dy, r, 0, TAU);
      g.fill();
    }
    g.restore();
    g.globalAlpha = 1;

    /* Gas lejano: dos halos muy suaves que rompen el gradiente. */
    var haloA = g.createRadialGradient(W * 0.74, H * 0.2, 0, W * 0.74, H * 0.2, Math.max(W, H) * 0.42);
    haloA.addColorStop(0, "rgba(" + p.accentRgb + "," + (theme === "dark" ? "0.2" : "0.1") + ")");
    haloA.addColorStop(1, "rgba(" + p.accentRgb + ",0)");
    g.fillStyle = haloA;
    g.fillRect(0, 0, W, H);

    var haloB = g.createRadialGradient(W * 0.18, H * 0.78, 0, W * 0.18, H * 0.78, Math.max(W, H) * 0.36);
    haloB.addColorStop(0, "rgba(" + p.violetRgb + "," + (theme === "dark" ? "0.18" : "0.09") + ")");
    haloB.addColorStop(1, "rgba(" + p.violetRgb + ",0)");
    g.fillStyle = haloB;
    g.fillRect(0, 0, W, H);

    /* Viñeta suave para dar profundidad. */
    var vignette = g.createRadialGradient(W * 0.5, H * 0.46, H * 0.2, W * 0.5, H * 0.46, H * 1.02);
    if (theme === "dark") {
      vignette.addColorStop(0, "rgba(0,0,0,0)");
      vignette.addColorStop(1, "rgba(0,0,0,0.5)");
    } else {
      vignette.addColorStop(0, "rgba(255,255,255,0)");
      vignette.addColorStop(1, "rgba(223,233,255,0.4)");
    }
    g.fillStyle = vignette;
    g.fillRect(0, 0, W, H);

    return c;
  }

  /* ---------- Nebulosas, plasma y campos ---------- */

  function drawNebulae(g, t) {
    if (!nebulaA) return;
    var p = pal;
    var base = theme === "dark" ? 1 : 0.82;

    var sizeA = Math.max(W * 0.78, H * 0.9);
    g.save();
    g.globalAlpha = p.nebulaAlpha;
    g.translate(W * 0.58 + Math.sin(t * 0.018) * W * 0.03, -H * 0.08 + Math.cos(t * 0.014) * H * 0.03);
    g.rotate(-0.12 + Math.sin(t * 0.01) * 0.05);
    g.drawImage(nebulaA, -sizeA / 2, -sizeA / 2, sizeA, sizeA);
    g.restore();

    var sizeB = Math.max(W * 0.56, H * 0.64);
    g.save();
    g.globalAlpha = p.nebulaAlpha * 0.78 * base;
    g.translate(-W * 0.06 + Math.cos(t * 0.012) * W * 0.025, H * 0.66 + Math.sin(t * 0.016) * H * 0.025);
    g.rotate(0.28 + Math.sin(t * 0.01) * 0.04);
    g.drawImage(nebulaB, -sizeB / 2, -sizeB / 2, sizeB, sizeB);
    g.restore();
  }

  function drawFields(g, t) {
    g.save();
    g.lineCap = "round";
    for (var i = 0; i < 3; i++) {
      var baseY = H * (0.2 + i * 0.28);
      var drift = Math.sin(t * 0.11 + i * 1.9) * H * 0.045;
      var grad = fieldGrads[i];
      if (!grad) continue;
      g.strokeStyle = grad;
      g.lineWidth = i === 1 ? 1.6 : 1;
      g.beginPath();
      g.moveTo(-W * 0.08, baseY + drift);
      g.bezierCurveTo(
        W * 0.26, baseY - H * 0.14 + drift,
        W * 0.68, baseY + H * 0.13 + drift,
        W * 1.08, baseY - H * 0.03
      );
      g.stroke();
    }
    g.restore();
  }

  /* Fondo cacheado: cielo + nebulosas + campos cambian despacio, así que
     se recomponen unas 5 veces por segundo y cada frame solo los copia. */
  var BG_MS = 190;

  function composeBackground(t) {
    if (!bgCtx || !sky) return;
    bgCtx.drawImage(sky, 0, 0, W, H);
    drawNebulae(bgCtx, t);
    drawFields(bgCtx, t);
  }

  /* ---------- Estrellas fugaces y rayos cósmicos ---------- */

  function spawnShooter() {
    if (reduceMotion) return;
    var fromLeft = Math.random() > 0.5;
    var x = fromLeft ? -40 : W * (0.55 + Math.random() * 0.4);
    var y = Math.random() * H * 0.42;
    var angle = fromLeft ? 0.42 + Math.random() * 0.18 : Math.PI - 0.42 - Math.random() * 0.18;
    var speed = 560 + Math.random() * 420;
    shooters.push({
      x: x,
      y: y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      life: 1,
      decay: 0.5 + Math.random() * 0.4,
      len: 100 + Math.random() * 130,
      width: 1 + Math.random() * 1.3
    });
  }

  function drawShooters(dt) {
    var p = pal;
    for (var i = shooters.length - 1; i >= 0; i--) {
      var s = shooters[i];
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.life -= s.decay * dt;
      if (s.life <= 0 || s.x < -260 || s.x > W + 260 || s.y > H + 260 || s.y < -260) {
        shooters.splice(i, 1);
        continue;
      }
      var norm = Math.sqrt(s.vx * s.vx + s.vy * s.vy) || 1;
      var tx = s.x - (s.vx / norm) * s.len;
      var ty = s.y - (s.vy / norm) * s.len;
      var trail = ctx.createLinearGradient(tx, ty, s.x, s.y);
      trail.addColorStop(0, "rgba(" + p.accentRgb + ",0)");
      trail.addColorStop(0.68, "rgba(" + p.accentRgb + "," + (0.42 * s.life) + ")");
      trail.addColorStop(1, "rgba(255,255,255," + (theme === "dark" ? 0.95 * s.life : 0.8 * s.life) + ")");
      ctx.strokeStyle = trail;
      ctx.lineWidth = s.width;
      ctx.lineCap = "round";
      ctx.globalAlpha = 1;
      ctx.beginPath();
      ctx.moveTo(tx, ty);
      ctx.lineTo(s.x, s.y);
      ctx.stroke();
      ctx.fillStyle = theme === "dark" ? "rgba(255,255,255," + s.life + ")" : "rgba(15,44,100," + s.life + ")";
      ctx.beginPath();
      ctx.arc(s.x, s.y, 1.9, 0, TAU);
      ctx.fill();
    }
  }

  function spawnRay() {
    if (reduceMotion) return;
    var fromTop = Math.random() > 0.5;
    var x = Math.random() * W;
    var y = fromTop ? -20 : H + 20;
    var angle = (fromTop ? 1 : -1) * (Math.PI * 0.5) + (Math.random() - 0.5) * 0.7;
    rays.push({
      x: x,
      y: y,
      vx: Math.cos(angle) * 260,
      vy: Math.sin(angle) * 260,
      life: 1,
      decay: 1.4 + Math.random() * 0.7,
      len: 40 + Math.random() * 90
    });
  }

  function drawRays(dt) {
    var p = pal;
    for (var i = rays.length - 1; i >= 0; i--) {
      var r = rays[i];
      r.x += r.vx * dt;
      r.y += r.vy * dt;
      r.life -= r.decay * dt;
      if (r.life <= 0) {
        rays.splice(i, 1);
        continue;
      }
      var norm = Math.sqrt(r.vx * r.vx + r.vy * r.vy) || 1;
      var tx = r.x - (r.vx / norm) * r.len;
      var ty = r.y - (r.vy / norm) * r.len;
      ctx.strokeStyle = "rgba(" + p.accentRgb + "," + (0.38 * r.life) + ")";
      ctx.lineWidth = 0.7;
      ctx.beginPath();
      ctx.moveTo(tx, ty);
      ctx.lineTo(r.x, r.y);
      ctx.stroke();
      ctx.fillStyle = "rgba(" + p.starSoft + "," + (0.5 * r.life) + ")";
      ctx.beginPath();
      ctx.arc(r.x, r.y, 1.1, 0, TAU);
      ctx.fill();
    }
  }

  /* ---------- Bucle ---------- */

  function drawStars(t) {
    var p = pal;
    var W2 = W;
    var H2 = H;

    for (var i = 0; i < stars.length; i++) {
      var s = stars[i];
      var x = s.x * W2 + Math.sin(t * s.wobbleSpeed + s.phase) * s.wobble;
      var y = (s.y * H2 - scrollSmooth * s.parallax) % H2;
      if (x < -12) x += W2;
      if (x > W2 + 12) x -= W2;
      if (y < 0) y += H2;
      if (y > H2) y -= H2;

      var tw = 0.5 + 0.5 * Math.sin(t * s.speed + s.phase);
      var alpha = clamp(s.alpha * (0.34 + 0.66 * tw) * p.starAlpha, 0, 1);
      if (alpha < 0.02) continue;

      if (s.glow && alpha > 0.18) {
        var glow = glows[s.glow] || glows.blue;
        var gs = s.size * (s.cross ? 22 : 15);
        ctx.globalAlpha = alpha * (s.cross ? 0.55 : 0.4);
        ctx.drawImage(glow, x - gs / 2, y - gs / 2, gs, gs);
      }

      ctx.globalAlpha = alpha;
      ctx.fillStyle = s.color;
      ctx.beginPath();
      ctx.arc(x, y, s.size, 0, TAU);
      ctx.fill();

      if (s.sparkle && alpha > 0.32) {
        var arm = s.size * (s.cross ? 6.5 : 3.6);
        ctx.globalAlpha = alpha * 0.62;
        ctx.strokeStyle = p.starSoft;
        ctx.lineWidth = s.cross ? 0.9 : 0.65;
        ctx.beginPath();
        ctx.moveTo(x - arm, y);
        ctx.lineTo(x + arm, y);
        ctx.moveTo(x, y - arm);
        ctx.lineTo(x, y + arm);
        ctx.stroke();
      }
    }
    ctx.globalAlpha = 1;
  }

  var lastPaint = 0;
  var FRAME_MS = 33;

  function paintFrame(now) {
    var t = (now - start) / 1000;
    var dt = lastFrame ? Math.min((now - lastFrame) / 1000, 0.05) : 0.016;
    lastFrame = now;

    scrollSmooth += (scrollNow - scrollSmooth) * 0.07;

    if (now - lastBg >= BG_MS) {
      composeBackground(t);
      lastBg = now;
    }
    ctx.drawImage(bgCache, 0, 0, W, H);
    drawStars(t);

    if (!reduceMotion) {
      if (now - lastShooter > 5400 + Math.random() * 4200) {
        spawnShooter();
        if (Math.random() > 0.72) spawnShooter();
        lastShooter = now;
      }
      if (now - lastRay > 9000 + Math.random() * 6000) {
        spawnRay();
        lastRay = now;
      }
      drawShooters(dt);
      drawRays(dt);
    }
  }

  function draw(now) {
    if (!sky || document.hidden) {
      running = false;
      return;
    }
    frameId = window.requestAnimationFrame(draw);
    /* 30 fps: el cielo es lento y así se libera el hilo principal. */
    if (now - lastPaint < FRAME_MS) return;
    lastPaint = now;
    paintFrame(now);
  }

  function staticFrame() {
    if (!sky) return;
    composeBackground(0);
    ctx.drawImage(bgCache, 0, 0, W, H);
    var saved = scrollSmooth;
    scrollSmooth = 0;
    drawStars(0);
    scrollSmooth = saved;
  }

  function startLoop() {
    if (reduceMotion) {
      staticFrame();
      return;
    }
    if (running) return;
    running = true;
    lastFrame = 0;
    lastPaint = 0;
    lastBg = 0;
    start = performance.now() - 1000;
    lastShooter = performance.now();
    lastRay = performance.now() - 4000;
    frameId = window.requestAnimationFrame(draw);
  }

  /* ---------- Texturas y construcción ---------- */

  function applyTextures() {
    if (textureBusy) return;
    var bucket = W < 700 ? "s" : "l";
    var key = theme + ":" + bucket;
    if (key === textureKey && nebulaA) return;
    textureBusy = true;

    var nebulaSize = W < 700 ? 170 : 240;
    var p = pal;

    /* Se deja respirar al navegador para no cortar el scroll. */
    window.setTimeout(function () {
      nebulaA = buildNebula(nebulaSize, p.nebulaA, 81, 0.9);
      nebulaB = buildNebula(nebulaSize, p.nebulaB, 47, 1.08);
      root.classList.add("has-painterly");
      textureKey = key;
      textureBusy = false;
      lastBg = 0;
      if (reduceMotion) staticFrame();
    }, 16);
  }

  function scheduleTextures() {
    if (idleId) {
      if (window.cancelIdleCallback) window.cancelIdleCallback(idleId);
      else window.clearTimeout(idleId);
      idleId = 0;
    }
    var run = function () {
      idleId = 0;
      applyTextures();
    };
    if ("requestIdleCallback" in window) {
      idleId = window.requestIdleCallback(run, { timeout: 1600 });
    } else {
      idleId = window.setTimeout(run, 240);
    }
  }

  function rebuild() {
    dpr = Math.min(window.devicePixelRatio || 1, 1.35);
    W = Math.max(320, window.innerWidth);
    H = Math.max(320, window.innerHeight);
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    canvas.style.width = W + "px";
    canvas.style.height = H + "px";
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    theme = root.getAttribute("data-theme") === "dark" ? "dark" : "light";
    pal = palette();
    buildGlows(pal);
    buildStars(pal);
    sky = buildSky(pal);

    bgCache = document.createElement("canvas");
    bgCache.width = canvas.width;
    bgCache.height = canvas.height;
    bgCtx = bgCache.getContext("2d");
    bgCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    lastBg = 0;

    /* Los degradados de los campos solo dependen del ancho y el tema:
       se crean una vez y se reutilizan en cada fotograma. */
    fieldGrads = [];
    var alphaBase = theme === "dark" ? 0.14 : 0.09;
    for (var i = 0; i < 3; i++) {
      var grad = ctx.createLinearGradient(0, 0, W, 0);
      grad.addColorStop(0, "rgba(" + pal.accentRgb + ",0)");
      grad.addColorStop(0.32, "rgba(" + pal.accentRgb + "," + alphaBase + ")");
      grad.addColorStop(0.62, "rgba(" + pal.violetRgb + "," + (alphaBase * 0.85) + ")");
      grad.addColorStop(1, "rgba(" + pal.violetRgb + ",0)");
      fieldGrads.push(grad);
    }

    if (running) {
      window.cancelAnimationFrame(frameId);
      running = false;
    }
    startLoop();
  }

  function onResize() {
    window.clearTimeout(resizeTimer);
    resizeTimer = window.setTimeout(function () {
      var previousBucket = W < 700 ? "s" : "l";
      rebuild();
      var nextBucket = W < 700 ? "s" : "l";
      if (previousBucket !== nextBucket) {
        textureKey = "";
        scheduleTextures();
      }
    }, 220);
  }

  function init() {
    rebuild();
    root.classList.add("cosmos-ready");
    ready = true;

    window.addEventListener("resize", onResize, { passive: true });
    window.addEventListener("scroll", function () {
      scrollNow = window.scrollY;
    }, { passive: true });
    scrollNow = window.scrollY;

    document.addEventListener("visibilitychange", function () {
      if (document.hidden) {
        window.cancelAnimationFrame(frameId);
        running = false;
      } else if (!reduceMotion) {
        startLoop();
      } else {
        staticFrame();
      }
    });

    window.addEventListener("rukytech:theme", function () {
      theme = root.getAttribute("data-theme") === "dark" ? "dark" : "light";
      textureKey = "";
      rebuild();
      scheduleTextures();
    });

    window.addEventListener("rukytech:shoot", function () {
      spawnShooter();
      spawnShooter();
    });

    scheduleTextures();
  }

  init();
})();
