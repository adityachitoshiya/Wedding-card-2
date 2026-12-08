// When each event happens, worked out from data.js, for the "Add to calendar" links and the countdown.
// Also read by build/cal.mjs, which writes the calendar files in site/cal/. All times are India time (UTC+05:30).
//  - an event earlier in the day than the one before it is after midnight: Pheras 2:00 AM after Varmala 8:30 PM
//    falls on the next date
//  - an end earlier than its start is the next day: Cocktail 8:00 PM – 12:00 AM ends at midnight
//  - an event with one time ("8:30 PM") has no end time
window.inviteWhen = function (D) {
  const M = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October",
    "November", "December"].indexOf(D.month), Y = +D.year;
  if (M < 0 || !Y) return [];
  const mins = s => {                                    // "3:30 PM" -> minutes after midnight
    const m = /(\d{1,2})(?::(\d{2}))?\s*([AP])\.?M/i.exec(s || "");
    return m ? (+m[1] % 12 + (/p/i.test(m[3]) ? 12 : 0)) * 60 + +(m[2] || 0) : null;
  };
  const at = (day, min) => new Date(Date.UTC(Y, M, day, 0, min - 330));   // India time -> a real moment
  const slug = s => s.toLowerCase().replace(/&/g, " ").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  const out = [];
  D.days.forEach(day => {
    let prev = -1, late = 0;
    day.events.forEach(ev => {
      const [a, b] = String(ev.time || "").split(/\s*[–—-]\s*/);
      const s = mins(a); if (s == null) return;
      if (s < prev) late = 1440; prev = s;
      const start = s + late; let end = b ? mins(b) : null;
      if (end != null) { end += late; if (end <= start) end += 1440; }
      out.push({ ev, day: day.day, slug: slug(ev.name), start: at(day.day, start), end: end == null ? null : at(day.day, end) });
    });
  });
  return out;
};
