(function () {
  "use strict";

  const root = document.documentElement;
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const canHover = window.matchMedia("(hover: hover)").matches;

  const $ = (selector, scope) => (scope || document).querySelector(selector);
  const $$ = (selector, scope) => Array.from((scope || document).querySelectorAll(selector));
  const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
  const clamp = (n, min = 0, max = 1) => Math.min(max, Math.max(min, n));
  // how far p has travelled through the window [a, b], as 0..1
  const seg = (p, a, b) => clamp((p - a) / (b - a));
  const easeInOut = (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);
  const easeInOutCubic = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

  /* ==========================================================================
     Intro: hold on the arch, then open it into the hero
     ========================================================================== */

  function openPage() {
    root.classList.add("is-loaded");
    root.classList.remove("is-loading");
  }

  if (reduceMotion) {
    openPage();
  } else {
    const fontsReady = document.fonts ? document.fonts.ready : Promise.resolve();
    // show the arch for a beat, wait for the display font, but never stall
    Promise.race([Promise.all([wait(1500), fontsReady]), wait(4000)]).then(() => {
      root.classList.add("is-revealing");
      setTimeout(openPage, 1050);
    });
  }

  /* ==========================================================================
     Hero network: a slowly turning globe of nodes with signals running
     along its edges. Scroll makes it rise, turn and light up.
     ========================================================================== */

  function createGlobe(canvas) {
    const ctx = canvas.getContext("2d");
    const api = { progress: 0, resize() {}, draw() {} };
    if (!ctx) return api;

    // points spread evenly over a sphere
    const COUNT = 420;
    const points = [];
    const golden = Math.PI * (3 - Math.sqrt(5));
    for (let i = 0; i < COUNT; i++) {
      const y = 1 - (i / (COUNT - 1)) * 2;
      const r = Math.sqrt(1 - y * y);
      points.push([Math.cos(golden * i) * r, y, Math.sin(golden * i) * r]);
    }

    // each point links to its three nearest neighbours
    const edges = [];
    const links = points.map(() => []);
    const seen = new Set();
    for (let i = 0; i < COUNT; i++) {
      const nearest = [];
      for (let j = 0; j < COUNT; j++) {
        if (i === j) continue;
        const dx = points[i][0] - points[j][0];
        const dy = points[i][1] - points[j][1];
        const dz = points[i][2] - points[j][2];
        nearest.push([dx * dx + dy * dy + dz * dz, j]);
      }
      nearest.sort((a, b) => a[0] - b[0]);
      for (let k = 0; k < 3; k++) {
        const j = nearest[k][1];
        const key = i < j ? i * COUNT + j : j * COUNT + i;
        if (seen.has(key)) continue;
        seen.add(key);
        links[i].push(edges.length);
        links[j].push(edges.length);
        edges.push([i, j]);
      }
    }

    // a few nodes near the top carry the names of the stack
    const names = ["Python", "PyTorch", "React", ".NET", "TypeScript", "TensorFlow", "SQL", "Node.js", "C#", "OpenCV"];
    const labels = new Map();
    const cap = [];
    for (let i = 0; i < COUNT; i++) if (points[i][1] < -0.72 && points[i][1] > -0.93) cap.push(i);
    names.forEach((name, n) => labels.set(cap[Math.floor(((n + 0.5) / names.length) * cap.length)], name));

    // signals: each one runs along an edge, then hops to a connected edge
    const signals = [];
    for (let i = 0; i < 36; i++) {
      const e = Math.floor(Math.random() * edges.length);
      signals.push({ e, from: edges[e][0], t: Math.random(), v: 0.5 + Math.random() * 0.7 });
    }

    const projected = points.map(() => [0, 0, 0]);
    let width = 0;
    let height = 0;
    let dpr = 1;
    let angle = 0;

    api.resize = function () {
      const box = canvas.getBoundingClientRect();
      dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      width = box.width;
      height = box.height;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
    };

    api.draw = function (dt) {
      if (!width) return;
      const p = api.progress;
      const lift = easeInOut(p);
      const radius = Math.max(width * 0.48, height * 0.74);
      const cx = width / 2;
      const cy = height * (0.6 - 0.25 * lift) + radius;
      angle += dt * (0.05 + 0.1 * p);

      const turn = angle + p * 1.3;
      const cosT = Math.cos(turn);
      const sinT = Math.sin(turn);
      const tilt = 0.32;
      const cosX = Math.cos(tilt);
      const sinX = Math.sin(tilt);

      for (let i = 0; i < COUNT; i++) {
        const pt = points[i];
        const x = pt[0] * cosT + pt[2] * sinT;
        const z = -pt[0] * sinT + pt[2] * cosT;
        const out = projected[i];
        out[0] = cx + x * radius;
        out[1] = cy + (pt[1] * cosX - z * sinX) * radius;
        out[2] = pt[1] * sinX + z * cosX;
      }

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);

      // the body: a soft, glowing sphere
      const halo = ctx.createRadialGradient(cx, cy, radius * 0.96, cx, cy, radius * 1.14);
      halo.addColorStop(0, "rgba(86, 150, 154, " + (0.2 + 0.16 * lift).toFixed(3) + ")");
      halo.addColorStop(1, "rgba(86, 150, 154, 0)");
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(cx, cy, radius * 1.14, 0, Math.PI * 2);
      ctx.fill();

      const body = ctx.createRadialGradient(cx, cy - radius * 0.66, radius * 0.04, cx, cy, radius);
      body.addColorStop(0, "rgba(140, 196, 200, " + (0.34 + 0.26 * lift).toFixed(3) + ")");
      body.addColorStop(0.45, "rgba(60, 110, 113, 0.34)");
      body.addColorStop(1, "rgba(40, 75, 99, 0.3)");
      ctx.fillStyle = body;
      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "rgba(170, 212, 215, 0.5)";
      ctx.lineWidth = 1.2;
      ctx.stroke();

      const visible = (pt) => pt[2] > -0.05 && pt[1] < height + 30 && pt[0] > -30 && pt[0] < width + 30;

      // edges, drawn in three passes so nearer lines are brighter
      const energy = 0.55 + 0.45 * lift;
      ctx.lineWidth = 1;
      for (let band = 0; band < 3; band++) {
        ctx.strokeStyle = "rgba(178, 218, 221, " + ((0.1 + band * 0.13) * energy).toFixed(3) + ")";
        ctx.beginPath();
        for (let e = 0; e < edges.length; e++) {
          const a = projected[edges[e][0]];
          const b = projected[edges[e][1]];
          if (!visible(a) || !visible(b)) continue;
          if (Math.min(2, Math.floor(((a[2] + b[2]) / 2) * 3)) !== band) continue;
          ctx.moveTo(a[0], a[1]);
          ctx.lineTo(b[0], b[1]);
        }
        ctx.stroke();
      }

      // nodes
      ctx.fillStyle = "rgba(226, 240, 241, 0.9)";
      ctx.beginPath();
      for (let i = 0; i < COUNT; i++) {
        const pt = projected[i];
        if (!visible(pt)) continue;
        const r = 1 + pt[2] * 1.5;
        ctx.moveTo(pt[0] + r, pt[1]);
        ctx.arc(pt[0], pt[1], r, 0, Math.PI * 2);
      }
      ctx.fill();

      // signals: more of them as the scroll goes on
      const active = Math.round(10 + 26 * lift);
      for (let i = 0; i < active; i++) {
        const s = signals[i];
        s.t += dt * s.v * (0.7 + 0.9 * p);
        if (s.t >= 1) {
          const edge = edges[s.e];
          const at = edge[0] === s.from ? edge[1] : edge[0];
          const options = links[at];
          s.e = options[Math.floor(Math.random() * options.length)];
          s.from = at;
          s.t = 0;
        }
        const edge = edges[s.e];
        const a = projected[s.from];
        const b = projected[edge[0] === s.from ? edge[1] : edge[0]];
        if (!visible(a) || !visible(b)) continue;
        const x = a[0] + (b[0] - a[0]) * s.t;
        const y = a[1] + (b[1] - a[1]) * s.t;
        ctx.fillStyle = "rgba(255, 255, 255, 0.22)";
        ctx.beginPath();
        ctx.arc(x, y, 7, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#ffffff";
        ctx.beginPath();
        ctx.arc(x, y, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }

      // labels
      ctx.font = "600 11px Inter, Helvetica, Arial, sans-serif";
      ctx.textBaseline = "middle";
      labels.forEach((name, i) => {
        const pt = projected[i];
        if (!visible(pt) || pt[2] < 0.2) return;
        const alpha = clamp((pt[2] - 0.2) * 2.2) * (0.45 + 0.4 * lift);
        ctx.strokeStyle = "rgba(226, 240, 241, " + alpha.toFixed(3) + ")";
        ctx.beginPath();
        ctx.arc(pt[0], pt[1], 6, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = "rgba(255, 255, 255, " + alpha.toFixed(3) + ")";
        ctx.fillText(name, pt[0] + 12, pt[1]);
      });
    };

    return api;
  }

  /* ==========================================================================
     Scroll engine
     Each scene maps a stretch of the page to a progress of 0..1 and hands
     it to an update function. Progress eases toward its target every
     frame, so the page glides instead of snapping to the wheel.
     ========================================================================== */

  const stage = $(".hero__stage");
  const scenes = [];
  let vh = window.innerHeight;
  let vw = window.innerWidth;

  // distance from the top of the document, ignoring transforms
  function docTop(el) {
    let y = 0;
    for (let node = el; node; node = node.offsetParent) y += node.offsetTop;
    return y;
  }

  // rest: the progress to show when motion is reduced (default: finished)
  function scene(el, range, update, options) {
    if (!el) return;
    const o = options || {};
    scenes.push({
      el,
      range,
      update,
      start: 0,
      end: 1,
      current: -1,
      ease: o.ease || 0.12,
      rest: o.rest === undefined ? 1 : o.rest,
    });
  }

  // whole-section travel: from entering at the bottom to leaving at the top
  const travel = (el) => () => {
    const top = docTop(el);
    return [top - vh, top + el.offsetHeight];
  };

  /* ---------- hero: the name flips in letter by letter ---------- */

  const hero = $("#hero");
  const heroLetters = $$(".hero__title .l");
  const heroTag = $("#hero-tag");
  const heroScroll = $("#hero-scroll");
  const globe = createGlobe($("#globe"));
  const HERO_SPAN = 1.15; // length of the hero timeline, in the units below

  scene(
    hero,
    () => [0, vh * 1.55],
    (p) => {
      heroLetters.forEach((letter, i) => {
        const at = i * 0.05;
        const flip = easeInOutCubic(seg(p, at / HERO_SPAN, (at + 0.75) / HERO_SPAN));
        const fade = easeInOut(seg(p, (at + 0.25) / HERO_SPAN, (at + 0.875) / HERO_SPAN));
        letter.style.transform = "rotateX(" + (180 * (1 - flip)).toFixed(2) + "deg)";
        letter.style.opacity = fade.toFixed(3);
      });

      const leave = seg(p, 0, 0.2 / HERO_SPAN);
      heroScroll.style.setProperty("--leave", reduceMotion ? "0" : leave.toFixed(3));
      heroScroll.style.translate = "-50% " + (-45 * leave).toFixed(1) + "px";
      heroScroll.style.pointerEvents = leave > 0.5 ? "none" : "";

      const arrive = easeInOut(seg(p, 0.75 / HERO_SPAN, 1 / HERO_SPAN));
      heroTag.style.opacity = arrive.toFixed(3);
      heroTag.style.transform = "translateY(" + (-40 * (1 - arrive)).toFixed(1) + "px)";

      globe.progress = p;
    },
  );

  /* ---------- arch reveals ---------- */

  $$("[data-mask]").forEach((el) => {
    scene(
      el,
      () => {
        const top = docTop(el);
        return [top - vh, top];
      },
      (p) => {
        const open = p >= 1;
        el.classList.toggle("is-open", open);
        if (open) return;
        const rest = 1 - p;
        el.style.setProperty("--mx", (rest * 50).toFixed(2) + "%");
        el.style.setProperty("--my", (rest * vh).toFixed(1) + "px");
        el.style.setProperty("--mr", (rest * Math.max(vw, vh)).toFixed(1) + "px");
      },
      { ease: 0.2 },
    );
  });

  /* ---------- statement: lines tip up into place, block drifts down ---------- */

  const statement = $("#statement");
  const statementInner = $(".statement__inner");
  const statementLines = $$(".statement .line");

  scene(statement, travel(statement), (p) => {
    statementLines.forEach((line, i) => {
      const local = seg(p, 0.1 + i * 0.05, 0.35 + i * 0.05);
      const move = 1 - easeInOutCubic(local);
      line.style.transform = "translateY(" + (50 * move).toFixed(2) + "%) rotateX(" + (75 * move).toFixed(2) + "deg)";
      line.style.opacity = easeInOut(local).toFixed(3);
    });
    // the block lags behind the scroll while the next section covers it
    statementInner.style.transform = reduceMotion ? "" : "translateY(" + (easeInOut(p) * 100).toFixed(2) + "%)";
  });

  /* ---------- about: portrait eases out of a slight zoom inside its arch ---------- */

  const introArch = $(".intro__arch");
  scene(
    introArch,
    travel(introArch),
    (p) => introArch.style.setProperty("--par", ((p - 0.5) * -14).toFixed(2)),
    { rest: 0.5 },
  );

  /* ---------- giant titles: the brackets open ---------- */

  $$("[data-bigtitle]").forEach((title) => {
    const left = $(".bigtitle__side--l", title);
    const right = $(".bigtitle__side--r", title);
    const rows = $$(".bigtitle__note > span > span", title);
    scene(
      title,
      () => {
        const top = docTop(title);
        return [top - vh, top - vh * 0.55];
      },
      (p) => {
        const shift = vw > 860 ? 0.35 * (1 - easeInOut(seg(p, 0, 0.645))) : 0;
        left.style.transform = "translateX(" + shift.toFixed(3) + "em)";
        right.style.transform = "translateX(" + (-shift).toFixed(3) + "em)";
        rows.forEach((row, i) => {
          const at = 0.125 + i * 0.05;
          const rise = 1 - easeInOut(seg(p, at / 0.775, (at + 0.5) / 0.775));
          row.style.transform = "translateY(" + (100 * rise).toFixed(1) + "%)";
        });
      },
    );
  });

  /* ---------- circle wipe ---------- */

  const wipe = $("#wipe");
  const wipeDisc = $(".wipe__disc");
  scene(
    wipe,
    () => {
      const top = docTop(wipe);
      return [top, top + wipe.offsetHeight - vh];
    },
    (p) => {
      const on = p > 0 && p < 1;
      wipe.classList.toggle("is-on", on);
      if (!on) return;
      // grow until the window is covered, then dissolve onto the skills arriving underneath
      wipeDisc.style.setProperty("--s", (0.025 + 1.225 * easeInOutCubic(seg(p, 0.03, 0.52))).toFixed(4));
      wipeDisc.style.setProperty("--o", (seg(p, 0, 0.04) * (1 - easeInOut(seg(p, 0.58, 0.9)))).toFixed(3));
    },
  );

  /* ---------- big line: lingers while the code scene rises over it ---------- */

  const usp = $("#usp");
  const uspInner = $(".usp__inner");
  scene(usp, travel(usp), (p) => (uspInner.style.transform = "translateY(" + (p * vh * 0.42).toFixed(1) + "px)"), {
    rest: 0,
  });

  /* ---------- code: typed by the scroll ---------- */

  const code = $("#code");
  const codePre = $("#code-pre");
  const codePct = $("#code-pct");
  const codeChars = [];
  let codeTyped = -1;
  const caret = document.createElement("span");
  caret.className = "code__caret";

  (function buildCode() {
    const source = codePre.textContent;
    const keywords = /^(from|import|class|def|return|self)$/;
    // comment | string | word | whitespace | anything else
    const tokens = source.match(/#[^\n]*|"[^"\n]*"|[A-Za-z_]\w*|\s+|[^\sA-Za-z_"#]+/g) || [];
    const fragment = document.createDocumentFragment();
    let previous = "";
    tokens.forEach((token) => {
      let type = "";
      if (token[0] === "#") type = "tok-c";
      else if (token[0] === '"') type = "tok-s";
      else if (keywords.test(token)) type = "tok-k";
      else if (previous === "class" || previous === "def" || token === "AliKhamis") type = "tok-f";
      if (/\S/.test(token)) previous = token;
      for (const char of token) {
        const span = document.createElement("span");
        span.className = type ? "ch " + type : "ch";
        span.textContent = char;
        fragment.appendChild(span);
        codeChars.push(span);
      }
    });
    codePre.textContent = "";
    codePre.appendChild(fragment);
    codePre.appendChild(caret);
  })();

  function typeCode(count) {
    if (count === codeTyped) return;
    const from = Math.max(0, Math.min(codeTyped, count));
    const to = Math.max(codeTyped, count);
    for (let i = from; i < to; i++) codeChars[i].classList.toggle("on", i < count);
    codeTyped = count;
    codePre.insertBefore(caret, codeChars[count] || null);
  }

  scene(
    code,
    () => {
      const top = docTop(code);
      // finished a little before the next section starts to open over it
      return [top - vh * 0.2, top + code.offsetHeight - vh * 2.15];
    },
    (p) => {
      typeCode(Math.round(p * codeChars.length));
      codePct.textContent = p <= 0 ? "scroll to run" : p >= 1 ? "done" : "running " + Math.min(99, Math.round(p * 100)) + "%";
    },
    { ease: 0.2 },
  );

  /* ---------- story: title lines drift against each other ---------- */

  const spot = $("#spot");
  scene(
    spot,
    travel(spot),
    (p) => {
      spot.style.setProperty("--l1", (-5 + 10 * p).toFixed(2));
      spot.style.setProperty("--l2", (-15 * p).toFixed(2));
    },
    { rest: 0.5 },
  );

  /* ==========================================================================
     Spotlight: the teal copy of the story shows through a circle that
     follows the cursor. On touch screens it drifts on its own.
     ========================================================================== */

  const spotArch = $("#spot-arch");
  const light = { x: 0, y: 0, cx: 0, cy: 0, size: 0, target: 0, inView: false, clock: 0 };

  function pointSpot(e) {
    const box = spot.getBoundingClientRect();
    light.x = e.clientX - box.left;
    light.y = e.clientY - box.top;
  }

  if (!reduceMotion && canHover) {
    spot.addEventListener("pointerenter", (e) => {
      pointSpot(e);
      light.cx = light.x;
      light.cy = light.y;
      light.target = 1;
    });
    spot.addEventListener("pointermove", pointSpot);
    spot.addEventListener("pointerleave", () => (light.target = 0));
  }

  function tickSpot(dt) {
    if (reduceMotion) return;
    if (!canHover) {
      // no cursor: circle slowly around the arch while the section is on screen
      light.target = light.inView ? 1 : 0;
      if (light.inView) {
        light.clock += dt;
        light.x = spotArch.offsetLeft + spotArch.offsetWidth * (0.5 + 0.3 * Math.cos(light.clock * 0.7));
        light.y = spotArch.offsetTop + spotArch.offsetHeight * (0.5 + 0.26 * Math.sin(light.clock * 0.9));
        // open where it is, instead of flying in from the corner
        if (light.size < 0.001) {
          light.cx = light.x;
          light.cy = light.y;
        }
      }
    }
    if (light.target === 0 && light.size < 0.001) return;
    const follow = 1 - Math.pow(1 - 0.14, dt * 60);
    light.cx += (light.x - light.cx) * follow;
    light.cy += (light.y - light.cy) * follow;
    light.size += (light.target - light.size) * (1 - Math.pow(1 - 0.09, dt * 60));
    spot.style.setProperty("--sx", light.cx.toFixed(1) + "px");
    spot.style.setProperty("--sy", light.cy.toFixed(1) + "px");
    spot.style.setProperty("--sp", light.size.toFixed(4));
  }

  /* ==========================================================================
     Big titles: every letter gets heavier the closer the cursor is
     ========================================================================== */

  const BASE_WEIGHT = 300;
  const varTitles = [];

  if (canHover && !reduceMotion) {
    $$("[data-var]").forEach((title) => {
      // wrap words (so lines still break between them) and then letters
      const walker = document.createTreeWalker(title, NodeFilter.SHOW_TEXT);
      const textNodes = [];
      while (walker.nextNode()) textNodes.push(walker.currentNode);
      const chars = [];
      textNodes.forEach((node) => {
        const fragment = document.createDocumentFragment();
        node.textContent.split(/(\s+)/).forEach((part) => {
          if (!part) return;
          if (/^\s+$/.test(part)) {
            fragment.appendChild(document.createTextNode(" "));
            return;
          }
          const word = document.createElement("span");
          word.className = "w";
          for (const char of part) {
            const letter = document.createElement("span");
            letter.className = "c";
            letter.textContent = char;
            word.appendChild(letter);
            chars.push({ el: letter, weight: BASE_WEIGHT });
          }
          fragment.appendChild(word);
        });
        node.replaceWith(fragment);
      });

      const state = { title, chars, x: 0, y: 0, hot: false, busy: false };
      const zone = title.parentElement;
      zone.addEventListener("pointermove", (e) => {
        state.x = e.clientX;
        state.y = e.clientY;
        state.hot = true;
        state.busy = true;
      });
      zone.addEventListener("pointerleave", () => (state.hot = false));
      varTitles.push(state);
    });
  }

  function tickVarTitles() {
    varTitles.forEach((state) => {
      if (!state.busy) return;
      const reach = Math.max(170, parseFloat(getComputedStyle(state.title).fontSize) * 1.5);
      // read every position first, then write, so the browser lays out once
      const targets = state.chars.map((char) => {
        if (!state.hot) return BASE_WEIGHT;
        const box = char.el.getBoundingClientRect();
        const distance = Math.hypot(state.x - (box.left + box.width / 2), state.y - (box.top + box.height / 2));
        return 900 - (900 - BASE_WEIGHT) * clamp(distance / reach);
      });
      let moving = false;
      state.chars.forEach((char, i) => {
        const next = char.weight + (targets[i] - char.weight) * 0.16;
        if (Math.abs(next - char.weight) < 0.5) return;
        char.weight = next;
        char.el.style.fontWeight = Math.round(next);
        moving = true;
      });
      if (!moving && !state.hot) {
        state.chars.forEach((char) => {
          char.weight = BASE_WEIGHT;
          char.el.style.fontWeight = "";
        });
        state.busy = false;
      }
    });
  }

  /* ==========================================================================
     Projects: one sticky frame shows the project under the cursor, or the
     one nearest the middle of the window while scrolling
     ========================================================================== */

  const work = $("#work");
  const projectRows = $$("[data-project]");
  const previewFrame = $("#preview");
  const previewLayers = projectRows.map((row) => {
    const layer = document.createElement("div");
    layer.className = "projects__layer";
    layer.appendChild($(".project__media", row).firstElementChild.cloneNode(true));
    previewFrame.appendChild(layer);
    return layer;
  });
  let activeProject = -1;
  let previewDepth = 1;
  let workInView = false;

  // hidden layers are clipped away, so lazy loading would wait until each one is first shown
  let previewsLoaded = false;
  function loadPreviews() {
    if (previewsLoaded) return;
    previewsLoaded = true;
    previewLayers.forEach((layer) => {
      const img = $("img", layer);
      if (img) img.loading = "eager";
    });
  }

  function showProject(index) {
    if (index === activeProject || index < 0) return;
    activeProject = index;
    projectRows.forEach((row, i) => row.classList.toggle("is-active", i === index));
    previewLayers.forEach((layer, i) => layer.classList.toggle("is-active", i === index));
    previewLayers[index].style.zIndex = ++previewDepth;
  }

  projectRows.forEach((row, i) => {
    row.addEventListener("pointerenter", () => showProject(i));
    row.addEventListener("focusin", () => showProject(i));
  });
  showProject(0);

  function pickProjectByScroll() {
    const middle = vh * 0.5;
    let best = -1;
    let bestDistance = Infinity;
    projectRows.forEach((row, i) => {
      const box = row.getBoundingClientRect();
      const distance = Math.abs(box.top + box.height / 2 - middle);
      if (distance < bestDistance) {
        bestDistance = distance;
        best = i;
      }
    });
    showProject(best);
  }

  /* ==========================================================================
     Things that only need to know whether an element is on screen
     ========================================================================== */

  const revealTargets = $$("[data-reveal]");
  const navLinks = $$(".nav__link");
  const linkFor = new Map(navLinks.map((link) => [$(link.getAttribute("href")), link]));
  let heroInView = true;

  if ("IntersectionObserver" in window) {
    const revealObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add("is-in");
          revealObserver.unobserve(entry.target);
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -6% 0px" },
    );
    revealTargets.forEach((el) => revealObserver.observe(el));

    // nav: mark the section that crosses the middle of the window
    const visible = new Set();
    const sectionObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) visible.add(entry.target);
          else visible.delete(entry.target);
        });
        // when two sections overlap the line, the later one wins
        let current = null;
        linkFor.forEach((link, section) => {
          if (visible.has(section)) current = link;
        });
        navLinks.forEach((link) => {
          const active = link === current;
          link.classList.toggle("is-active", active);
          if (active) link.setAttribute("aria-current", "true");
          else link.removeAttribute("aria-current");
        });
      },
      { rootMargin: "-50% 0px -50% 0px" },
    );
    linkFor.forEach((link, section) => section && sectionObserver.observe(section));

    // only spend frames on what can be seen
    const presence = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.target === stage) heroInView = entry.isIntersecting;
        else if (entry.target === work) {
          workInView = entry.isIntersecting;
          if (workInView) loadPreviews();
        }
        else if (entry.target === spot) light.inView = entry.isIntersecting;
      });
    });
    [stage, work, spot].forEach((el) => presence.observe(el));
  } else {
    revealTargets.forEach((el) => el.classList.add("is-in"));
    workInView = true;
    loadPreviews();
    light.inView = true;
  }

  /* ==========================================================================
     Header, menu and progress ring
     ========================================================================== */

  const header = $("#site-header");
  const nav = $("#nav");
  const navToggle = $("#nav-toggle");
  const main = $("main");
  const footer = $("#footer");
  const progress = $("#progress");
  let heroEnd = 0;
  let lastY = window.scrollY;

  function setMenu(open) {
    nav.classList.toggle("is-open", open);
    navToggle.setAttribute("aria-expanded", String(open));
  }

  navToggle.addEventListener("click", () => setMenu(!nav.classList.contains("is-open")));
  nav.addEventListener("click", (e) => {
    if (e.target.closest("a")) setMenu(false);
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && nav.classList.contains("is-open")) {
      setMenu(false);
      navToggle.focus();
    }
  });
  document.addEventListener("click", (e) => {
    if (nav.classList.contains("is-open") && !nav.contains(e.target)) setMenu(false);
  });

  function updateChrome(y) {
    const overHero = y < heroEnd;
    const menuOpen = nav.classList.contains("is-open");

    // light text over the dark hero and over the footer, pills everywhere else
    header.classList.toggle("is-on-dark", overHero || main.getBoundingClientRect().bottom < 50);
    header.classList.toggle("is-scrolled", !overHero);

    // past the hero: tuck away on the way down, return on the way up
    if (overHero || menuOpen) header.classList.remove("is-hidden");
    else if (y > lastY + 4) header.classList.add("is-hidden");
    else if (y < lastY - 4) header.classList.remove("is-hidden");

    const max = root.scrollHeight - window.innerHeight;
    progress.style.setProperty("--progress", max > 0 ? clamp(y / max).toFixed(3) : "0");
    progress.classList.toggle("is-visible", y > vh * 0.8);

    if (workInView && y !== lastY) pickProjectByScroll();
    lastY = y;
  }

  /* ==========================================================================
     Measure and run
     ========================================================================== */

  function measure() {
    vh = stage.offsetHeight || window.innerHeight;
    vw = root.clientWidth;
    scenes.forEach((s) => {
      const range = s.range();
      s.start = range[0];
      s.end = Math.max(range[1], range[0] + 1);
    });
    // the header stays in its hero colours until the statement has covered it
    heroEnd = reduceMotion ? vh * 0.6 : docTop(statement) - 70;
    // the footer can only wait under the page if it fits in the window
    footer.classList.toggle("is-tall", footer.offsetHeight > window.innerHeight);
    globe.resize();
  }

  let lastTime = 0;

  function frame(time) {
    const dt = Math.min(0.05, (time - lastTime) / 1000 || 0.016);
    lastTime = time;
    const y = window.scrollY;

    scenes.forEach((s) => {
      const target = clamp((y - s.start) / (s.end - s.start));
      let next;
      if (reduceMotion) next = s.rest;
      else if (s.current < 0) next = target;
      else {
        next = s.current + (target - s.current) * (1 - Math.pow(1 - s.ease, dt * 60));
        if (Math.abs(target - next) < 0.0005) next = target;
      }
      if (next !== s.current) {
        s.current = next;
        s.update(next);
      }
    });

    updateChrome(y);
    tickSpot(dt);
    tickVarTitles();
    if (heroInView) globe.draw(reduceMotion ? 0 : dt);

    requestAnimationFrame(frame);
  }

  measure();
  requestAnimationFrame(frame);

  // layout shifts when fonts and images arrive, so measure again
  let measureQueued = false;
  function queueMeasure() {
    if (measureQueued) return;
    measureQueued = true;
    requestAnimationFrame(() => {
      measureQueued = false;
      measure();
    });
  }
  window.addEventListener("resize", queueMeasure);
  window.addEventListener("load", queueMeasure);
  if (document.fonts) document.fonts.ready.then(queueMeasure);
  if ("ResizeObserver" in window) new ResizeObserver(queueMeasure).observe(main);

  /* ==========================================================================
     Contact: no backend, so hand the message to the visitor's email app
     ========================================================================== */

  const contactForm = $("#contact-form");
  const contactError = $("#contact-form-error");
  const copyEmailBtn = $("#copy-email-btn");
  const contactEmail = copyEmailBtn.dataset.email;

  contactForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const name = contactForm.elements.name.value.trim();
    const subject = contactForm.elements.subject.value.trim();
    const message = contactForm.elements.message.value.trim();
    if (!name || !message) {
      contactError.textContent = "Please add your name and a message.";
      (name ? contactForm.elements.message : contactForm.elements.name).focus();
      return;
    }
    contactError.textContent = "";
    const mailSubject = subject || `Portfolio contact from ${name}`;
    const body = `${message}\n\n- ${name}`;
    window.location.href = `mailto:${contactEmail}?subject=${encodeURIComponent(mailSubject)}&body=${encodeURIComponent(body)}`;
  });

  copyEmailBtn.addEventListener("click", () => {
    const selectAddress = () => {
      // clipboard blocked: select the address so it can be copied by hand
      const range = document.createRange();
      range.selectNodeContents($("#contact-email"));
      const selection = window.getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
    };
    if (!navigator.clipboard) {
      selectAddress();
      return;
    }
    navigator.clipboard.writeText(contactEmail).then(() => {
      copyEmailBtn.textContent = "Copied!";
      setTimeout(() => (copyEmailBtn.textContent = "Copy"), 2000);
    }, selectAddress);
  });
})();
