(function () {
  // Every load and reload starts at the royal entrance: the browser is told not to put the page back where it was
  // (a link to a section, like #rsvp, still opens there).
  if ("scrollRestoration" in history) history.scrollRestoration = "manual";
  if (!location.hash) scrollTo(0, 0);

  const D = window.INVITE, A = window.ART;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  // Milestones for the Varaha Studio admin (its tracker script, last in index.html, counts opens, phones, time on screen
  // and taps; no names, numbers or exact places). Taps made before that script arrives wait in window.varahaQ.
  const track = name => window.varaha ? window.varaha.track(name)
    : (window.varahaQ = window.varahaQ || []).push([name, "", performance.now()]);

  // The 3D entrance's pictures (js/entrance.js asks for them through invitePic). Phones and tablets get the lighter
  // copies in img/m/ (build/tools/phone_tex.py). The first view's pictures start downloading now, while the guest is
  // still looking at the "Tap to open" doors, instead of after the 3D code has arrived: on a slow network the scene is
  // there seconds sooner. entrance.js then gets them from the browser's memory, not the network.
  const lightPics = !matchMedia("(pointer: fine)").matches;
  // (computers get a 2x sharpened courtyard, build/tools/court_hd.py; phones the plain one)
  window.invitePic = name => (lightPics && ["gate", "door", "toran", "skyline", "elephant", "courtyard"].includes(name) ? "img/m/" : "img/") + name + ".webp";
  window.invitePic.early = ["sky", "skyline", "gate", "door", "toran", "elephant", "ref_curtain_l", "ref_curtain_r", "lantern"].map(n => {
    const i = new Image(); i.crossOrigin = "anonymous"; i.decoding = "async";    // same request as entrance.js makes
    i.src = window.invitePic(n); return i;
  });                                                   // (kept on invitePic, so they are never dropped half way)

  // Devanagari font for the blessing line: only its own letters (a few KB instead of the whole script)
  if (D.blessing) {
    const f = document.createElement("link");
    f.rel = "stylesheet";
    f.href = "https://fonts.googleapis.com/css2?family=Tiro+Devanagari+Hindi&display=swap&text=" + encodeURIComponent(D.blessing);
    document.head.appendChild(f);
  }

  // ---------- derived text ----------
  const ord = n => n + ((n % 100 > 10 && n % 100 < 14) ? "th" : (["th", "st", "nd", "rd"][n % 10] || "th"));
  const days = D.days.map(d => d.day);
  const monthYear = [D.month, D.year].filter(Boolean).join(" ");
  const derived = {
    dateShort: days.join(" & ") + (monthYear ? " · " + monthYear : ""),
    dateLong: days.map(ord).join(" & ") + (monthYear ? " " + monthYear : ""),
    "venue.cityShort": D.venue.city.split(",")[0]
  };
  const get = path => (path in derived) ? derived[path] : path.split(".").reduce((o, k) => (o == null ? o : o[k]), D);

  function chip(text) { const s = document.createElement("span"); s.className = "todo"; s.textContent = text; return s; }

  // While data.js says draft:true, the whole page carries a "Preview only" tag and a faint PREVIEW watermark, over
  // everything (doors and 3D scene too), so nobody takes a test copy for the final invitation. Taps go through them.
  // draft:false removes both. (The WhatsApp link card, img/og.jpg, stays clean: WhatsApp keeps a card for a long time,
  // and guests should never see "preview" on it.)
  if (D.draft) {
    const wm = document.createElement("div"); wm.className = "draft-mark"; wm.setAttribute("aria-hidden", "true");
    const tag = document.createElement("div"); tag.className = "draft-tag"; tag.textContent = "Preview only · for testing";
    document.body.append(wm, tag);
  }

  $$("[data-f]").forEach(el => {
    const v = get(el.dataset.f);
    el.textContent = v || "";
    if (!v && D.draft) el.appendChild(chip(el.dataset.f + " ?"));
  });
  // month / year missing -> visible chip next to every date
  if (!monthYear && D.draft) {
    $$('[data-f="dateShort"], [data-f="dateLong"]').forEach(el => { el.append(" "); el.appendChild(chip("Month & year ?")); });
  }

  // ---------- art ----------
  $("#art-defs").innerHTML = A.lanternDefs;               // our own constant SVG, no user content
  // pictures (see img/CREDITS.txt). Lamps and flowers are plain <img> in index.html; the royal entrance is a 3D scene in js/entrance.js.
  const img = (src, alt, cls, lazy) => {
    const i = new Image(); if (lazy) i.loading = "lazy";  // set before src, or the browser starts loading at once
    i.decoding = "async"; i.alt = alt; if (cls) i.className = cls; i.src = src; return i;
  };
  // blessing art named in data.js (our own file); none -> the empty <img> goes away
  $$("[data-art]").forEach(el => { const src = get(el.dataset.art); if (src) el.src = src; else el.remove(); });
  $(".peacock-wrap").appendChild(img("img/peacock_gold.webp", "Peacock and peahen on a branch, in gold", "", true));
  // the page's elephants are the 3D gate's picture, asked for the same way (address and crossOrigin), so it downloads
  // once, and phones get the lighter copy here too
  const elephant = (alt, cls) => {
    const i = new Image(); i.loading = "lazy"; i.crossOrigin = "anonymous";
    i.decoding = "async"; i.alt = alt; if (cls) i.className = cls; i.src = window.invitePic("elephant"); return i;
  };
  $(".elephant-wrap").appendChild(elephant("Royal elephant"));
  $(".elephant-pair").append(elephant("", "ep-l"), elephant("", "ep-r"));

  // ---------- events ----------
  // "Add to calendar" on each card: iPhones, iPads and Macs open the event's file (site/cal/, made by build/cal.mjs)
  // straight into Calendar; other phones and computers get Google Calendar with the event filled in.
  const when = window.inviteWhen ? window.inviteWhen(D) : [];
  const couple = `${D.bride.first} & ${D.groom.first}`;
  const pageLink = ($('meta[property="og:url"]') || {}).content || location.origin + "/";
  const apple = /iPhone|iPad|iPod|Macintosh/.test(navigator.userAgent);
  const gStamp = d => d.toISOString().replace(/[-:]/g, "").replace(/\.\d+/, "");
  const calLink = w => {
    const a = document.createElement("a"); a.className = "cal-add";
    if (apple) a.href = "cal/" + w.slug + ".ics";
    else {
      a.href = "https://calendar.google.com/calendar/render?" + new URLSearchParams({
        action: "TEMPLATE", text: `${w.ev.name} · ${couple}`, dates: gStamp(w.start) + "/" + gStamp(w.end || w.start),
        location: [D.venue.name, D.venue.city].filter(Boolean).join(", "),
        details: `${couple}'s wedding celebrations. Invitation: ${pageLink}`, ctz: "Asia/Kolkata"
      });
      a.target = "_blank"; a.rel = "noopener";
    }
    a.innerHTML = A.calIcon;                               // our own constant SVG
    a.append("Add to calendar");
    return a;
  };

  const daysEl = $(".days");
  D.days.forEach(day => {
    const head = document.createElement("div");
    head.className = "day-head rv";
    const mi = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"].indexOf(D.month);
    const weekday = (mi >= 0 && D.year) ? new Date(+D.year, mi, day.day).toLocaleDateString("en-GB", { weekday: "long" }) : "";
    const lbl = document.createElement("p"); lbl.className = "lbl"; lbl.textContent = day.label + (weekday ? " · " + weekday : "");
    const date = document.createElement("p"); date.className = "date";
    date.textContent = ord(day.day) + (D.month ? " " + D.month : "");
    if (!D.month && D.draft) { date.append(" "); date.appendChild(chip("Month ?")); }
    head.append(lbl, date);
    const cards = document.createElement("div"); cards.className = "day-cards";   // a row per day on wide screens
    daysEl.append(head, cards);
    day.events.forEach(ev => {
      const card = document.createElement("article");
      card.className = "card rv";
      if (ev.art) {                                         // a painting of the event, framed by the card's arch
        card.classList.add("has-art");
        const pic = img(ev.art, "", "ev-art", true); pic.width = 720; pic.height = 960;
        card.appendChild(pic);
      } else {
        card.innerHTML = A.canopy() + A.icon(ev.icon);     // our own constant SVG
      }
      const h = document.createElement("h3"); h.textContent = ev.name;
      const t = document.createElement("p"); t.className = "time"; t.textContent = ev.time;
      card.append(h, t);
      if (ev.note) { const n = document.createElement("p"); n.className = "note"; n.textContent = ev.note; card.append(n); }
      if (ev.dress || D.draft) {                            // dress code / colour for the event, from data.js
        const dr = document.createElement("p"); dr.className = "dress";
        if (ev.dress) dr.textContent = "Dress code: " + ev.dress; else dr.appendChild(chip("dress code ?"));
        card.append(dr);
      }
      const v = document.createElement("p"); v.className = "venue-mini"; v.textContent = D.venue.name;
      card.append(v);
      const w = when.find(x => x.ev === ev);
      if (w) card.append(calLink(w));
      cards.appendChild(card);
    });
  });

  // ---------- countdown, under the dates in the invitation (India dates) ----------
  const cd = $(".countdown");
  if (cd && when.length) {
    const indiaDay = t => Math.floor((t + 330 * 6e4) / 864e5);           // whole days, counted in India time
    const n = indiaDay(when[0].start.getTime()) - indiaDay(Date.now());
    const last = when[when.length - 1], over = (last.end || last.start).getTime() + 6 * 36e5;
    const num = document.createElement("span"), lbl = document.createElement("span");
    num.className = "cd-n"; lbl.className = "cd-l";
    if (n > 1) { num.textContent = n; lbl.textContent = "days to go"; }
    else if (n === 1) lbl.textContent = "Begins tomorrow";
    else if (Date.now() < over) lbl.textContent = "The celebrations have begun";
    if (lbl.textContent) { cd.append(num, lbl); cd.hidden = false; } else cd.remove();
  } else if (cd) cd.remove();

  // ---------- links ----------
  $("#mapBtn").href = "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(D.venue.mapQuery);
  $("#mapBtn").dataset.track = "location";             // the tracker does not know this maps address by itself
  $("#rsvpBtn").addEventListener("click", () => { if ($("#rsvpBtn").href) track("rsvp"); });   // the WhatsApp tap counts too
  const phone = (D.rsvp.phone || "").replace(/\D/g, "");
  if (phone) {                                        // a reply ready for the guest to fill in
    const msg = `Hi! RSVP for ${D.bride.first} & ${D.groom.first}'s wedding ` +
      `(${derived.dateLong}, ${D.venue.name}, ${derived["venue.cityShort"]})\n\nName: \nNumber of guests: \nAttending: Yes / No`;
    $("#rsvpBtn").href = "https://wa.me/" + phone + "?text=" + encodeURIComponent(msg);
  } else if (D.draft) {
    $("#rsvpBtn").removeAttribute("href");
    $("#rsvpBtn").appendChild(chip("number ?"));
  } else {
    $("#rsvp").remove();
  }
  // "Any queries?": a WhatsApp chat with a first line ready; its own number in data.js, or the RSVP number
  const askPhone = ((D.query && D.query.phone) || D.rsvp.phone || "").replace(/\D/g, "");
  if (askPhone) {
    const ask = `Hi! I have a question about ${D.bride.first} & ${D.groom.first}'s wedding: `;
    $("#askBtn").href = "https://wa.me/" + askPhone + "?text=" + encodeURIComponent(ask);
  } else if (D.draft) {
    $("#askBtn").removeAttribute("href");
    $("#askBtn").appendChild(chip("number ?"));
  } else if ($(".ask")) {
    $(".ask").remove();
  }

  // ---------- night lanterns (HTML) ----------
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  $$(".lanterns").forEach(box => {
    const n = +box.dataset.count || 20;
    for (let i = 0; i < n; i++) {
      const depth = Math.pow(rnd(), 1.5) * .85;           // 0 far .. 1 near
      const w = 12 + depth * depth * 46;
      const dur = 34 - depth * 16 + rnd() * 6;
      const el = document.createElement("div");
      el.className = "lantern";
      el.style.cssText = `--x:${(rnd() * 104 - 4).toFixed(1)}%;--w:${w.toFixed(1)}px;--dur:${dur.toFixed(1)}s;` +
        `--delay:${(-rnd() * dur).toFixed(1)}s;--o:${(.55 + depth * .45).toFixed(2)};--b:${depth < .25 ? 1.2 : depth > .92 ? 1 : 0}px;z-index:${Math.round(depth * 10)}`;
      el.innerHTML = '<div class="sway"><div class="halo"></div><svg viewBox="0 0 60 84"><use href="#lantern"/></svg></div>';
      box.appendChild(el);
    }
  });

  // ---------- looping art rests while it is off screen (keeps phones cool and scrolling smooth) ----------
  if ("IntersectionObserver" in window) {
    const io = new IntersectionObserver(entries => entries.forEach(e => {
      const el = e.target;
      if (el.pauseAnimations) e.isIntersecting ? el.unpauseAnimations() : el.pauseAnimations();   // card canopy (SVG)
      else el.classList.toggle("off", !e.isIntersecting);                                         // night lanterns (CSS)
    }), { rootMargin: "120px 0px" });
    $$(".night, .canopy-svg").forEach(el => io.observe(el));
  }

  // ---------- sound: the background song (data.js "music") and the door creak ("doorSound") ----------
  // Browsers allow no sound before the guest touches the page. The "Tap to open" doors below are that touch, so the
  // song starts there (and, should that page be skipped, on the first tap, click or key press anywhere; a scroll alone
  // does not count). The round button at the bottom left turns it off and on; while it is off the doors are silent
  // too. The song is fetched only at that first tap, and rests while the page is in the background.
  const btn = $(".music"), song = new Audio();
  const kinds = { webm: 'audio/webm; codecs="opus"', ogg: 'audio/ogg; codecs="opus"', m4a: "audio/mp4", mp3: "audio/mpeg" };
  const playable = list => [].concat(list || []).filter(u => song.canPlayType(kinds[u.split(".").pop()] || ""));
  const sources = playable(D.music);
  let playSong = () => {}, quiet = false;                // quiet: the guest turned the sound off
  if (sources.length) {
    let wanted = false;
    song.preload = "none"; song.loop = true; song.src = sources.shift();
    const gestures = ["click", "touchend", "keydown"], quietKeys = ["Tab", "Escape", "Shift", "Control", "Alt", "Meta"];
    const stopWaiting = () => gestures.forEach(t => removeEventListener(t, first, true));
    const start = () => { wanted = true; quiet = false; return song.play().then(stopWaiting, () => {}); };  // refused: wait
    playSong = start;
    function first(e) {
      if (btn.contains(e.target) || (e.type === "keydown" && quietKeys.includes(e.key))) return;
      start();
    }
    gestures.forEach(t => addEventListener(t, first, { capture: true, passive: true }));
    btn.addEventListener("click", () => {
      if (song.paused) { start(); track("music_on"); } else { wanted = false; quiet = true; song.pause(); track("music_off"); }
    });
    const show = () => {
      const on = !song.paused;
      btn.classList.toggle("on", on);
      btn.setAttribute("aria-pressed", on);
    };
    song.addEventListener("play", show);
    song.addEventListener("pause", show);
    song.addEventListener("playing", () => btn.classList.add("played"), { once: true });
    song.addEventListener("error", () => {
      if (sources.length) { song.src = sources.shift(); if (wanted) start(); }   // that file failed: try the next one
      else { btn.hidden = true; stopWaiting(); }                               // none works: no button
    });
    let away = false;
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) { away = !song.paused; song.pause(); }
      else if (away) { away = false; song.play().catch(() => {}); }
    });
    btn.hidden = false;
  } else if (D.draft && ![].concat(D.music || []).length) {   // no song yet: show where the button goes, with a chip
    btn.disabled = true;
    btn.appendChild(chip("song ?"));
    btn.hidden = false;
  }

  // the creak: fetched early (it is small) and played from memory, so it sounds the moment the doors move
  const doorUrl = playable(D.doorSound)[0], door = new Audio();
  let doorSrc = doorUrl, doorSet = "";
  if (doorUrl) setTimeout(() => fetch(doorUrl).then(r => r.ok ? r.blob() : Promise.reject())
    .then(b => { doorSrc = URL.createObjectURL(b); }).catch(() => {}), 500);
  function creak() {
    if (!doorUrl || quiet || document.hidden) return;
    if (doorSet !== doorSrc) { doorSet = doorSrc; door.src = doorSrc; }
    door.currentTime = 0;
    door.play().catch(() => {});
  }
  addEventListener("invite:doors", creak);               // js/entrance.js: the palace doors begin to open

  // ---------- 0. tap to open: the invitation's doors (every visit starts here) ----------
  const gate = $("#gate"), root = document.documentElement;
  if (gate) {
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const behind = [...document.body.children].filter(el => el !== gate && el.tagName !== "SCRIPT");
    behind.forEach(el => { el.inert = true; });            // nothing behind the doors can be tabbed to
    if (matchMedia("(pointer: fine)").matches) $(".gate-tap span", gate).textContent = "Click here to open";

    // the seal: the couple's initials in gold, cut down the middle where the doors meet (one half on each door).
    // Our own constant SVG; the two letters go in as text.
    let d = "";
    for (let k = 0; k <= 180; k++) {                        // a wax-seal edge with 18 soft lobes
      const t = k / 180 * Math.PI * 2, r = 45 + 2.4 * Math.cos(t * 18);
      d += (k ? "L" : "M") + (r * Math.cos(t)).toFixed(2) + " " + (r * Math.sin(t)).toFixed(2);
    }
    const ini = [D.bride.first, D.groom.first].map(n => (n || "?").charAt(0).toUpperCase());
    $$(".gc-seal", gate).forEach((s, i) => {
      s.innerHTML = `<svg viewBox="-50 -50 100 100" aria-hidden="true"><defs>
        <radialGradient id="sg${i}" cx="36%" cy="30%" r="80%"><stop offset="0" stop-color="#fff3c6"/><stop offset=".42" stop-color="#e4b65c"/><stop offset=".8" stop-color="#b07a2a"/><stop offset="1" stop-color="#8a5a1c"/></radialGradient>
        <radialGradient id="ss${i}"><stop offset=".62" stop-color="#000" stop-opacity=".5"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient></defs>
        <circle cx="1.5" cy="4.5" r="55" fill="url(#ss${i})"/><path d="${d}Z" fill="url(#sg${i})"/>
        <circle r="35.5" fill="none" stroke="#7a4c12" stroke-width="1.6" opacity=".75"/><circle r="32" fill="none" stroke="#fff4d0" stroke-width=".9" opacity=".7"/>
        <g font-family="Cinzel, Georgia, serif" font-size="25" font-weight="600" text-anchor="middle">
        <text x="-15.5" y="10.4" fill="#fff2c9" opacity=".8"></text><text x="15.5" y="10.4" fill="#fff2c9" opacity=".8"></text>
        <text x="-15.5" y="9.3" fill="#6b440f"></text><text x="15.5" y="9.3" fill="#6b440f"></text></g>
        <path d="M0-30l2.2 3.4-2.2 3.4-2.2-3.4zM0 30l2.2-3.4-2.2-3.4-2.2 3.4z" fill="#7a4c12" opacity=".7"/></svg>`;
      $$("text", s).forEach((t, k) => { t.textContent = ini[k % 2]; });
    });

    // gold dust drifting up
    const dust = $(".gate-dust", gate);
    let ds = 5; const dr = () => (ds = (ds * 16807) % 2147483647) / 2147483647;
    for (let k = 0; k < 18; k++) {
      const sp = document.createElement("i"), dur = 10 + dr() * 10;
      sp.style.cssText = `--x:${(dr() * 100).toFixed(1)}%;--s:${(2.5 + dr() * 4.5).toFixed(1)}px;--d:${dur.toFixed(1)}s;` +
        `--dl:${(-dr() * dur).toFixed(1)}s;--o:${(.3 + dr() * .55).toFixed(2)};--dx:${((dr() - .5) * 70).toFixed(0)}px`;
      dust.appendChild(sp);
    }

    // the words fade in once their font is there; on a slow network after 1.5 s in Georgia (they change when it comes)
    const ready = () => gate.classList.add("ready");
    setTimeout(ready, 1500);
    try {
      const has = () => [...document.fonts].some(f => /Cinzel/.test(f.family) && f.status === "loaded");
      if (has()) ready(); else document.fonts.addEventListener("loadingdone", () => { if (has()) ready(); });
    } catch (e) { ready(); }

    let opened = false;
    const anim = (el, frames, o) => el.animate(frames, { fill: "forwards", ...o });
    function open() {
      if (opened) return;
      opened = true;
      track("begin");
      playSong(); creak();                                 // inside the tap itself, so the browser lets them play
      gate.classList.add("opening");
      if (reduce || !gate.animate) {                       // less motion: the doors simply fade away
        reveal();
        if (gate.animate) anim(gate, [{ opacity: 1 }, { opacity: 0 }], { duration: 600 }).finished.then(gone, gone);
        else gone();
        return;
      }
      const card = $(".gate-card", gate), fl = $(".gc-float", gate);
      const now = getComputedStyle(fl).transform;          // the waiting sway settles from wherever it is
      fl.style.animation = "none";
      anim(fl, [{ transform: now }, { transform: "none" }], { duration: 600, easing: "ease-out" });
      // heavy doors: slow to get going, then they swing wide (past side-on, so their ivory linings show)
      const swing = { duration: 1700, delay: 150, easing: "cubic-bezier(.55, .05, .3, 1)" };
      anim($(".gc-l", gate), [{ transform: "rotateY(0deg)" }, { transform: "rotateY(-110deg)" }], swing);
      anim($(".gc-r", gate), [{ transform: "rotateY(0deg)" }, { transform: "rotateY(110deg)" }], swing);
      $$(".gc-shade", gate).forEach(s => anim(s, [{ opacity: 0 }, { opacity: .65 }], swing));
      anim($(".gc-glow", gate), [{ opacity: 0 }, { opacity: 1 }], { duration: 1100, delay: 250, easing: "ease-out" });
      // then the view walks through the doorway until its light fills the screen. Never so far that the swung doors'
      // edges would pass the eye (that breaks the 3D), however wide the screen.
      const r = card.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
      const P = parseFloat(getComputedStyle(card).perspective) || 800;
      const cover = 1.1 * Math.max(2 * Math.max(cx, innerWidth - cx) / r.width, 2 * Math.max(cy, innerHeight - cy) / r.height);
      const z = Math.max(0, Math.min(P * (1 - 1 / cover), P - r.width / 2 - 90));
      anim($(".gc-3d", gate), [{ transform: "translateZ(0)" }, { transform: `translateZ(${Math.round(z)}px)` }],
        { duration: 1450, delay: 750, easing: "cubic-bezier(.5, 0, .75, .25)" });
      setTimeout(reveal, 1600);
      anim(gate, [{ opacity: 1 }, { opacity: 0 }], { duration: 750, delay: 1700, easing: "ease-in" }).finished.then(gone, gone);
    }
    function reveal() {                                    // the page behind wakes: scrolling, the 3D scene, tabbing
      if (!root.classList.contains("gated")) return;
      root.classList.remove("gated");
      behind.forEach(el => { el.inert = false; });
      dispatchEvent(new Event("invite:open"));             // js/entrance.js starts the scene and the smooth wheel
      track("opened");
    }
    function gone() { reveal(); gate.remove(); }
    gate.addEventListener("click", open);
    addEventListener("keydown", e => { if (!opened && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); open(); } });
  } else {
    root.classList.remove("gated");
  }

})();
