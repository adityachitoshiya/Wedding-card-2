// All invite text lives here. A new client = change this file only.
// Empty strings are details we still need from the family; with draft:true they show as yellow chips, and the
// whole page carries a "Preview only" tag and a PREVIEW watermark. draft:false (for guests) removes all of them.
window.INVITE = {
  draft: true,

  blessing: "॥ श्री गणेशाय नमः ॥",          // default; confirm Ganesh ji vs Jhulelal ji
  blessingArt: "img/ganesh_gold.webp",       // gold line art above the blessing; change it with the line above ("" hides it)

  groom: { first: "Yogesh", last: "Ahuja",
           parents: "Shri Harish Ahuja & Smt. Suman Ahuja" },
  bride: { first: "Muskan", last: "Hariramani",
           parents: "Late Shri Murlidhar Hariramani & Smt. Bharti Hariramani" },

  // Hosts = groom's family ("Ladhke k" in the brief). Confirm.
  hostLine: "Mr. & Mrs. Harish Ahuja",
  inviteLine: "request the pleasure of your company at the wedding celebrations of their son",

  month: "December",  // confirmed by Aditya, 2026-12-08
  year: "2026",

  venue: {
    name: "Wildrose Resort",
    city: "Pushkar, Rajasthan",
    mapQuery: "Wildrose Resort Pushkar"
  },

  // art = a painting for the event card (img/); events without one show the drawn icon
  // dress = dress code or colour for the event, shown on its card (e.g. "Yellow & white"); still needed from the
  // family. While draft:true an empty one shows a chip; with draft:false an empty one shows nothing.
  // The "Add to calendar" links and the countdown come from these days and times (when.js, build/cal.mjs).
  days: [
    { day: 17, label: "Day One", events: [
      { name: "Engagement",     time: "3:30 PM – 7:00 PM",  icon: "rings",    art: "img/event_engagement.webp", dress: "" },
      { name: "Cocktail Party", time: "8:00 PM – 12:00 AM", icon: "cocktail", art: "img/event_cocktail.webp", dress: "" }
    ]},
    { day: 18, label: "Day Two", events: [
      { name: "Carnival & Haldi", time: "11:00 AM – 3:00 PM", icon: "haldi", art: "img/event_haldi.webp", dress: "" },
      { name: "Varmala",          time: "8:30 PM",            icon: "varmala", art: "img/event_varmala.webp", dress: "" },
      { name: "Pheras",           time: "2:00 AM",            icon: "pheras",  art: "img/event_pheras.webp", dress: "",
        note: "late night" }       // confirm how to write: 18th night / 19th
    ]}
  ],

  // RSVP: the WhatsApp button opens a chat with a reply ready to fill in (name, guests, yes/no).
  // name: chosen by us on Aditya's go-ahead; a person's name can replace it. phone: still needed (with country
  // code, e.g. 919812345678).
  rsvp: { name: "The Ahuja Family", phone: "" },
  // "Any queries? Send a message" opens a WhatsApp chat with this number; "" = the RSVP number above
  query: { phone: "" },

  // Background song, made by build/tools/music.py: the browser plays the first file it can ("" or [] = no song).
  // It starts on the guest's first tap; the round button at the bottom left turns it off and on.
  music: ["audio/song.webm", "audio/song.m4a"],   // "Vachindamma" (Geetha Govindam); label permission pending, see img/CREDITS.txt

  // Heavy palace doors creaking open (build/tools/sfx.py): when the guest taps the invitation's doors open, and when
  // the palace doors open on the way in. Silent while the guest has the song turned off ("" = no creak).
  doorSound: ["audio/door.webm", "audio/door.m4a"],   // source and licence: Aditya to confirm, see img/CREDITS.txt

  closing: "We can't wait to celebrate with you",
  families: "The Ahuja & Hariramani families"
};
