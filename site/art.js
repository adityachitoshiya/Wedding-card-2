// Small pieces of art drawn in code (sky lanterns, event icons, card canopy).
// The painted elements (gate, palace, elephants, lamps, paintings, flowers) are pictures in img/, see img/CREDITS.txt.
(function () {
  const C = { gold: "#d4a64a", navy: "#18234a" };

  // ---------- sky lantern (symbol, used many times) ----------
  const lanternDefs = `
  <svg width="0" height="0" style="position:absolute" aria-hidden="true" focusable="false">
    <defs>
      <radialGradient id="lanFill" cx="50%" cy="80%" r="78%">
        <stop offset="0" stop-color="#fff8dc"/>
        <stop offset=".32" stop-color="#ffd772"/>
        <stop offset=".72" stop-color="#f6a035"/>
        <stop offset="1" stop-color="#d3611d"/>
      </radialGradient>
      <symbol id="lantern" viewBox="0 0 60 84">
        <path d="M9 12 Q30 3 51 12 L47 72 Q30 79 13 72 Z" fill="url(#lanFill)"/>
        <path d="M9 12 Q30 3 51 12 Q30 18 9 12Z" fill="#c4561c" opacity=".55"/>
        <g stroke="#c2561b" stroke-width=".8" opacity=".3" fill="none">
          <path d="M20 9 L19 75"/><path d="M40 9 L41 75"/>
        </g>
        <g fill="#c4541a" opacity=".26">
          <path d="M30 33 C34.5 39 34.5 45 30 50 C25.5 45 25.5 39 30 33Z"/>
          <path d="M30 50 C24 48 20 44 18.5 38.5 C24 40 28 44 30 50Z"/>
          <path d="M30 50 C36 48 40 44 41.5 38.5 C36 40 32 44 30 50Z"/>
        </g>
        <path d="M13 72 Q30 79 47 72" stroke="#8a3a10" stroke-width="1.6" fill="none" opacity=".55"/>
        <ellipse cx="30" cy="70" rx="3.6" ry="5.5" fill="#fffbe6"/>
      </symbol>
    </defs>
  </svg>`;

  // ---------- event icons (gold line art) ----------
  const ICONS = {
    rings: `<circle cx="25" cy="39" r="13"/><circle cx="39" cy="39" r="13"/>
      <path d="M19 20 L22 15 H28 L31 20 L25 26 Z"/><path d="M48 12 v6 M45 15 h6 M12 14 v4 M10 16 h4"/>`,
    cocktail: `<g transform="rotate(-14 21 34)"><path d="M10 16 H32 L21 31 Z"/><path d="M21 31 V48 M15 48 H27"/><circle cx="17" cy="20" r="2"/></g>
      <g transform="rotate(14 43 34)"><path d="M32 16 H54 L43 31 Z"/><path d="M43 31 V48 M37 48 H49"/></g>
      <path d="M32 4 v8 M28 8 h8"/>`,
    haldi: `<path d="M6 12 Q32 22 58 12"/><path d="M14 15 l3 7 l3 -6 M29 18 l3 7 l3 -7 M44 16 l3 7 l3 -6"/>
      <path d="M10 36 Q32 58 54 36 Z"/><path d="M25 52 H39 L36 58 H28 Z"/>
      <circle cx="22" cy="34" r="4"/><circle cx="33" cy="32" r="4"/><circle cx="43" cy="35" r="4"/>
      <circle cx="22" cy="34" r="1.2"/><circle cx="33" cy="32" r="1.2"/><circle cx="43" cy="35" r="1.2"/>`,
    varmala: `<path d="M16 8 C14 40 50 40 48 8" stroke-dasharray="0 5.2" stroke-width="5" stroke-linecap="round"/>
      <path d="M19 8 C18 34 46 34 45 8" stroke-dasharray="0 5.2" stroke-width="3" stroke-linecap="round" opacity=".6"/>
      <circle cx="32" cy="40" r="5"/><path d="M29 45 L27 56 M32 45 V58 M35 45 L37 56"/>`,
    pheras: `<path d="M8 56 V22 M56 56 V22 M5 22 Q32 4 59 22"/><path d="M14 22 Q32 12 50 22" stroke-dasharray="2 3"/>
      <path d="M16 46 H48 L44 51 H20 Z"/><path d="M20 51 H44 L40 56 H24 Z"/>
      <path d="M32 44 C25 37 28 30 32 23 C36 30 39 37 32 44 Z"/><path d="M24 45 C21 41 22 38 24 35 C26 38 27 41 24 45Z M40 45 C38 41 38 38 40 35 C43 38 43 41 40 45Z"/>`
  };
  function icon(name) {
    return `<svg class="ev-icon" viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">${ICONS[name] || ""}</svg>`;
  }

  // ---------- petal canopy (draped fabric + marigold strings) ----------
  // The strings sway with SVG's own <animateTransform>. A CSS transform animation on them made
  // Chrome paint the whole canopy late (blank for a moment) inside the rounded, clipped card.
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  function canopy() {
    const W = 360;
    const swag = (x0, x1, depth, fill, y = 6) =>
      `<path d="M${x0} ${y} Q${(x0 + x1) / 2} ${y + depth * 2} ${x1} ${y} L${x1} 0 L${x0} 0 Z" fill="${fill}"/>`;
    let back = "", mid = "", front = "";
    for (let x = -60; x < W; x += 120) back += swag(x, x + 120, 30, "#ecd9ad");
    for (let x = 0; x < W; x += 120) mid += swag(x, x + 120, 24, C.navy, 4);
    for (let x = 0; x < W; x += 60) front += swag(x, x + 60, 10, "#f3e3bd", 2);
    let strings = "";
    let k = 0;
    for (let x = 12; x < W; x += 24, k++) {
      const len = 52 + ((k * 37) % 5) * 11;
      let beads = "";
      for (let y = 16; y < len; y += 8)
        beads += `<circle cx="${x}" cy="${y}" r="3.1" fill="${(y / 8 + k) % 2 ? C.gold : "#f0d48e"}"/>`;
      const tassel = k % 2 ? `<path d="M${x - 4} ${len} L${x + 4} ${len} L${x} ${len + 9} Z" fill="${C.navy}"/>`
                           : `<circle cx="${x}" cy="${len + 2}" r="4.4" fill="${C.navy}"/>`;
      const sway = still ? "" : `<animateTransform attributeName="transform" type="rotate" values="-2.5 ${x} 6;2.5 ${x} 6;-2.5 ${x} 6"
        keyTimes="0;.5;1" calcMode="spline" keySplines=".42 0 .58 1;.42 0 .58 1" dur="5.6s" begin="${-(k % 5) * 4 / 10}s" repeatCount="indefinite"/>`;
      strings += `<g><path d="M${x} 6 V${len}" stroke="#b07a2a" stroke-width=".8"/>${beads}${tassel}${sway}</g>`;
    }
    let knots = "";
    for (let x = 0; x <= W; x += 120) knots += `<circle cx="${x}" cy="4" r="5" fill="${C.gold}"/>`;
    return `<svg class="canopy-svg" viewBox="0 0 ${W} 120" preserveAspectRatio="xMidYMin meet" aria-hidden="true">${strings}${back}${mid}${front}${knots}</svg>`;
  }

  // small calendar page with a plus, for "Add to calendar" on the event cards
  const calIcon = `<svg class="cal-ic" viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="5" width="17" height="15.5" rx="2.5"/>` +
    `<path d="M3.5 10h17M8 3v4M16 3v4M12 12.8v5.4M9.3 15.5h5.4"/></svg>`;

  window.ART = { lanternDefs, icon, canopy, calIcon };
})();
