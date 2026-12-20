/* =====================================================================
   Portfolio · Franc Abel Zogning Tedongmouo
   - thème clair / sombre (mémorisé dans le navigateur)
   - menu mobile, menu des CV
   - photo de secours (initiales) si assets/img/photo.jpg est absente
   - illustration du principe de LoLiReg sur une série de mesures
   ===================================================================== */
(function () {
  "use strict";

  var root = document.documentElement;
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- Thème ---------- */
  var themeBtn = document.querySelector(".theme-toggle");
  var themeLabel = document.querySelector(".theme-label");

  function applyTheme(theme) {
    root.setAttribute("data-theme", theme);
    var dark = theme === "dark";
    themeBtn.setAttribute("aria-pressed", String(dark));
    themeLabel.textContent = dark ? "Thème clair" : "Thème sombre";
    drawSignal(false);
  }
  themeBtn.addEventListener("click", function () {
    var next = root.getAttribute("data-theme") === "dark" ? "light" : "dark";
    try { localStorage.setItem("theme", next); } catch (e) {}
    applyTheme(next);
  });

  /* ---------- Menu mobile ---------- */
  var navBtn = document.querySelector(".nav-toggle");
  var nav = document.getElementById("menu");
  navBtn.addEventListener("click", function () {
    var open = nav.classList.toggle("open");
    navBtn.setAttribute("aria-expanded", String(open));
  });
  nav.addEventListener("click", function (e) {
    if (e.target.tagName === "A") {
      nav.classList.remove("open");
      navBtn.setAttribute("aria-expanded", "false");
    }
  });

  /* ---------- Menu des CV ---------- */
  var cvBtn = document.querySelector(".cv-menu .btn");
  var cvList = document.getElementById("cv-list");
  function closeCv() { cvList.hidden = true; cvBtn.setAttribute("aria-expanded", "false"); }
  cvBtn.addEventListener("click", function (e) {
    e.stopPropagation();
    var open = cvList.hidden;
    cvList.hidden = !open;
    cvBtn.setAttribute("aria-expanded", String(open));
  });
  document.addEventListener("click", function (e) { if (!cvList.contains(e.target)) closeCv(); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") closeCv(); });

  /* ---------- Photo de secours ---------- */
  var photo = document.querySelector(".portrait img");
  function noPhoto() { photo.closest(".portrait").classList.add("no-photo"); }
  if (photo) {
    photo.addEventListener("error", noPhoto);
    if (photo.complete && photo.naturalWidth === 0) noPhoto();
  }

  /* ---------- Illustration LoLiReg ----------
     Série de fréquence cardiaque simulée (phases stables et pics).
     Chaque point est prédit par une régression linéaire sur les N
     dernières mesures ; il n'est « envoyé » que si l'écart dépasse le seuil. */
  var canvas = document.getElementById("signal");
  var ctx = canvas.getContext("2d");
  var N = 10, SEUIL = 2.5, LEN = 180;

  function rng(seed) { // générateur pseudo-aléatoire stable : même courbe à chaque visite
    return function () { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
  }
  var rand = rng(42);
  var series = [];
  for (var i = 0; i < LEN; i++) {
    var base = 66 + 6 * Math.sin(i / 22) + (i > 70 && i < 95 ? 18 * Math.sin((i - 70) / 25 * Math.PI) : 0);
    var spike = (i === 128 || i === 129) ? 22 : (i === 150 ? -9 : 0);
    series.push(base + spike + (rand() - 0.5) * 2.2);
  }

  function predict(win) { // moindres carrés sur la fenêtre, puis prédiction au point suivant
    var n = win.length, sx = 0, sy = 0, sxx = 0, sxy = 0;
    for (var k = 0; k < n; k++) { sx += k; sy += win[k]; sxx += k * k; sxy += k * win[k]; }
    var b1 = (n * sxy - sx * sy) / (n * sxx - sx * sx);
    var b0 = (sy - b1 * sx) / n;
    return b1 * n + b0;
  }
  var sent = series.map(function (y, t) {
    if (t < N) return true;
    return Math.abs(y - predict(series.slice(t - N, t))) > SEUIL;
  });

  function css(name) { return getComputedStyle(root).getPropertyValue(name).trim(); }

  function drawSignal(progress) {
    var dpr = window.devicePixelRatio || 1;
    var w = canvas.clientWidth, h = Math.max(120, Math.round(w * 0.18));
    if (!w) return;
    canvas.width = w * dpr; canvas.height = h * dpr; canvas.style.height = h + "px";
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);

    var min = 50, max = 100, pad = 8;
    var x = function (t) { return pad + (t / (LEN - 1)) * (w - 2 * pad); };
    var y = function (v) { return h - pad - ((v - min) / (max - min)) * (h - 2 * pad); };
    var upto = progress === false ? LEN : Math.max(2, Math.floor(progress * LEN));

    ctx.strokeStyle = css("--rule"); ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(pad, h - pad + .5); ctx.lineTo(w - pad, h - pad + .5); ctx.stroke();

    ctx.strokeStyle = css("--muted"); ctx.globalAlpha = 0.55; ctx.lineWidth = 1.4;
    ctx.beginPath();
    for (var t = 0; t < upto; t++) { t ? ctx.lineTo(x(t), y(series[t])) : ctx.moveTo(x(t), y(series[t])); }
    ctx.stroke(); ctx.globalAlpha = 1;

    // Points envoyés : des petits carrés, comme les pixels du logo EID²
    for (var s = 0; s < upto; s++) {
      if (!sent[s]) continue;
      ctx.fillStyle = (s % 3 === 0) ? css("--cyan-bright") : css("--signal");
      ctx.fillRect(x(s) - 3.5, y(series[s]) - 3.5, 7, 7);
    }
  }

  // Le tracé se dessine une fois, à l'arrivée, puis reste fixe
  if (reduceMotion) {
    drawSignal(false);
  } else {
    var start = null, DURATION = 2600;
    var step = function (ts) {
      if (!start) start = ts;
      var p = Math.min(1, (ts - start) / DURATION);
      drawSignal(p);
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }
  var resizeTimer;
  window.addEventListener("resize", function () {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(function () { drawSignal(false); }, 120);
  });

  // Libellé du bouton de thème au chargement
  applyTheme(root.getAttribute("data-theme") === "dark" ? "dark" : "light");
})();

/* ---------- Copier une adresse e-mail en un clic ---------- */
(function () {
  document.querySelectorAll(".copy-mail").forEach(function (btn) {
    var status = btn.parentNode.querySelector(".copy-status");
    btn.addEventListener("click", function () {
      var mail = btn.getAttribute("data-mail");
      var done = function () {
        burst(btn);
        status.textContent = "Adresse copiée";
        setTimeout(function () { status.textContent = ""; }, 2500);
      };
      var fail = function () { status.textContent = "Copie impossible : sélectionnez l'adresse"; };
      if (navigator.clipboard && window.isSecureContext) {
        navigator.clipboard.writeText(mail).then(done, fail);
      } else {
        var t = document.createElement("textarea");
        t.value = mail; document.body.appendChild(t); t.select();
        try { document.execCommand("copy"); done(); } catch (e) { fail(); }
        document.body.removeChild(t);
      }
    });
  });
})();

/* ---------- Animations EID² ---------- */
function burst(el) { // petit éclat de pixels quand une action réussit
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  var r = el.getBoundingClientRect(), cols = ["#1FADE0", "#EC3A81", "#1FADE0"];
  for (var i = 0; i < 12; i++) {
    var p = document.createElement("span");
    p.className = "burst";
    p.style.left = (r.left + r.width / 2) + "px";
    p.style.top = (r.top + r.height / 2) + "px";
    p.style.background = cols[i % 3];
    var a = (Math.PI * 2 * i) / 12, d = 30 + Math.random() * 30;
    p.style.setProperty("--x", Math.cos(a) * d + "px");
    p.style.setProperty("--y", Math.sin(a) * d - 15 + "px");
    document.body.appendChild(p);
    setTimeout(function (n) { n.remove(); }.bind(null, p), 750);
  }
}

(function () {
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Pixels qui montent dans l'accueil, surtout à droite, comme dans le logo
  var field = document.querySelector(".pixel-field");
  if (field) {
    var cols = ["#1FADE0", "#EC3A81", "#1FADE0", "#EC3A81", "#9BD7EF"];
    var h = field.offsetHeight || 600;
    for (var i = 0; i < 18; i++) {
      var sq = document.createElement("span");
      var size = [8, 10, 14, 18, 24, 30][i % 6];
      sq.style.width = sq.style.height = size + "px";
      sq.style.left = (60 + Math.random() * 38) + "%";
      sq.style.background = cols[i % cols.length];
      sq.style.setProperty("--d", (8 + Math.random() * 8).toFixed(1) + "s");
      sq.style.setProperty("--delay", (-Math.random() * 14).toFixed(1) + "s");
      sq.style.setProperty("--o", (0.25 + Math.random() * 0.45).toFixed(2));
      sq.style.setProperty("--h", (h + 60) + "px");
      sq.style.setProperty("--p", Math.random().toFixed(2));
      field.appendChild(sq);
    }
    // Léger effet de profondeur quand la souris bouge
    if (!reduce && window.matchMedia("(pointer: fine)").matches) {
      var hero = document.querySelector(".hero-band");
      hero.addEventListener("mousemove", function (e) {
        var rx = (e.clientX / window.innerWidth - 0.5) * -18;
        var ry = (e.clientY / window.innerHeight - 0.5) * -12;
        field.style.transform = "translate(" + rx + "px," + ry + "px)";
      });
      hero.addEventListener("mouseleave", function () { field.style.transform = ""; });
    }
  }

  // Les piles de pixels des titres et les barres d'énergie s'animent à l'arrivée
  var targets = document.querySelectorAll(".px-title, .bars");
  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add("in"); io.unobserve(en.target); }
      });
    }, { threshold: 0.4 });
    targets.forEach(function (t) { io.observe(t); });
  } else {
    targets.forEach(function (t) { t.classList.add("in"); });
  }

  // Petit éclat de pixels sur le bouton principal
  var main = document.querySelector(".btn-primary");
  if (main) main.addEventListener("click", function () { burst(main); });
})();

/* ---------- Lien du menu actif selon la section affichée ---------- */
(function () {
  var links = document.querySelectorAll(".nav a[href^='#']");
  if (!("IntersectionObserver" in window) || !links.length) return;
  var map = {};
  links.forEach(function (a) { map[a.getAttribute("href").slice(1)] = a; });
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (en) {
      if (!en.isIntersecting) return;
      links.forEach(function (a) { a.classList.remove("active"); });
      var a = map[en.target.id]; if (a) a.classList.add("active");
    });
  }, { rootMargin: "-45% 0px -50% 0px" });
  Object.keys(map).forEach(function (id) { var el = document.getElementById(id); if (el) io.observe(el); });
})();
