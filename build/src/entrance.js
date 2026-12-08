// Royal entrance: a 3D scene built from painted layers (Three.js), walked through by scrolling (GSAP ScrollTrigger).
// Also runs the scroll motion for the rest of the page (reveals, elephant walk, card swing, parallax).
// Build: cd build && npm run build  ->  site/js/entrance.js
import {
  WebGLRenderer, Scene, PerspectiveCamera, PlaneGeometry, BufferGeometry, Float32BufferAttribute, Mesh, Object3D,
  MeshBasicMaterial, PointsMaterial, Points, InstancedMesh, TextureLoader, CanvasTexture, SRGBColorSpace, RepeatWrapping,
  Fog, Vector3, MathUtils, AdditiveBlending, DoubleSide, AlwaysStencilFunc, EqualStencilFunc, ReplaceStencilOp, Texture
} from "three";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";

gsap.registerPlugin(ScrollTrigger);

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
const fine = matchMedia("(pointer: fine)").matches;     // mouse or trackpad (a computer), not a finger
const root = document.documentElement;
const gated = () => root.classList.contains("gated");  // the "Tap to open" doors are still shut (main.js)

// ---------------------------------------------------------------- smooth scrolling
// Mouse wheels and trackpads glide (Lenis, driven by GSAP's clock so the scroll scenes move in step).
// Phones keep their own touch scrolling, which is already smooth and which people expect. Off for less motion.
let lenis = null;
if (!reduce && fine) {
  lenis = new Lenis({ lerp: .1, anchors: true });
  lenis.on("scroll", ScrollTrigger.update);
  gsap.ticker.add(time => lenis.raf(time * 1000));
  gsap.ticker.lagSmoothing(0);
  if (gated()) lenis.stop();                            // the page waits behind the doors
  addEventListener("invite:open", () => lenis.start());
}

// ---------------------------------------------------------------- page motion (works without WebGL too)
function pageMotion() {
  if (reduce) return;                                   // .rv stays visible (CSS only hides it when html.motion is set)
  root.classList.add("motion");
  // computers: rise, fade and un-blur; phones: rise and fade (animating a blur is heavy work for a phone's GPU).
  // The finished blur is removed, so no element keeps a filter layer around.
  const reveal = fine ? { filter: "blur(0px)", onComplete() { this.targets().forEach(el => { el.style.filter = "none"; }); } } : {};
  ScrollTrigger.batch(".rv", {
    start: "top 90%",
    onEnter: els => gsap.to(els, { opacity: 1, y: 0, duration: .9, ease: "power2.out", stagger: .08, ...reveal })
  });
  // event cards swing up out of the page, like the doors of a jharokha
  $$(".card").forEach(card => gsap.fromTo(card, { rotateX: 24, transformOrigin: "50% 100%", transformPerspective: 900 }, {
    rotateX: 0, ease: "none", scrollTrigger: { trigger: card, start: "top bottom", end: "top 55%", scrub: .6 }
  }));
  // elephant walks across the venue
  const eleph = $(".elephant-wrap"), proc = $(".procession");
  if (eleph && proc) gsap.fromTo(eleph, { x: 0 }, {
    x: () => -(innerWidth + eleph.offsetWidth * 1.15), ease: "none",
    scrollTrigger: { trigger: proc, start: "top bottom", end: "bottom top", scrub: true, invalidateOnRefresh: true }
  });
  // soft depth: things drift at different speeds
  [[".peacock-wrap", -40], [".fl-l", -50], [".fl-r", -70], [".night-bg", -60]].forEach(([s, y]) => {
    const el = $(s); if (!el) return;
    gsap.fromTo(el, { y: -y / 2 }, { y: y / 2, ease: "none", scrollTrigger: { trigger: el.parentElement, start: "top bottom", end: "bottom top", scrub: true } });
  });
}

// ---------------------------------------------------------------- textures drawn in code (our own art)
function canvas(w, h) { const c = document.createElement("canvas"); c.width = w; c.height = h; return [c, c.getContext("2d")]; }
function canvasTex(c, repeat) {
  const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace; t.anisotropy = 8;
  if (repeat) t.wrapS = t.wrapT = RepeatWrapping;
  return t;
}

function marbleTexture() {                               // white marble forecourt with pietra-dura inlay (2 tiles = 4 units)
  const S = 512, [c, g] = canvas(S, S);
  g.fillStyle = "#f2e7d5"; g.fillRect(0, 0, S, S);
  for (let i = 0; i < 46; i++) {                         // soft grey veins
    g.strokeStyle = `rgba(140,118,96,${(.04 + Math.random() * .08).toFixed(3)})`; g.lineWidth = .6 + Math.random() * 2.2;
    let x = Math.random() * S, y = Math.random() * S;
    g.beginPath(); g.moveTo(x, y);
    for (let k = 0; k < 4; k++) {
      const nx = x + (Math.random() - .5) * 220, ny = y + (Math.random() - .5) * 220;
      g.quadraticCurveTo((x + nx) / 2 + (Math.random() - .5) * 60, (y + ny) / 2 + (Math.random() - .5) * 60, nx, ny); x = nx; y = ny;
    }
    g.stroke();
  }
  g.strokeStyle = "#c39a4a"; g.lineWidth = 5;            // gold joints between the big tiles, and a thin inner border
  for (let p = 0; p <= S; p += 256) { g.beginPath(); g.moveTo(p, 0); g.lineTo(p, S); g.moveTo(0, p); g.lineTo(S, p); g.stroke(); }
  g.strokeStyle = "rgba(170,120,50,.5)"; g.lineWidth = 2;
  for (let x = 0; x < S; x += 256) for (let y = 0; y < S; y += 256) g.strokeRect(x + 16, y + 16, 224, 224);
  const flower = (cx, cy) => {                           // eight petals, navy and gold, gold heart
    for (let i = 0; i < 8; i++) {
      g.save(); g.translate(cx, cy); g.rotate(i * Math.PI / 4);
      g.fillStyle = i % 2 ? "#c9973f" : "#22346a";
      g.beginPath(); g.ellipse(0, -26, 8, 20, 0, 0, Math.PI * 2); g.fill(); g.restore();
    }
    g.fillStyle = "#d9ad52"; g.beginPath(); g.arc(cx, cy, 10, 0, Math.PI * 2); g.fill();
    g.strokeStyle = "rgba(195,154,74,.8)"; g.lineWidth = 2; g.beginPath(); g.arc(cx, cy, 54, 0, Math.PI * 2); g.stroke();
  };
  const diamond = (cx, cy) => {
    g.fillStyle = "#22346a"; g.strokeStyle = "#d9ad52"; g.lineWidth = 2;
    g.beginPath(); g.moveTo(cx, cy - 16); g.lineTo(cx + 16, cy); g.lineTo(cx, cy + 16); g.lineTo(cx - 16, cy); g.closePath(); g.fill(); g.stroke();
  };
  [[128, 128], [384, 128], [128, 384], [384, 384]].forEach(p => flower(...p));
  for (let x = 0; x <= S; x += 256) for (let y = 0; y <= S; y += 256) diamond(x, y);
  return canvasTex(c, true);
}

function carpetTexture() {                               // royal navy runner: gold field dots, lotus medallions, gold borders
  const [c, g] = canvas(256, 512);
  g.fillStyle = "#14244c"; g.fillRect(0, 0, 256, 512);
  g.fillStyle = "rgba(233,190,92,.55)";
  for (let y = 16; y < 512; y += 32) for (let x = 40 + ((y / 32) % 2) * 16; x < 220; x += 32) {
    g.beginPath(); g.arc(x, y, 3, 0, Math.PI * 2); g.fill();
  }
  const medal = y => {                                   // lotus medallion
    g.fillStyle = "#0b1633"; g.beginPath(); g.moveTo(128, y - 70); g.lineTo(196, y); g.lineTo(128, y + 70); g.lineTo(60, y); g.closePath(); g.fill();
    g.strokeStyle = "#e7bd5c"; g.lineWidth = 4; g.stroke();
    for (let i = 0; i < 8; i++) {
      g.save(); g.translate(128, y); g.rotate(i * Math.PI / 4);
      g.fillStyle = i % 2 ? "#f3e3bd" : "#e9c062"; g.beginPath(); g.ellipse(0, -20, 7, 17, 0, 0, Math.PI * 2); g.fill(); g.restore();
    }
    g.fillStyle = "#fbe7b0"; g.beginPath(); g.arc(128, y, 7, 0, Math.PI * 2); g.fill();
  };
  medal(128); medal(384);
  g.fillStyle = "#e1b04f"; g.fillRect(0, 0, 24, 512); g.fillRect(232, 0, 24, 512);
  g.fillStyle = "#0b1633"; g.fillRect(24, 0, 7, 512); g.fillRect(225, 0, 7, 512);
  g.fillStyle = "#fff1cf";
  for (let y = 8; y < 512; y += 16) { g.fillRect(10, y, 4, 4); g.fillRect(242, y, 4, 4); }
  return canvasTex(c, true);
}

function groundTexture() {                               // desert sand beyond the palace
  const [c, g] = canvas(256, 256);
  g.fillStyle = "#c98f55"; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 2600; i++) {
    g.fillStyle = `rgba(${Math.random() < .5 ? "110,62,26" : "255,222,160"},${(Math.random() * .12).toFixed(3)})`;
    g.fillRect(Math.random() * 256, Math.random() * 256, 1 + Math.random() * 3, 1 + Math.random() * 3);
  }
  return canvasTex(c, true);
}

function wallTexture() {                                 // Rajput fort wall: pointed kanguras, coping, arched niches with diyas
  const [c, g] = canvas(512, 256);
  g.fillStyle = "#d59a55";
  for (let x = 0; x < 512; x += 64) {
    g.beginPath(); g.moveTo(x + 10, 48); g.lineTo(x + 10, 26); g.quadraticCurveTo(x + 32, 0, x + 54, 26); g.lineTo(x + 54, 48); g.closePath(); g.fill();
  }
  const body = g.createLinearGradient(0, 44, 0, 256);
  body.addColorStop(0, "#e5b26c"); body.addColorStop(.6, "#cf9352"); body.addColorStop(1, "#b0723f");
  g.fillStyle = body; g.fillRect(0, 44, 512, 212);
  g.strokeStyle = "rgba(110,60,25,.16)"; g.lineWidth = 1.5;
  for (let y = 84; y < 232; y += 30) { g.beginPath(); g.moveTo(0, y); g.lineTo(512, y); g.stroke(); }
  g.fillStyle = "#f2d196"; g.fillRect(0, 44, 512, 9);
  g.fillStyle = "#8f5127"; g.fillRect(0, 53, 512, 3);
  for (let x = 64; x < 512; x += 128) {
    const n = new Path2D();
    n.moveTo(x - 20, 196); n.lineTo(x - 20, 128); n.quadraticCurveTo(x - 19, 100, x, 88); n.quadraticCurveTo(x + 19, 100, x + 20, 128); n.lineTo(x + 20, 196); n.closePath();
    g.fillStyle = "#5a2a10"; g.fill(n);
    g.save(); g.clip(n);
    const l = g.createRadialGradient(x, 186, 1, x, 176, 46);
    l.addColorStop(0, "rgba(255,244,200,1)"); l.addColorStop(.25, "rgba(255,190,90,.85)"); l.addColorStop(1, "rgba(255,140,50,0)");
    g.fillStyle = l; g.fillRect(x - 24, 84, 48, 116); g.restore();
    g.strokeStyle = "#f0cd8c"; g.lineWidth = 3; g.stroke(n);
  }
  g.fillStyle = "#9e6236"; g.fillRect(0, 230, 512, 26);
  g.fillStyle = "#e9c486"; g.fillRect(0, 228, 512, 3);
  return canvasTex(c, true);
}

function diyaTexture() {                                 // clay diya with its flame
  const [c, g] = canvas(64, 96);
  const f = g.createRadialGradient(32, 46, 1, 32, 40, 22);
  f.addColorStop(0, "rgba(255,255,235,1)"); f.addColorStop(.35, "rgba(255,214,110,1)"); f.addColorStop(.75, "rgba(255,140,40,.95)"); f.addColorStop(1, "rgba(255,120,30,0)");
  g.fillStyle = f; g.beginPath(); g.moveTo(32, 12); g.bezierCurveTo(45, 34, 43, 54, 32, 60); g.bezierCurveTo(21, 54, 19, 34, 32, 12); g.fill();
  const b = g.createLinearGradient(0, 60, 0, 92);
  b.addColorStop(0, "#e88f3e"); b.addColorStop(1, "#7d3210");
  g.fillStyle = b; g.beginPath(); g.moveTo(6, 62); g.quadraticCurveTo(32, 100, 58, 62); g.closePath(); g.fill();
  g.fillStyle = "#f7c26a"; g.beginPath(); g.ellipse(32, 62, 26, 4.5, 0, 0, Math.PI * 2); g.fill();
  g.fillStyle = "#fbe2a6";
  for (let x = 16; x <= 48; x += 8) { g.beginPath(); g.arc(x, 72 + Math.abs(x - 32) * -.15, 1.6, 0, Math.PI * 2); g.fill(); }
  return canvasTex(c);
}

function lampStandTexture() {                            // tall brass deepstambh with five flames
  const [c, g] = canvas(128, 448);
  const brass = (x0, x1) => {
    const b = g.createLinearGradient(x0, 0, x1, 0);
    b.addColorStop(0, "#6e4211"); b.addColorStop(.35, "#f4d27c"); b.addColorStop(.55, "#e0aa45"); b.addColorStop(1, "#7a4b16");
    return b;
  };
  g.fillStyle = brass(18, 110); g.beginPath(); g.ellipse(64, 424, 46, 16, 0, Math.PI, 0); g.lineTo(110, 440); g.lineTo(18, 440); g.closePath(); g.fill();
  g.fillStyle = brass(34, 94); g.beginPath(); g.ellipse(64, 404, 30, 22, 0, Math.PI, 0); g.closePath(); g.fill();
  g.fillStyle = brass(56, 72); g.fillRect(57, 122, 14, 268);
  [370, 316, 252, 186, 140].forEach((y, i) => {
    g.fillStyle = brass(64 - 16 + i, 64 + 16 - i); g.beginPath(); g.ellipse(64, y, 15 - i, 9, 0, 0, Math.PI * 2); g.fill();
  });
  g.fillStyle = brass(10, 118); g.beginPath(); g.ellipse(64, 116, 54, 12, 0, 0, Math.PI * 2); g.fill();
  g.fillStyle = "#f6d98c"; g.beginPath(); g.ellipse(64, 112, 52, 6, 0, 0, Math.PI * 2); g.fill();
  [18, 41, 64, 87, 110].forEach(x => {
    const f = g.createRadialGradient(x, 96, 1, x, 90, 16);
    f.addColorStop(0, "rgba(255,255,230,1)"); f.addColorStop(.4, "rgba(255,206,100,1)"); f.addColorStop(1, "rgba(255,130,40,0)");
    g.fillStyle = f; g.beginPath(); g.moveTo(x, 66); g.bezierCurveTo(x + 9, 82, x + 8, 100, x, 106); g.bezierCurveTo(x - 8, 100, x - 9, 82, x, 66); g.fill();
  });
  g.fillStyle = brass(50, 78); g.beginPath(); g.moveTo(64, 8); g.quadraticCurveTo(80, 34, 72, 52); g.lineTo(56, 52); g.quadraticCurveTo(48, 34, 64, 8); g.fill();
  g.fillRect(60, 52, 8, 52);
  return canvasTex(c);
}

function glowTexture() {
  const [c, g] = canvas(128, 128);
  const r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  r.addColorStop(0, "rgba(255,226,160,1)"); r.addColorStop(.4, "rgba(255,180,90,.45)"); r.addColorStop(1, "rgba(255,150,60,0)");
  g.fillStyle = r; g.fillRect(0, 0, 128, 128);
  return new CanvasTexture(c);
}

function spillTexture() {                                // warm light falling out of the doorway onto the floor
  const [c, g] = canvas(64, 256);
  const v = g.createLinearGradient(0, 0, 0, 256);
  v.addColorStop(0, "rgba(255,214,140,.95)"); v.addColorStop(.45, "rgba(255,186,96,.38)"); v.addColorStop(1, "rgba(255,160,70,0)");
  g.fillStyle = v; g.fillRect(0, 0, 64, 256);
  g.globalCompositeOperation = "destination-in";
  const h = g.createLinearGradient(0, 0, 64, 0);
  h.addColorStop(0, "rgba(0,0,0,0)"); h.addColorStop(.28, "#000"); h.addColorStop(.72, "#000"); h.addColorStop(1, "rgba(0,0,0,0)");
  g.fillStyle = h; g.fillRect(0, 0, 64, 256);
  return new CanvasTexture(c);
}

// ---------------------------------------------------------------- the scene
function entrance() {
  const sec = $("#entrance"), cvs = $("#ent3d");
  if (!sec || !cvs) return;
  // Resolution: the screen's full pixel density (up to 3x), so the scene is as sharp as the screen. A phone or computer
  // that can't keep up steps down on its own (govern, below). Sharp screens skip anti-aliasing: the edges here are
  // painted cut-outs, which it doesn't smooth anyway.
  let dpr = Math.min(devicePixelRatio || 1, 3);
  let renderer;
  try { renderer = new WebGLRenderer({ canvas: cvs, antialias: dpr < 1.5, alpha: false, stencil: true, powerPreference: "high-performance" }); }
  catch (e) { root.classList.add("no-3d"); return; }
  renderer.setPixelRatio(dpr);
  renderer.setClearColor("#001c55");                     // the sky's top colour, for tall phone views that look past it

  const scene = new Scene();
  scene.fog = new Fog("#c9541c", 36, 160);               // the horizon colour of the sky
  const camera = new PerspectiveCamera(50, 1, .1, 400);
  const loader = new TextureLoader();
  // Which file for each picture: main.js chooses (lighter copies on phones and tablets, already downloading)
  const pic = window.invitePic || (name => "img/" + name + ".webp");
  // The canvas fades in once the pictures of the first view are in (or after 10 s with whatever has come by then);
  // until then the dusk sky drawn in CSS and the names stand in for it. Pictures not in the first view (the courtyard,
  // hidden behind the shut doors) are fetched only after that, so they never slow it down on a slow network.
  let waiting = 0, shown = false;
  const later = [];
  const show = () => { if (shown) return; shown = true; render(); cvs.classList.add("on"); later.forEach(f => f()); };
  setTimeout(show, 10000);
  const texLater = src => {
    const t = new Texture(); t.colorSpace = SRGBColorSpace; t.anisotropy = 8;
    later.push(() => loader.load(src, got => { t.image = got.image; t.needsUpdate = true; requestRender(); }));
    return t;
  };
  const blank = document.createElement("canvas"); blank.width = blank.height = 1;   // one see-through pixel
  const tex = (src, first) => {
    if (first) waiting++;
    const arrived = () => { if (first && --waiting === 0) show(); };
    // a picture that can't be had (missing file, network gone) turns see-through: its cut-out simply isn't drawn
    const t = loader.load(src, () => { arrived(); requestRender(); }, undefined,
      () => { t.image = blank; t.needsUpdate = true; arrived(); requestRender(); });
    t.colorSpace = SRGBColorSpace; t.anisotropy = 8; return t;
  };
  const DUSK = "#ffe8cf";                                // warm evening grade on the daylight art
  const card = (map, w, h, o = {}) => new Mesh(new PlaneGeometry(w, h), new MeshBasicMaterial({
    map, color: o.color ?? DUSK, transparent: true, alphaTest: o.alphaTest ?? .35, fog: o.fog ?? true, side: DoubleSide }));
  const put = (m, x, y, z, order = 0, parent = scene) => { m.position.set(x, y, z); m.renderOrder = order; parent.add(m); return m; };
  const FLOOR = "#dfbb92";                               // floors a shade deeper, in lamp light, so the diyas glow gold
  const floor = (map, w, d, x, z, order) => {
    const m = new Mesh(new PlaneGeometry(w, d), new MeshBasicMaterial({ map, color: FLOOR }));
    m.rotation.x = -Math.PI / 2; return put(m, x, 0, z, order);
  };
  let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const glowMap = glowTexture();

  // sky (Aditya's dusk sky) and the far palace skyline
  const sky = new Mesh(new PlaneGeometry(560, 315), new MeshBasicMaterial({ map: tex(pic("sky"), true), fog: false, depthWrite: false }));
  put(sky, 0, 137, -170, -10);
  const SKW = 100, SKH = SKW * 362 / 1600;               // far enough that it stays about half the gate's height
  const skyline = card(tex(pic("skyline"), true), SKW, SKH, { alphaTest: .02, fog: false, color: "#fff" });
  skyline.material.depthWrite = false; put(skyline, 0, SKH / 2 - 1.5, -120, -9);

  // the gate (Aditya's art). Measured from its cut-out: doorway x ±2.0, 4.61 high; solid above 6.7 for |x| < 4.8
  const GW = 12, GH = GW * 1080 / 1448, OX = 2.0, OT = 4.61, DOOR_Y = OT * .5;
  put(card(tex(pic("gate"), true), GW, GH), 0, GH / 2, 0, 0);

  // the courtyard, seen only through the doorway: a stencil mask the size of the opening, then the painting behind it
  const mask = new Mesh(new PlaneGeometry(OX * 2 + .1, OT + .1), new MeshBasicMaterial({
    colorWrite: false, depthWrite: false, depthTest: false,
    stencilWrite: true, stencilRef: 1, stencilFunc: AlwaysStencilFunc, stencilZPass: ReplaceStencilOp }));
  put(mask, 0, OT / 2, -.02, -8);
  const throughDoor = { stencilWrite: true, stencilRef: 1, stencilFunc: EqualStencilFunc };
  const COURT_Z = -7.2, COURT_A = 1044 / 941;
  const court = new Mesh(new PlaneGeometry(1, COURT_A), new MeshBasicMaterial({ map: texLater(pic("courtyard")), fog: false, ...throughDoor }));
  put(court, 0, 0, COURT_Z, -7);                         // sized in fit()

  // floors: desert sand, a marble forecourt with inlay, the same marble inside, a royal runner up to the fountain
  const sand = groundTexture(); sand.repeat.set(52, 52);
  const ground = floor(sand, 260, 260, 0, -70, -6); ground.position.y = -.03;
  const marble = marbleTexture(); marble.repeat.set(13, 10.05);
  floor(marble, 52, 40.2, 0, 19.9, -5);
  const marbleIn = marble.clone(); marbleIn.repeat.set(4, 1.75); marbleIn.needsUpdate = true;
  floor(marbleIn, 16, 7, 0, -3.7, -5);
  const runner = carpetTexture(); runner.repeat.set(1, 45.2 / 5.8);
  floor(runner, 2.9, 45.2, 0, 15.4, -4).position.y = .012;

  // fort walls running off from both sides of the gate
  const wallTex = wallTexture(); wallTex.repeat.set(30 / 8, 1);
  [-1, 1].forEach(s => put(card(wallTex, 30, 4, { alphaTest: .5 }), s * 21, 2, -.35, -1));

  // carved doors (Aditya's art is the right leaf; the left leaf is its mirror). Hinged just behind the jambs, they swing
  // inwards; a touch wider than the doorway so no courtyard peeps past them, and taller, so their tops hide behind the arch.
  const doorTex = tex(pic("door"), true), DW = OX + .02, DH = DW * 1680 / 640;
  const doors = [-1, 1].map(s => {
    const pivot = put(new Object3D(), s * DW, 0, -.06);
    const leaf = put(card(doorTex, DW, DH, { alphaTest: .5 }), -s * DW / 2, DH / 2, 0, 0, pivot);
    leaf.scale.x = s;
    return pivot;
  });

  // marigold toran across the arch (Aditya's art), swaying a little
  const TW = 4.7, TH = TW * 488 / 1600;
  const toranPivot = put(new Object3D(), 0, 4.5, .14);
  put(card(tex(pic("toran"), true), TW, TH, { alphaTest: .3 }), 0, -TH / 2, 0, 2, toranPivot);

  // warm light: a glow inside the doorway and a pool of light spilling onto the forecourt
  const glow = new Mesh(new PlaneGeometry(8, 8), new MeshBasicMaterial({
    map: glowMap, transparent: true, depthWrite: false, blending: AdditiveBlending, fog: false, opacity: 0, ...throughDoor }));
  put(glow, 0, 2.4, -1.4, 3);
  const spillGeo = new BufferGeometry();
  spillGeo.setAttribute("position", new Float32BufferAttribute([-1.9, 0, 0, 1.9, 0, 0, -4.4, 0, 11, 4.4, 0, 11], 3));
  spillGeo.setAttribute("uv", new Float32BufferAttribute([0, 1, 1, 1, 0, 0, 1, 0], 2));
  spillGeo.setIndex([0, 2, 1, 1, 2, 3]);
  const spill = new Mesh(spillGeo, new MeshBasicMaterial({
    map: spillTexture(), transparent: true, depthWrite: false, blending: AdditiveBlending, opacity: 0, fog: false, side: DoubleSide }));
  put(spill, 0, .02, 0, 3);

  // brass lamp stands at the doorway, and rows of diyas along the runner
  const standTex = lampStandTexture(), flick = [];
  [-1, 1].forEach(s => {
    put(card(standTex, .8, 2.8, { alphaTest: .3, color: "#fff" }), s * 2.9, 1.4, .9, 1);
    flick.push(put(new Mesh(new PlaneGeometry(1.5, 1.5), new MeshBasicMaterial({
      map: glowMap, transparent: true, depthWrite: false, blending: AdditiveBlending, fog: false, opacity: .7 })), s * 2.9, 2.3, .95, 4));
  });
  const DZ = []; for (let z = 1.6; z < 30; z += 2.3) [-1, 1].forEach(s => DZ.push({ x: s * 1.9, z, ph: rnd() * 6.28 }));
  const diyas = new InstancedMesh(new PlaneGeometry(.34, .51), new MeshBasicMaterial({ map: diyaTexture(), transparent: true, alphaTest: .2, depthWrite: false }), DZ.length);
  const diyaGlow = new InstancedMesh(new PlaneGeometry(1, 1), new MeshBasicMaterial({
    map: glowMap, transparent: true, depthWrite: false, blending: AdditiveBlending, fog: false, opacity: .6 }), DZ.length);
  diyas.renderOrder = 4; diyaGlow.renderOrder = 5; scene.add(diyas, diyaGlow);
  const dummy = new Object3D();
  DZ.forEach((d, i) => { dummy.position.set(d.x, .255, d.z); dummy.scale.setScalar(1); dummy.updateMatrix(); diyas.setMatrixAt(i, dummy.matrix); });

  // two royal elephants flanking the gate (Aditya's art faces left; the left one is mirrored so both face the runner)
  const EH = 4.3, EW = EH * 877 / 900, eTex = tex(pic("elephant"), true);
  [-1, 1].forEach(s => { put(card(eTex, EW, EH), s * 6.9, EH / 2 - .02, 2.9, 1).scale.x = s; });

  // stage curtains + pillars in the very front (reference pin, licence pending) – they part as you scroll
  const curtains = [["img/ref_curtain_l.webp", -1], ["img/ref_curtain_r.webp", 1]].map(([src, s]) =>
    put(card(tex(src, true), 3.1, 3.1 * 818 / 231, { fog: false }), s * 4, 5.4, 15, 6));

  // sky lanterns (Aditya's lotus lantern), instanced and spread through real depth; they never cross the walk to the door
  const N = 150, lantern = new InstancedMesh(new PlaneGeometry(1, 368 / 256),
    new MeshBasicMaterial({ map: tex(pic("lantern")), transparent: true, depthWrite: false }), N);
  lantern.renderOrder = 10; lantern.frustumCulled = false; scene.add(lantern);
  const L = [];
  for (let i = 0; i < N; i++) {
    let x, z;
    do { x = (rnd() * 2 - 1) * 34; z = -90 + rnd() * 116; } while (z > -12 && Math.abs(x) < 5);
    L.push({ x, z, y: 4 + rnd() * 36, s: .55 + rnd() * .75, v: .22 + rnd() * .42, ph: rnd() * 6.28, age: 9 });
  }

  // gold dust floating in the lamp light
  const GD = 140, gPos = new Float32Array(GD * 3), gV = [];
  for (let i = 0; i < GD; i++) { gPos.set([(rnd() * 2 - 1) * 7, .2 + rnd() * 7, -.5 + rnd() * 14.5], i * 3); gV.push({ v: .06 + rnd() * .14, ph: rnd() * 6.28 }); }
  const gGeo = new BufferGeometry(); gGeo.setAttribute("position", new Float32BufferAttribute(gPos, 3));
  const dust = new Points(gGeo, new PointsMaterial({ map: glowMap, color: "#ffd27a", size: .09, transparent: true, depthWrite: false, blending: AdditiveBlending, fog: false }));
  dust.renderOrder = 11; dust.frustumCulled = false; scene.add(dust);

  // marigold petals (the top row of Aditya's petal atlas; the rose row is left out to keep the scene gold), drifting down
  const P = [];                                          // { geo, v[] } per petal shape
  loader.load("img/petals.webp", atlas => {
    atlas.colorSpace = SRGBColorSpace;
    for (let k = 0; k < 8; k++) {
      const t = atlas.clone(); t.repeat.set(.25, .5); t.offset.set((k % 4) * .25, .5); t.needsUpdate = true;
      const n = 20, pos = new Float32Array(n * 3), v = [];
      for (let i = 0; i < n; i++) { pos.set([(rnd() * 2 - 1) * 9, rnd() * 12, .6 + rnd() * 22], i * 3); v.push({ v: .35 + rnd() * .5, ph: rnd() * 6.28 }); }
      const geo = new BufferGeometry(); geo.setAttribute("position", new Float32BufferAttribute(pos, 3));
      const pts = new Points(geo, new PointsMaterial({ map: t, size: .26, transparent: true, alphaTest: .3, depthWrite: false }));
      pts.renderOrder = 12; pts.frustumCulled = false; scene.add(pts);
      P.push({ geo, v });
    }
    requestRender();
  });

  // ---------------------------------------------------------------- camera path (scrubbed by scroll)
  // first frame: look up into the sky so the names sit above the gate
  const st = { cx: 0, cy: 7.8, cz: 31, tx: 0, ty: innerWidth >= innerHeight ? 15.5 : 14, tz: -30, curtain: 0, open: 0 };
  const look = new Vector3();
  // Sized from the stage itself (CSS: 100lvh), not the window: on phones the window height changes every time the
  // address bar slides in or out, and resizing the canvas then would stall the scroll and stretch the picture.
  let fitW = 0, fitH = 0;
  function fit(force) {
    const w = cvs.clientWidth || innerWidth, h = cvs.clientHeight || innerHeight, a = w / h;
    if (!force && w === fitW && h === fitH) return;
    fitW = w; fitH = h;
    renderer.setSize(w, h, false);
    camera.aspect = a;
    // keep about 44° across on a phone held upright, 48° tall on wide screens
    camera.fov = a >= 1 ? 48 : MathUtils.clamp(2 * MathUtils.radToDeg(Math.atan(Math.tan(MathUtils.degToRad(22)) / a)), 48, 82);
    camera.updateProjectionMatrix();
    const tanX = Math.tan(MathUtils.degToRad(camera.fov / 2)) * a;
    curtains.forEach((m, i) => { m.userData.home = (i ? 1 : -1) * Math.max(3.2, tanX * 16 - 1.2); });   // seen from the first frame
    // the courtyard must fill everything the doorway can show (widest when the doorway just fills the screen)
    const bw = 2.2 * (OX + -COURT_Z * tanX);
    court.scale.set(bw, bw, 1); court.position.y = bw * COURT_A / 2 - .02;
    render();
  }
  const watchSize = () => {
    if ("ResizeObserver" in window) new ResizeObserver(() => fit()).observe(cvs);
    else addEventListener("resize", () => fit());
  };
  function apply() {
    camera.position.set(st.cx, st.cy, st.cz);
    look.set(st.tx, st.ty, st.tz); camera.lookAt(look);
    curtains.forEach((m, i) => { m.position.x = m.userData.home + (i ? 1 : -1) * st.curtain * 7; });
    doors.forEach((d, i) => { d.rotation.y = (i ? -1 : 1) * st.open * 1.7; });
    const inside = st.cz < .3;                           // past the gate the doorway mask is behind us: show the courtyard whole
    court.material.stencilWrite = !inside; glow.material.stencilWrite = !inside;
  }

  let clock = 0, last = performance.now(), running = false, inView = false, covered = false;
  function tick(now) {
    const dt = Math.min(.05, (now - last) / 1000); last = now; clock += dt;
    for (let i = 0; i < N; i++) {
      const l = L[i];
      l.y += l.v * dt; l.age += dt;
      if (l.y > 40) { l.y = 4 + rnd() * 2; l.age = 0; }  // re-lit low in the sky, fading in
      const grow = Math.min(1, l.age / 2.5);
      dummy.position.set(l.x + Math.sin(clock * .5 + l.ph) * .35, l.y, l.z);
      dummy.rotation.set(0, 0, Math.sin(clock * .7 + l.ph) * .08);
      dummy.scale.setScalar(l.s * grow * grow * (3 - 2 * grow)); dummy.updateMatrix(); lantern.setMatrixAt(i, dummy.matrix);
    }
    lantern.instanceMatrix.needsUpdate = true;
    dummy.rotation.set(0, 0, 0);
    DZ.forEach((d, i) => {                               // diya flames flicker
      const f = .85 + Math.sin(clock * 9 + d.ph) * .08 + Math.sin(clock * 23 + d.ph * 2) * .05;
      dummy.position.set(d.x, .4, d.z + .01); dummy.scale.setScalar(f); dummy.updateMatrix(); diyaGlow.setMatrixAt(i, dummy.matrix);
    });
    diyaGlow.instanceMatrix.needsUpdate = true;
    flick.forEach((m, i) => m.scale.setScalar(1 + Math.sin(clock * 7 + i * 2) * .06 + Math.sin(clock * 19 + i) * .04));
    const gp = gGeo.attributes.position.array;
    for (let i = 0; i < GD; i++) {
      gp[i * 3 + 1] += gV[i].v * dt; gp[i * 3] += Math.sin(clock * .9 + gV[i].ph) * .003;
      if (gp[i * 3 + 1] > 7.5) gp[i * 3 + 1] = .2;
    }
    gGeo.attributes.position.needsUpdate = true;
    P.forEach(({ geo, v }) => {
      const p = geo.attributes.position.array;
      for (let i = 0; i < v.length; i++) {
        p[i * 3 + 1] -= v[i].v * dt; p[i * 3] += Math.sin(clock * 1.3 + v[i].ph) * .006;
        if (p[i * 3 + 1] < 0) p[i * 3 + 1] = 12;
      }
      geo.attributes.position.needsUpdate = true;
    });
    toranPivot.rotation.x = Math.sin(clock * .8) * .02;
    render();
    govern(dt);
    if (running) requestAnimationFrame(tick);
  }
  function render() { apply(); renderer.render(scene, camera); }
  // One drawing per frame: while the scene animates, tick() draws it anyway (scroll changes are picked up there);
  // otherwise one drawing is queued for the next frame, however many changes arrive before it.
  let queued = 0;
  function requestRender() {
    if (running || queued) return;
    queued = requestAnimationFrame(() => { queued = 0; render(); });
  }
  // If a phone can't keep up (slower than ~45 frames a second over 1.5 s), draw at a lower resolution, a step at a
  // time, down to 1x. It never goes back up, so the picture doesn't keep switching.
  let gN = -30, gT = 0;                                  // the first 30 frames are skipped: pictures are still uploading
  function govern(dt) {
    if (dpr <= 1 || ++gN <= 0) return;
    gT += dt;
    if (gN < 90) return;
    if (gT / gN > 1 / 45) { dpr = Math.max(1, dpr - (dpr > 2 ? .5 : .25)); renderer.setPixelRatio(dpr); fit(true); }   // big steps from 3x
    gN = -10; gT = 0;
  }
  // animate only while the scene can be seen: on screen, not yet under the velvet, the doors open, the tab in front
  function setRunning() {
    const on = inView && !covered && !document.hidden && !reduce && !gated();
    if (on === running) return;
    running = on; if (on) { last = performance.now(); gN = -30; gT = 0; requestAnimationFrame(tick); }
  }
  tick(performance.now());                               // lay out lanterns, diyas and dust once

  addEventListener("invite:open", setRunning);
  const hero = $(".ent-hero"), step = $(".ent-step"), cue = $(".ent-cue"), fade = $(".ent-fade"), stage = $(".ent-stick");
  if (reduce) {                                          // one calm still frame (curtains open), no scroll journey
    root.classList.add("still");
    st.curtain = 1;
    fit(true); watchSize(); return;
  }
  // The walk ends one screen before the entrance does; over that last screen the velvet rises over the courtyard.
  // scrub: how long the scene takes to catch up with the scroll. The wheel already glides with Lenis, so less there.
  // As the doors begin to open the creak sounds (main.js plays it, once, if the guest has the sound on).
  let knocked = false;
  const tl = gsap.timeline({ defaults: { ease: "power1.inOut" },
    onUpdate() {
      requestRender();
      if (!knocked && this.time() > 3.62) { knocked = true; dispatchEvent(new Event("invite:doors")); }
    },
    scrollTrigger: { trigger: sec, start: "top top", end: () => "+=" + Math.max(1, sec.offsetHeight - 2 * stage.offsetHeight),
      scrub: lenis ? .5 : .8, invalidateOnRefresh: true } });
  tl.to(cue, { opacity: 0, duration: .25 }, 0)              // the scroll hint goes at the first scroll, back at the top
    .to(hero, { opacity: 0, y: -60, duration: 1.4 }, .3)
    .to(st, { curtain: 1, duration: 2, ease: "power2.inOut" }, .4)
    .to(st, { cy: 4.2, cz: 21, ty: 4.2, tz: 0, duration: 2.6 }, 0)
    .fromTo(step, { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: .8 }, 2.4)
    .to(step, { opacity: 0, y: -30, duration: .8 }, 4.4)
    .to(st, { cy: 2.9, cz: 9.5, ty: DOOR_Y + .6, duration: 2.4 }, 2.6)
    .to(st, { open: 1, duration: 2, ease: "power2.inOut" }, 3.6)           // the doors swing open
    .to(glow.material, { opacity: .42, duration: 1.8 }, 3.8)
    .to(spill.material, { opacity: .45, duration: 1.8 }, 3.8)
    .to(glow.material, { opacity: 0, duration: .8 }, 6.2)                 // up close the glow would wash out the courtyard
    .to(st, { cy: DOOR_Y + .2, cz: 1, ty: DOOR_Y + .3, tz: -7, duration: 2.4 }, 5)
    .to(st, { cy: DOOR_Y + .3, cz: -3, ty: DOOR_Y + .7, duration: 2.2, ease: "power2.in" }, 7.4);
  // the velvet coming up over the courtyard: the scene dims under it, and rests once it is fully covered
  const velvet = $("main.velvet");
  if (velvet) {
    gsap.fromTo(fade, { opacity: 0 }, { opacity: .5, ease: "none",
      scrollTrigger: { trigger: velvet, start: "top bottom", end: "top top", scrub: true } });
    ScrollTrigger.create({ trigger: velvet, start: "top top", end: "bottom top", onToggle: s => { covered = s.isActive; setRunning(); } });
  }

  new IntersectionObserver(([e]) => { inView = e.isIntersecting; setRunning(); }).observe(sec);
  document.addEventListener("visibilitychange", setRunning);
  fit(true); watchSize();
}

entrance();
pageMotion();
