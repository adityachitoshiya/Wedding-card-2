// Writes one calendar file per event (site/cal/<event>.ics) from site/data.js, using the same times as the page
// (site/when.js). Run by `npm run build`, so Render makes them again from data.js on every deploy.
// iPhones and Macs open these files straight into Calendar; other phones get a Google Calendar link instead (main.js).
import { readFileSync, writeFileSync, mkdirSync, readdirSync, unlinkSync } from "node:fs";
import { runInNewContext } from "node:vm";

const site = new URL("../site/", import.meta.url);
const ctx = { window: {} };
for (const f of ["data.js", "when.js"]) runInNewContext(readFileSync(new URL(f, site), "utf8"), ctx);   // our own files
const D = ctx.window.INVITE, events = ctx.window.inviteWhen(D);
const link = (/property="og:url" content="([^"]+)"/.exec(readFileSync(new URL("index.html", site), "utf8")) || [])[1] || "";

const stamp = d => d.toISOString().replace(/[-:]/g, "").replace(/\.\d+/, "");            // 20261217T100000Z
const esc = s => String(s).replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");
const fold = line => {                                   // lines of at most 75 bytes, as the calendar format wants
  const out = []; let cur = "";
  for (const ch of line) {
    if (Buffer.byteLength(cur + ch) > (out.length ? 74 : 75)) { out.push(cur); cur = ""; }
    cur += ch;
  }
  return out.concat(cur).join("\r\n ");
};
const couple = `${D.bride.first} & ${D.groom.first}`;
const place = [D.venue.name, D.venue.city].filter(Boolean).join(", ");

const dir = new URL("cal/", site);
mkdirSync(dir, { recursive: true });
for (const f of readdirSync(dir)) if (f.endsWith(".ics")) unlinkSync(new URL(f, dir));   // no files for removed events
for (const e of events) {
  const lines = [
    "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Wedding invitation//EN", "CALSCALE:GREGORIAN", "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    `UID:${e.slug}-${stamp(e.start)}@invite`,
    `DTSTAMP:${stamp(e.start)}`,
    `DTSTART:${stamp(e.start)}`,
    ...(e.end ? [`DTEND:${stamp(e.end)}`] : []),
    `SUMMARY:${esc(`${e.ev.name} · ${couple}`)}`,
    `LOCATION:${esc(place)}`,
    `DESCRIPTION:${esc(`${couple}'s wedding celebrations` + (link ? `. Invitation: ${link}` : ""))}`,
    ...(link ? [`URL:${link}`] : []),
    "END:VEVENT", "END:VCALENDAR"
  ];
  writeFileSync(new URL(`${e.slug}.ics`, dir), lines.map(fold).join("\r\n") + "\r\n");
}
console.log(`calendar files: ${events.map(e => e.slug + ".ics").join(", ")}`);
