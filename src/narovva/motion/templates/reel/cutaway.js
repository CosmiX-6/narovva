/* The storybook cutaway (narovva.motion.cutaway): one building cut open, the story acted inside it.
 * window.CUCutaway(tl, deck, svg, overlay) draws the set once and puts every change on the GSAP timeline `tl`, so any
 * frame can be reached by seeking (HyperFrames renders by seeking). Timing matches the reel template: scene i starts
 * at the sum of the earlier durations minus OV each, and its spoken line j starts `parts[j].at` into it. */
(function () {
  const NS = "http://www.w3.org/2000/svg";
  const INK = "#221b34", LINE = "#473345", SKIN = "#fde2c3", RED = "#bf4842", GREEN = "#25856a", BLUE = "#2d6c9b";
  const TONE = { sun: "#f5d894", cream: "#f8e3b8", sky: "#b4cfe3", rose: "#f3c9ba", slate: "#a9b8c6", mint: "#bfe0cc", night: "#463d63" };
  const SHIRT = { red: "#c2464a", blue: "#3b6fa8", green: "#2f8a68", amber: "#d08a2a", violet: "#6d4f9c", grey: "#6b6478" };
  const ROUTE = { flow: "#3f8fcb", money: "#d08a2a", signal: "#6d4f9c", data: "#2d6c9b", people: "#bf4842" };
  const OV = 0.3;
  const B = { x0: 95, x1: 925, roof: 470, top: 505, mid: 870, low: 898, floor: 1273 };

  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const R = (x, y, w, h, fill, stroke = LINE, sw = 5, rx = 0) =>
    `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}"/>`;
  const P = (d, fill = "none", stroke = LINE, sw = 5, extra = "") =>
    `<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round" ${extra}/>`;
  const T = (x, y, text, size, fill = INK, anchor = "middle", extra = "") =>
    `<text x="${x}" y="${y}" font-size="${size}" fill="${fill}" text-anchor="${anchor}" ${extra}>${esc(text)}</text>`;

  // -- room layout: 2 rooms = one per floor; 3 = two up, one down; 4 = two and two --------------------------
  function layout(n) {
    const up = { y: B.top, h: B.mid - B.top }, dn = { y: B.low, h: B.floor - B.low };
    const full = (f) => ({ x: B.x0, w: B.x1 - B.x0, ...f });
    const split = (f, cut) => [{ x: B.x0, w: cut - B.x0, ...f }, { x: cut + 30, w: B.x1 - cut - 30, ...f }];
    if (n <= 2) return [full(up), full(dn)];
    if (n === 3) return [...split(up, 530), full(dn)];
    return [...split(up, 530), ...split(dn, 500)];
  }

  // -- furniture, by room kind (simple flat shapes at the room's right side) ----------------------------------
  function furniture(kind, r) {
    const f = r.y + r.h, x = r.x + r.w - 40, out = [];
    const add = (s) => out.push(s);
    switch (kind) {
      case "home":
        add(R(x - 200, f - 70, 190, 52, "#7ea6a0")); add(R(x - 196, f - 102, 70, 36, "#a7c7bb", LINE, 4, 8));
        add(P(`M${x - 250} ${f}V${f - 150}`, "none", "#916145", 7)); add(P(`M${x - 272} ${f - 150}h44l-10 -34h-24Z`, "#f7c860", LINE, 4)); break;
      case "office":
        add(R(x - 210, f - 92, 200, 14, "#916145")); add(P(`M${x - 196} ${f - 78}V${f}M${x - 24} ${f - 78}V${f}`, "none", "#916145", 8));
        add(R(x - 160, f - 178, 104, 72, "#2e3a4e", LINE, 5, 6)); add(R(x - 148, f - 166, 80, 48, "#7fc4e8", "none", 0, 3));
        add(P(`M${x - 108} ${f - 106}v14`, "none", LINE, 6)); break;
      case "lab":
        add(R(x - 230, f - 96, 220, 16, "#e8e2d6")); add(P(`M${x - 216} ${f - 80}V${f}M${x - 24} ${f - 80}V${f}`, "none", "#8d8a8a", 8));
        add(P(`M${x - 190} ${f - 150}v26l-22 28h56l-22 -28v-26`, "#9ad6c0", LINE, 4)); add(P(`M${x - 100} ${f - 140}h24v44h-24Z`, "#f2a8a0", LINE, 4)); break;
      case "server":
        for (let k = 0; k < 2; k++) {
          const sx = x - 90 - k * 96;
          add(R(sx - 40, f - 170, 80, 170, "#3a4357", LINE, 5, 6));
          for (let j = 0; j < 4; j++) add(`<circle class="led" cx="${sx + 22}" cy="${f - 146 + j * 36}" r="6" fill="${j % 2 ? "#5fd38d" : "#f6c453"}"/>` + P(`M${sx - 28} ${f - 146 + j * 36}h28`, "none", "#8a93a8", 5));
        }
        break;
      case "bank":
        add(`<circle cx="${x - 120}" cy="${f - 110}" r="86" fill="#b9c2cc" stroke="${LINE}" stroke-width="6"/>`);
        add(`<circle cx="${x - 120}" cy="${f - 110}" r="30" fill="#8d98a6" stroke="${LINE}" stroke-width="5"/>`);
        add(P(`M${x - 120} ${f - 140}v60M${x - 150} ${f - 110}h60`, "none", LINE, 5));
        for (let j = 0; j < 3; j++) add(`<ellipse cx="${x - 250}" cy="${f - 10 - j * 16}" rx="26" ry="9" fill="#f2c14e" stroke="${LINE}" stroke-width="3"/>`); break;
      case "shop":
        add(R(x - 240, f - 84, 230, 84, "#d79a8f")); add(R(x - 250, f - 94, 250, 14, "#b98562"));
        add(R(x - 230, f - 220, 200, 10, "#916145")); add(R(x - 220, f - 262, 40, 42, "#f7c860", LINE, 4)); add(R(x - 160, f - 256, 50, 36, "#7fc4e8", LINE, 4)); add(R(x - 92, f - 250, 40, 30, "#f2a8a0", LINE, 4)); break;
      case "factory":
        add(R(x - 220, f - 150, 200, 150, "#8f9bb0", LINE, 5, 6)); add(R(x - 196, f - 124, 70, 50, "#f6c453", LINE, 4));
        add(`<g class="gear" data-cx="${x - 70}" data-cy="${f - 100}">` + `<circle cx="${x - 70}" cy="${f - 100}" r="34" fill="#c8ced8" stroke="${LINE}" stroke-width="5" stroke-dasharray="12 8"/>` +
          `<circle cx="${x - 70}" cy="${f - 100}" r="12" fill="${LINE}"/></g>`); break;
      case "hospital":
        add(R(x - 250, f - 70, 230, 40, "#ffffff")); add(R(x - 250, f - 92, 60, 26, "#dbe9f2", LINE, 4, 6)); add(P(`M${x - 240} ${f - 30}V${f}M${x - 30} ${f - 30}V${f}`, "none", "#8d8a8a", 8));
        add(R(x - 120, r.y + 70, 60, 60, "#fff", LINE, 4, 8)); add(P(`M${x - 90} ${r.y + 82}v36M${x - 108} ${r.y + 100}h36`, "none", RED, 9)); break;
      case "government":
        add(P(`M${x - 250} ${f - 200}h220l-110 -50Z`, "#e8e2d6", LINE, 5));
        for (let j = 0; j < 4; j++) add(R(x - 240 + j * 58, f - 196, 22, 196, "#f3eee4", LINE, 4)); break;
      case "school":
        add(R(x - 260, r.y + 70, 230, 120, "#2f5a4a", "#916145", 8, 4)); add(P(`M${x - 236} ${r.y + 110}h90M${x - 236} ${r.y + 140}h150`, "none", "#e7efe9", 5));
        add(R(x - 200, f - 70, 150, 12, "#916145")); add(P(`M${x - 190} ${f - 58}V${f}M${x - 60} ${f - 58}V${f}`, "none", "#916145", 7)); break;
      case "studio":
        add(P(`M${x - 120} ${f}l40 -110l40 110M${x - 80} ${f - 110}v-20`, "none", LINE, 6)); add(R(x - 130, f - 170, 100, 50, "#3a4357", LINE, 5, 8));
        add(`<circle cx="${x - 30}" cy="${f - 145}" r="16" fill="#7fc4e8" stroke="${LINE}" stroke-width="4"/>`);
        add(P(`M${x - 250} ${f}v-170`, "none", LINE, 6)); add(P(`M${x - 280} ${f - 170}h60l-12 40h-36Z`, "#f7c860", LINE, 4)); break;
      default: // street
        add(P(`M${x - 60} ${f}V${f - 210}`, "none", "#5d656d", 8)); add(`<circle cx="${x - 60}" cy="${f - 218}" r="16" fill="#f7e38a" stroke="${LINE}" stroke-width="4"/>`);
        add(`<circle cx="${x - 200}" cy="${f - 170}" r="58" fill="#8fbf7f" stroke="${LINE}" stroke-width="5"/>`); add(P(`M${x - 200} ${f}V${f - 112}`, "none", "#916145", 12));
    }
    return out.join("");
  }

  // -- a character: feet at (0,0), about 170 tall --------------------------------------------------------------
  const HAIR = {
    short: `<path d="M-27 -4 Q-30 -34 0 -33 Q30 -34 27 -4 Q20 -22 0 -22 Q-20 -22 -27 -4Z" fill="#3b2a24"/>`,
    long: `<path d="M-29 18 Q-34 -36 0 -34 Q34 -36 29 18 L22 18 Q24 -14 0 -20 Q-24 -14 -22 18Z" fill="#5a3a2a"/>`,
    bun: `<circle cx="0" cy="-36" r="12" fill="#3b2a24"/><path d="M-27 -4 Q-28 -32 0 -32 Q28 -32 27 -4 Q18 -20 0 -20 Q-18 -20 -27 -4Z" fill="#3b2a24"/>`,
    bald: ``,
    cap: `<path d="M-28 -8 Q-28 -36 0 -36 Q28 -36 28 -8Z" fill="#2d6c9b"/><path d="M14 -10 h26 q4 0 2 5 h-28Z" fill="#2d6c9b"/>`,
    curly: `<g fill="#2b1d18"><circle cx="-18" cy="-20" r="12"/><circle cx="0" cy="-28" r="13"/><circle cx="18" cy="-20" r="12"/><circle cx="-26" cy="-6" r="9"/><circle cx="26" cy="-6" r="9"/></g>`,
  };
  const BROWS = {
    neutral: "", happy: "",
    worried: `M-15 -14 L-4 -17 M4 -17 L15 -14`, angry: `M-15 -18 L-4 -13 M4 -13 L15 -18`,
    shocked: `M-15 -19 Q-9 -24 -4 -19 M4 -19 Q9 -24 15 -19`, thinking: `M-15 -15 L-4 -15 M4 -18 L15 -15`,
  };
  const MOUTH = {
    neutral: `<path d="M-7 12 H7" stroke="${INK}" stroke-width="3.5" stroke-linecap="round" fill="none"/>`,
    happy: `<path d="M-10 9 Q0 20 10 9" stroke="${INK}" stroke-width="3.5" stroke-linecap="round" fill="none"/>`,
    worried: `<path d="M-9 15 Q0 8 9 15" stroke="${INK}" stroke-width="3.5" stroke-linecap="round" fill="none"/>`,
    angry: `<path d="M-9 14 Q0 9 9 14" stroke="${INK}" stroke-width="4" stroke-linecap="round" fill="none"/>`,
    shocked: `<ellipse cx="0" cy="13" rx="6" ry="8" fill="${INK}"/>`,
    thinking: `<path d="M-4 13 H9" stroke="${INK}" stroke-width="3.5" stroke-linecap="round" fill="none"/>`,
    talk: `<ellipse cx="0" cy="12" rx="8" ry="6" fill="#7a2f3a" stroke="${INK}" stroke-width="3"/>`,
  };
  function person(a) {
    const shirt = SHIRT[a.shirt] || SHIRT.red;
    const moods = Object.keys(MOUTH).map((m) => `<g id="${a.id}-m-${m}" opacity="${m === "neutral" ? 1 : 0}">${MOUTH[m]}</g>`).join("");
    const brows = Object.keys(BROWS).filter((m) => BROWS[m]).map((m) =>
      `<path id="${a.id}-b-${m}" d="${BROWS[m]}" stroke="${INK}" stroke-width="3.5" stroke-linecap="round" fill="none" opacity="0"/>`).join("");
    const arm = (side) => {
      const sx = side === "L" ? -21 : 21, hx = side === "L" ? -25 : 25;
      return `<g id="${a.id}-arm${side}"><path d="M${sx} -98 L${hx} -58" stroke="${shirt}" stroke-width="11" stroke-linecap="round"/>` +
        `<path d="M${sx} -98 L${hx} -58" stroke="${LINE}" stroke-width="0" /><circle cx="${hx}" cy="-54" r="7.5" fill="${SKIN}" stroke="${INK}" stroke-width="3"/></g>`;
    };
    const tag = a.label ? `<g id="${a.id}-tag" opacity="0"><rect x="${-a.label.length * 8 - 16}" y="-222" width="${a.label.length * 16 + 32}" height="38" rx="19" fill="#fff" stroke="${LINE}" stroke-width="3"/>` +
      T(0, -195, a.label, 22, INK) + `</g>` : "";
    return `<g id="${a.id}"><ellipse cx="0" cy="2" rx="30" ry="7" fill="rgba(34,27,52,.16)"/>` +
      `<g id="${a.id}-body">` +
      `<path id="${a.id}-legL" d="M-9 -52 L-11 -2" stroke="#2f2b3f" stroke-width="10" stroke-linecap="round"/>` +
      `<path id="${a.id}-legR" d="M9 -52 L11 -2" stroke="#2f2b3f" stroke-width="10" stroke-linecap="round"/>` +
      arm("L") + arm("R") +
      `<path d="M-24 -104 Q-27 -60 -21 -48 H21 Q27 -60 24 -104 Q0 -113 -24 -104Z" fill="${shirt}" stroke="${INK}" stroke-width="4"/>` +
      `<g id="${a.id}-head" transform="translate(0,-132)"><circle cx="0" cy="0" r="27" fill="${SKIN}" stroke="${INK}" stroke-width="4"/>` +
      (HAIR[a.hair] || "") + `<g id="${a.id}-eyes"><circle cx="-9" cy="-3" r="3.6" fill="${INK}"/><circle cx="9" cy="-3" r="3.6" fill="${INK}"/></g>` +
      brows + moods + `</g></g>` + tag + `</g>`;
  }

  // poses: arm angles (deg; 0 hangs down, + swings the left arm out and up, - the right one)
  const POSE = { idle: [6, -6], talk: [14, -30], point: [10, -96], cheer: [158, -158], shrug: [62, -62], worry: [146, -146], nod: [6, -6] };
  const MARK = {
    check: [GREEN, `M-16 2 L-4 14 L18 -12`], cross: [RED, `M-14 -14 L14 14 M14 -14 L-14 14`], alert: ["#d08a2a", `M0 -16 V4 M0 14 V15`],
    question: [BLUE, `M-9 -8 Q-9 -18 0 -18 Q10 -18 10 -9 Q10 -2 0 2 V6 M0 14 V15`], lock: [LINE, `M-12 -2 H12 V16 H-12Z M-7 -2 V-9 Q0 -18 7 -9 V-2`],
    up: [GREEN, `M0 16 V-14 M-12 -2 L0 -14 L12 -2`], down: [RED, `M0 -16 V14 M-12 2 L0 14 L12 2`],
  };

  window.CUCutaway = function (tl, deck, svg, overlay) {
    const W = deck.cutaway || {}, slides = deck.slides || [];
    const rooms = (W.rooms || []).slice(0, 4), actors = W.actors || [], props = W.props || [];
    const geo = layout(rooms.length);
    const room = {}; rooms.forEach((r, k) => (room[r.id] = { ...r, ...geo[k] }));
    let t = 0;
    const starts = slides.map((s) => { const st = t; t += s.duration - OV; return st; });
    const total = starts.length ? starts[starts.length - 1] + slides[slides.length - 1].duration : 1;
    const lineAt = (i, j) => starts[i] + (((slides[i].parts || [])[j] || {}).at ?? 0.15);
    const st = (i) => (slides[i].data || {});

    // -- the set -------------------------------------------------------------------------------------------
    let s = "";
    s += `<defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#bfe0e3"/><stop offset="1" stop-color="#d7ece6"/></linearGradient>` +
      `<clipPath id="tankclip"><rect x="438" y="288" width="204" height="156" rx="12"/></clipPath></defs>`;
    s += `<rect width="1080" height="1920" fill="url(#sky)"/>`;
    s += `<g id="clouds"><ellipse cx="180" cy="420" rx="90" ry="26" fill="#fff" opacity=".8"/><ellipse cx="880" cy="380" rx="110" ry="30" fill="#fff" opacity=".7"/></g>`;
    s += `<g id="cam">`;
    s += `<path d="M0 1090L220 850 468 1020 816 790 1080 1000V1450H0Z" fill="#a9b794"/>`;
    s += `<rect x="0" y="1285" width="1080" height="640" fill="#ebd0a2"/>`;
    s += P(`M925 470l79 40v772l-79 19Z`, "#a86d52", LINE, 5);
    rooms.forEach((r) => { const g = room[r.id]; s += R(g.x, g.y, g.w, g.h, TONE[r.tone] || TONE.cream); });
    // walls between rooms and the slabs
    if (rooms.length >= 3) s += R(530, B.top, 30, B.mid - B.top, "#8d746f");
    if (rooms.length >= 4) s += R(500, B.low, 40, B.floor - B.low, "#8d746f");
    s += R(B.x0, B.roof, B.x1 - B.x0, 35, "#ddaa81") + R(B.x0, B.mid, B.x1 - B.x0, 28, "#b98562") + R(B.x0, B.floor, B.x1 - B.x0, 28, "#ad7358");
    rooms.forEach((r) => { s += furniture(r.kind, room[r.id]); });
    rooms.forEach((r) => {
      const g = room[r.id], dark = r.tone === "night";
      s += T(g.x + 22, g.y + 40, r.label, 26, dark ? "#f3eee4" : INK, "start", 'letter-spacing="1.5"');
      s += `<rect id="dim-${r.id}" x="${g.x}" y="${g.y}" width="${g.w}" height="${g.h}" fill="${INK}" opacity="0"/>`;
      s += `<rect id="ring-${r.id}" x="${g.x + 4}" y="${g.y + 4}" width="${g.w - 8}" height="${g.h - 8}" fill="none" stroke="#a1273c" stroke-width="8" rx="4" opacity="0"/>`;
    });
    // the roof gauge
    const M = W.meter;
    if (M) {
      s += P(`M462 452v18M618 452v18`, "none", "#5d656d", 10);
      s += R(430, 280, 220, 172, "#fff", LINE, 6, 18);
      s += `<g clip-path="url(#tankclip)"><rect id="water" x="438" y="444" width="204" height="0" fill="#4fa3d6"/></g>`;
      s += T(540, 318, M.label, 22, INK, "middle", 'letter-spacing="1.5"');
    }
    // props (tiles), placed in their room's upper band
    const perRoom = {};
    props.forEach((p) => (perRoom[p.room] = (perRoom[p.room] || []).concat(p)));
    const propAt = {};
    Object.entries(perRoom).forEach(([rid, list]) => {
      const g = room[rid];
      list.forEach((p, k) => {
        const gap = Math.min(190, (g.w - 120) / list.length), x = g.x + 60 + gap / 2 + k * gap;
        propAt[p.id] = [x, g.y + 112];
        const icon = (window.CU_ICONS || {})[p.icon] || "";
        s += `<g transform="translate(${x},${g.y + 112})"><g id="prop-${p.id}" opacity="0">` + R(-42, -42, 84, 84, "#fff", LINE, 5, 18) +
          `<g transform="translate(-24,-24) scale(2)" fill="none" stroke="${INK}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${icon}</g>` +
          (p.label ? T(0, 70, p.label, 18, INK) : "") +
          `<g id="propx-${p.id}" opacity="0">${P("M-30 -30L30 30M30 -30L-30 30", "none", RED, 9)}</g></g></g>`;
      });
    });
    s += `<g id="routes"></g><g id="actors">` + actors.map(person).join("") + `</g><g id="marks"></g>`;
    s += `</g>`; // cam
    svg.innerHTML = s;

    const routesG = svg.querySelector("#routes"), marksG = svg.querySelector("#marks");
    const el = (tag, cls, html, parent) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; (parent || overlay).appendChild(e); return e; };
    const anchor = (id) => (propAt[id] ? propAt[id] : room[id] ? [room[id].x + room[id].w / 2, room[id].y + room[id].h * 0.42] : [540, 900]);
    const floorOf = (rid) => (room[rid] && room[rid].y < B.mid ? 0 : 1);

    if (W.tag) el("div", "tag", esc(W.tag));
    if (deck.handle) el("div", "handle", "@" + esc(deck.handle));

    // -- ambient life: clouds drift, server LEDs blink, gears turn ------------------------------------------
    tl.fromTo("#clouds", { x: -30 }, { x: 40, duration: total, ease: "none" }, 0);
    svg.querySelectorAll(".led").forEach((led, k) => {
      for (let q = 0.4 + (k % 5) * 0.23; q < total; q += 1.1) tl.set(led, { opacity: 0.25 }, q).set(led, { opacity: 1 }, q + 0.35);
    });
    svg.querySelectorAll(".gear").forEach((g) => tl.fromTo(g, { rotation: 0 }, { rotation: total * 40, svgOrigin: `${g.dataset.cx} ${g.dataset.cy}`, duration: total, ease: "none" }, 0));

    // -- actors: where everyone stands, beat by beat ---------------------------------------------------------
    const where = {}; actors.forEach((a) => (where[a.id] = a.room));
    const placeAll = () => {
      const pos = {};
      rooms.forEach((r) => {
        const here = actors.filter((a) => where[a.id] === r.id), g = room[r.id];
        // in front of the furniture when alone; spread across the room when it's crowded
        const left = g.x + 70, right = g.x + g.w - (here.length > 1 ? 70 : g.w > 500 ? 300 : 200);
        here.forEach((a, k) => (pos[a.id] = [left + ((k + 1) * (right - left)) / (here.length + 1), g.y + g.h - 6]));
      });
      return pos;
    };
    let pos = placeAll();
    actors.forEach((a) => gsap.set(svg.querySelector("#" + a.id), { x: pos[a.id][0], y: pos[a.id][1] }));
    const mood = {}; actors.forEach((a) => (mood[a.id] = "neutral"));
    const setMood = (a, m, at) => {
      if (m === mood[a]) return;
      Object.keys(MOUTH).forEach((k) => tl.set(svg.querySelector(`#${a}-m-${k}`), { opacity: k === m ? 1 : 0 }, at));
      Object.keys(BROWS).filter((k) => BROWS[k]).forEach((k) => tl.set(svg.querySelector(`#${a}-b-${k}`), { opacity: k === m ? 1 : 0 }, at));
      mood[a] = m;
    };
    const pose = (a, name, at, dur = 0.35) => {
      const [l, r] = POSE[name] || POSE.idle;
      tl.to(svg.querySelector(`#${a}-armL`), { rotation: l, svgOrigin: "-21 -98", duration: dur, ease: "back.out(1.6)" }, at);
      tl.to(svg.querySelector(`#${a}-armR`), { rotation: r, svgOrigin: "21 -98", duration: dur, ease: "back.out(1.6)" }, at);
    };
    actors.forEach((a, k) => {
      gsap.set(svg.querySelector(`#${a.id}-armL`), { rotation: POSE.idle[0], svgOrigin: "-21 -98" });
      gsap.set(svg.querySelector(`#${a.id}-armR`), { rotation: POSE.idle[1], svgOrigin: "21 -98" });
      // breathing and blinking for the whole reel
      tl.fromTo(svg.querySelector(`#${a.id}-body`), { scaleY: 1 }, { scaleY: 1.018, svgOrigin: "0 0", duration: 1.3, ease: "sine.inOut", repeat: Math.ceil(total / 1.3), yoyo: true }, 0);
      const eyes = svg.querySelector(`#${a.id}-eyes`);
      for (let q = 1.2 + k * 0.7; q < total; q += 3.1 + (k % 2) * 0.6) tl.set(eyes, { scaleY: 0.12, svgOrigin: "0 -3" }, q).set(eyes, { scaleY: 1, svgOrigin: "0 -3" }, q + 0.12);
      const tag = svg.querySelector(`#${a.id}-tag`);
      if (tag) tl.fromTo(tag, { opacity: 0, y: 10 }, { opacity: 1, y: 0, duration: 0.3, ease: "back.out(2)" }, 0.2).to(tag, { opacity: 0, duration: 0.3 }, Math.min(3.2, total - 0.5));
    });

    // -- the gauge -------------------------------------------------------------------------------------------
    const levelY = (lv) => [444 - (156 * lv) / 100, (156 * lv) / 100];
    if (M) {
      const [y0, h0] = levelY(M.start);
      gsap.set("#water", { attr: { y: y0, height: h0 } });
    }
    const meterTexts = [];
    let meterWas = M ? M.start : null;

    // -- beat by beat ----------------------------------------------------------------------------------------
    let headPrev = null, capPrev = null;
    const camAt = (rid, at) => {
      const s = rid ? 1.045 : 1, g = rid ? room[rid] : null;
      const cx = g ? g.x + g.w / 2 : 540, cy = g ? g.y + g.h / 2 : 900;
      tl.to("#cam", { scale: s, x: cx * (1 - s), y: cy * (1 - s), svgOrigin: "0 0", duration: 0.9, ease: "power2.inOut" }, at);
    };
    let focusWas = null;
    slides.forEach((sl, i) => {
      const d = st(i), T0 = starts[i], end = T0 + sl.duration;
      // headline (crossfade with a little blur; the first is there from frame one)
      const h = el("div", "head", esc(d.headline || ""));
      // one line above the roof gauge when it fits, else two smaller ones (never down onto the tank at y 280)
      for (let fs = 52; h.offsetHeight > 70 && fs > 36; fs -= 2) h.style.fontSize = fs - 2 + "px";
      if (i === 0) tl.fromTo(h, { opacity: 0.001, y: 0 }, { opacity: 1, duration: 0.01 }, 0);
      else tl.fromTo(h, { opacity: 0, y: 14, filter: "blur(6px)" }, { opacity: 1, y: 0, filter: "blur(0px)", duration: 0.3, ease: "power3.out", immediateRender: false }, T0 + 0.05);
      if (headPrev) tl.to(headPrev, { opacity: 0, y: -10, duration: 0.18, ease: "power2.in" }, T0);
      headPrev = h;
      // focus: the camera leans toward the room, the others dim
      const f = d.focus && room[d.focus] ? d.focus : null;
      if (f !== focusWas) {
        rooms.forEach((r) => {
          tl.to("#dim-" + r.id, { opacity: f && r.id !== f ? 0.22 : 0, duration: 0.4 }, T0 + 0.05);
          tl.to("#ring-" + r.id, { opacity: r.id === f ? 1 : 0, duration: 0.3 }, T0 + 0.05);
        });
        camAt(f, T0);
        focusWas = f;
      }
      // the gauge moves on the beat that moves it (the first one from frame one)
      if (M && d.meter) {
        const [y, hh] = levelY(d.meter.level), low = d.meter.level < 25;
        tl.to("#water", { attr: { y, height: hh }, fill: low ? "#e07a6b" : "#4fa3d6", duration: i === 0 ? 1.4 : 0.9, ease: "power2.inOut" }, i === 0 ? 0.05 : T0 + 0.2);
        if (d.meter.text) {
          const tx = document.createElementNS(NS, "text");
          tx.setAttribute("x", 540); tx.setAttribute("y", 392); tx.setAttribute("text-anchor", "middle"); tx.setAttribute("font-size", 58);
          tx.setAttribute("fill", INK); tx.setAttribute("opacity", 0); tx.setAttribute("font-family", "Archivo Black"); tx.textContent = d.meter.text;
          svg.querySelector("#cam").appendChild(tx);
          const at = i === 0 ? 0.05 : T0 + 0.25;
          tl.fromTo(tx, { opacity: 0, scale: 0.6, svgOrigin: "540 372" }, { opacity: 1, scale: 1, svgOrigin: "540 372", duration: 0.3, ease: "back.out(2)", immediateRender: false }, at);
          if (meterTexts.length) tl.to(meterTexts[meterTexts.length - 1], { opacity: 0, duration: 0.15 }, at);
          meterTexts.push(tx);
        }
        meterWas = d.meter.level;
      }
      // moves: same floor = walk; another floor = out here, in there
      const before = { ...where };
      (d.moves || []).forEach((m) => { if (room[m.to]) where[m.who] = m.to; });
      const next = placeAll();
      actors.forEach((a) => {
        const [x0, y0] = pos[a.id], [x1, y1] = next[a.id];
        if (Math.abs(x0 - x1) < 1 && Math.abs(y0 - y1) < 1) return;
        const node = svg.querySelector("#" + a.id), go = T0 + 0.2;
        if (floorOf(before[a.id]) === floorOf(where[a.id])) {
          const dur = Math.min(1.6, 0.5 + Math.abs(x1 - x0) / 420);
          tl.to(node, { x: x1, duration: dur, ease: "power1.inOut" }, go);
          const steps = Math.max(2, Math.round(dur / 0.16));
          tl.fromTo(svg.querySelector(`#${a.id}-body`), { y: 0 }, { y: -5, duration: dur / steps, ease: "sine.inOut", repeat: steps - 1, yoyo: true, immediateRender: false }, go);
          tl.fromTo(svg.querySelector(`#${a.id}-legL`), { rotation: -16 }, { rotation: 16, svgOrigin: "-9 -52", duration: dur / steps, repeat: steps - 1, yoyo: true, immediateRender: false }, go);
          tl.fromTo(svg.querySelector(`#${a.id}-legR`), { rotation: 16 }, { rotation: -16, svgOrigin: "9 -52", duration: dur / steps, repeat: steps - 1, yoyo: true, immediateRender: false }, go);
          tl.set([svg.querySelector(`#${a.id}-legL`), svg.querySelector(`#${a.id}-legR`)], { rotation: 0 }, go + dur);
        } else {
          tl.to(node, { opacity: 0, y: y0 - 20, duration: 0.25, ease: "power2.in" }, go);
          tl.set(node, { x: x1, y: y1 - 20 }, go + 0.26);
          tl.to(node, { opacity: 1, y: y1, duration: 0.35, ease: "back.out(2)" }, go + 0.3);
        }
      });
      pos = next;
      // acts: a pose and a face, on the line they belong to; talk moves the mouth while the line is said
      (d.acts || []).forEach((x) => {
        const at = lineAt(i, x.line || 0);
        setMood(x.who, x.mood || "neutral", at);
        pose(x.who, x.act, at);
        const head = svg.querySelector(`#${x.who}-head`);
        if (x.act === "shrug") tl.to(head, { rotation: 10, svgOrigin: "0 -132", duration: 0.3, yoyo: true, repeat: 1 }, at);
        if (x.act === "nod") tl.to(head, { y: 6, duration: 0.18, yoyo: true, repeat: 3, ease: "sine.inOut" }, at);
        if (x.act === "cheer") tl.to(svg.querySelector(`#${x.who}-body`), { y: -18, duration: 0.22, yoyo: true, repeat: 3, ease: "power2.out" }, at + 0.1);
        if (x.act === "talk") {
          const p = (sl.parts || [])[x.line || 0] || { voice: 1.5 };
          const open = svg.querySelector(`#${x.who}-m-talk`), rest = svg.querySelector(`#${x.who}-m-${x.mood || "neutral"}`);
          for (let q = at; q < at + (p.voice || 1.5) - 0.1; q += 0.26) tl.set(open, { opacity: 1 }, q).set(rest, { opacity: 0 }, q).set(open, { opacity: 0 }, q + 0.13).set(rest, { opacity: 1 }, q + 0.13);
        }
        // the pose eases back at the end of the beat (cheer and point hold until then)
        pose(x.who, "idle", Math.max(at + 0.6, end - 0.45), 0.4);
      });
      // props: appear, switch off, break, light up, leave
      Object.entries(d.props || {}).forEach(([id, state]) => {
        const node = svg.querySelector("#prop-" + id), at = T0 + 0.25;
        if (!node) return;
        if (state === "gone") { tl.to(node, { opacity: 0, scale: 0.4, transformOrigin: "50% 40%", duration: 0.25 }, at); return; }
        tl.to(node, { opacity: state === "off" ? 0.45 : 1, duration: 0.25 }, at);
        tl.fromTo(node, { scale: 0.5 }, { scale: 1, transformOrigin: "50% 40%", duration: 0.4, ease: "back.out(2.4)", immediateRender: false }, at);
        tl.to("#propx-" + id, { opacity: state === "broken" ? 1 : 0, duration: 0.2 }, at + 0.3);
        if (state === "broken") tl.to(node, { rotation: 6, transformOrigin: "50% 40%", duration: 0.06, yoyo: true, repeat: 5 }, at + 0.3);
        if (state === "highlight") tl.to(node, { scale: 1.16, transformOrigin: "50% 40%", duration: 0.3, yoyo: true, repeat: 3, ease: "sine.inOut" }, at + 0.45);
      });
      // one route: dots travelling from one player to the other, what travels named at its middle
      if (d.route) {
        const [ax, ay] = anchor(d.route.from), [bx, by] = anchor(d.route.to);
        const mx = (ax + bx) / 2, my = Math.min(ay, by) - (Math.abs(ay - by) < 60 ? 130 : 40);
        const color = ROUTE[d.route.kind] || ROUTE.flow;
        const g = document.createElementNS(NS, "g");
        g.setAttribute("opacity", 0);
        g.innerHTML = `<path d="M${ax} ${ay} Q${mx} ${my} ${bx} ${by}" fill="none" stroke="${color}" stroke-width="11" stroke-linecap="round" stroke-dasharray="1 24" class="dots"/>` +
          `<circle cx="${bx}" cy="${by}" r="13" fill="${color}" stroke="#fff" stroke-width="4"/>` +
          (d.route.label ? `<g><rect x="${mx - d.route.label.length * 9 - 20}" y="${(ay + by) / 4 + my / 2 - 26}" width="${d.route.label.length * 18 + 40}" height="48" rx="24" fill="#fff" stroke="${color}" stroke-width="4"/>` +
            T(mx, (ay + by) / 4 + my / 2 + 9, d.route.label, 26, INK) + `</g>` : "");
        routesG.appendChild(g);
        const at = lineAt(i, d.route.line || 0);
        tl.fromTo(g, { opacity: 0 }, { opacity: 1, duration: 0.3, immediateRender: false }, at);
        tl.fromTo(g.querySelector(".dots"), { strokeDashoffset: 0 }, { strokeDashoffset: -50 * (end - at), duration: end - at, ease: "none", immediateRender: false }, at);
        tl.to(g, { opacity: 0, duration: 0.25 }, end - 0.3);
      }
      // a mark on a room or a prop
      if (d.mark && MARK[d.mark.kind]) {
        const [c, path] = MARK[d.mark.kind], id = d.mark.on;
        const [x, y] = propAt[id] ? [propAt[id][0] + 44, propAt[id][1] - 44] : room[id] ? [room[id].x + room[id].w - 60, room[id].y + 62] : [540, 900];
        const g = document.createElementNS(NS, "g");
        g.setAttribute("opacity", 0);
        g.innerHTML = `<circle cx="${x}" cy="${y}" r="38" fill="#fff" stroke="${c}" stroke-width="7"/>` +
          `<path d="${path}" transform="translate(${x},${y}) scale(1.4)" fill="none" stroke="${c}" stroke-width="5.5" stroke-linecap="round" stroke-linejoin="round"/>`;
        marksG.appendChild(g);
        const at = lineAt(i, d.mark.line || 0);
        tl.fromTo(g, { opacity: 0, scale: 0.3, svgOrigin: `${x} ${y}` }, { opacity: 1, scale: 1, svgOrigin: `${x} ${y}`, duration: 0.35, ease: "back.out(2.6)", immediateRender: false }, at);
        tl.to(g, { opacity: 0, duration: 0.2 }, end - 0.25);
      }
      // a card in the panel under the building
      if (d.card) {
        const color = { info: BLUE, good: GREEN, bad: RED }[d.card.tone] || BLUE;
        const c = el("div", "card", `<div class="bar" style="background:${color}">${esc(d.card.title)}</div>` + d.card.lines.map((x) => `<div class="ln">${esc(x)}</div>`).join(""));
        const at = lineAt(i, d.card.line || 0);
        tl.fromTo(c, { opacity: 0, y: 40, scale: 0.92 }, { opacity: 1, y: 0, scale: 1, duration: 0.35, ease: "back.out(1.8)", immediateRender: false }, at);
        tl.to(c, { opacity: 0, duration: 0.25 }, end - 0.3);
      }
      if (d.cta) {
        const c = el("div", "cta", "Follow @" + esc(deck.handle || ""));
        tl.fromTo(c, { opacity: 0, scale: 0.7 }, { opacity: 1, scale: 1, duration: 0.4, ease: "back.out(2)", immediateRender: false }, T0 + 0.3);
      }
      // captions: one chip per spoken line, its key word in red
      (sl.parts || []).forEach((p, j) => {
        if (!p.caption) return;
        const words = String(p.caption).split(/\s+/), mark = String(p.cmark || "").toLowerCase().split(/\s+/).filter(Boolean);
        const norm = (w) => w.toLowerCase().replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, "");
        const html = words.map((w) => (mark.includes(norm(w)) ? `<span class="k">${esc(w)}</span>` : esc(w))).join(" ");
        const c = el("div", "cap", html), at = T0 + p.at;
        if (capPrev) tl.to(capPrev, { opacity: 0, duration: 0.1 }, at - 0.02);
        tl.fromTo(c, { opacity: 0, scale: 0.9 }, { opacity: 1, scale: 1, duration: 0.18, ease: "back.out(2)", immediateRender: false }, at);
        capPrev = c;
      });
    });
    if (capPrev) tl.to(capPrev, { opacity: 0, duration: 0.2 }, total - 0.25);
    tl.to({}, { duration: 0.001 }, total - 0.001); // the timeline spans the whole reel
    return tl;
  };
})();
