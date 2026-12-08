"""Cut a short sound effect out of a longer file and make it small for the web.

    python3 -I build/tools/sfx.py "<audio file>" <start seconds> <end seconds> <name>

Writes site/audio/<name>.webm (Opus 48 kb/s, mono) and site/audio/<name>.m4a (AAC 64 kb/s, mono); the page plays
whichever the guest's browser can, e.g.  doorSound: ["audio/door.webm", "audio/door.m4a"]  in site/data.js.

- cut to [start, end], mono, a 10 ms fade in and a 0.7 s fade out (no click at either end)
- loudness -18 LUFS like the song, true peak under -1.5 dB: a creak is mostly sharp peaks, so a fast limiter takes
  the tops off them (-4.4 dBFS) and the gain is set after it, otherwise the creak would end up far quieter than the song
  (iPhones ignore any volume a web page sets, so the level is baked into the file)
- every tag and cover picture is stripped

The door: "Big heavy door open and close sound effect.mp3" holds an opening creak (1.2-4.3 s) and then a close and
slam (4.3-7.5 s); only the opening is used:  sfx.py "<file>" 1.15 4.3 door
Use only a file you are allowed to use. This tool fetches nothing. Needs ffmpeg (Homebrew).
"""
import json
import os
import subprocess
import sys
import tempfile

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
AUDIO = os.path.join(ROOT, "site", "audio")
LUFS, TP = -18.0, -1.5
LIMIT = "alimiter=limit=0.6:attack=2:release=60:level=0"     # 0.6 = -4.4 dBFS; level=0: no automatic make-up gain
CLEAN = ["-vn", "-sn", "-dn", "-map_metadata", "-1", "-map_chapters", "-1"]


def ffmpeg(args, what):
    r = subprocess.run(["ffmpeg", "-hide_banner", "-nostdin", "-y", *args], capture_output=True, text=True)
    if r.returncode:
        sys.exit("ffmpeg could not %s:\n%s" % (what, r.stderr[-800:]))
    return r.stderr


def measure(args, af=""):
    err = ffmpeg([*args, "-af", (af + "," if af else "") + f"loudnorm=I={LUFS}:TP={TP}:print_format=json",
                  "-f", "null", "-"], "read the file")
    return json.loads(err[err.rindex("{"):err.rindex("}") + 1])


def main():
    if len(sys.argv) != 5:
        sys.exit(__doc__)
    src, start, end, name = sys.argv[1], float(sys.argv[2]), float(sys.argv[3]), sys.argv[4]
    if not os.path.isfile(src):
        sys.exit("No such file: " + src)
    if not name.replace("_", "").isalnum():
        sys.exit("Name: letters, digits and _ only.")
    length = end - start
    if length < 1:
        sys.exit("The part to keep must be at least 1 second long.")
    cut = ["-ss", "%.3f" % start, "-t", "%.3f" % length, "-i", src]
    # mono first (measured as mono, so the level is right), then the fades
    shape = (f"pan=mono|c0=0.5*c0+0.5*c1,aresample=48000,afade=t=in:st=0:d=0.01,"
             f"afade=t=out:st={length - .7:.3f}:d=0.7")
    m = measure(cut, shape)
    # gain to the target, the limiter catches the peaks; then once more, as the limiter takes a little loudness off
    gain = LUFS - float(m["input_i"])
    gain += LUFS - float(measure(cut, f"{shape},volume={gain:.2f}dB,{LIMIT}")["input_i"])
    os.makedirs(AUDIO, exist_ok=True)
    opus, aac = os.path.join(AUDIO, name + ".webm"), os.path.join(AUDIO, name + ".m4a")
    for _ in range(3):
        with tempfile.TemporaryDirectory() as tmp:
            wav = os.path.join(tmp, "sfx.wav")
            ffmpeg([*cut, *CLEAN, "-af", f"{shape},volume={gain:.2f}dB,{LIMIT}", "-c:a", "pcm_s16le", wav], "level it")
            ffmpeg(["-i", wav, *CLEAN, "-c:a", "libopus", "-b:a", "48k", "-application", "audio", opus], "write Opus")
            ffmpeg(["-i", wav, *CLEAN, "-ar", "44100", "-c:a", "aac", "-b:a", "64k", "-movflags", "+faststart", aac],
                   "write AAC")
        check = measure(["-i", opus])
        over = max(float(measure(["-i", f])["input_tp"]) for f in (opus, aac)) - TP
        if over <= 0:
            break
        gain -= over + .3
    for p in (opus, aac):
        print("site/audio/%-10s %5.1f KB" % (os.path.basename(p), os.path.getsize(p) / 1024))
    print("gain %+.1f dB -> loudness %s LUFS, peak %s dBTP" % (gain, check["input_i"], check["input_tp"]))


if __name__ == "__main__":
    main()
