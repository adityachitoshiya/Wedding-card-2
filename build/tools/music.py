"""Prepare the invite's background song for the web, as small as it can be while still sounding good on a phone.

    python3 -I build/tools/music.py "<audio file>" [start seconds] [end seconds]

Writes two files and the page plays whichever the guest's browser can:
  site/audio/song.webm  Opus 40 kb/s     (Chrome, Android, Firefox, Edge, newer Safari)
  site/audio/song.m4a   HE-AAC 48 kb/s   (older iPhones and Macs; plain AAC 64 kb/s if this Mac lacks Apple's encoder)
then set  music: ["audio/song.webm", "audio/song.m4a"]  in site/data.js.

- cut to [start, end] (default: the whole file)
- loudness set to -18 LUFS, true peak -1.5 dB: soft under the page on every phone
  (iPhones ignore any volume a web page sets, so the level is baked into the file)
- 2 s fade in and 3 s fade out, so the loop back to the start is gentle
- the index sits at the front of the .m4a so it starts playing while it downloads
- every tag, chapter and cover picture is stripped: a downloaded or bought file can carry names and e-mails

Use only a file you are allowed to use. This tool fetches nothing. Needs ffmpeg and ffprobe (Homebrew).
"""
import json
import os
import subprocess
import sys
import tempfile

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
AUDIO = os.path.join(ROOT, "site", "audio")
LUFS, TP, LRA = -18.0, -1.5, 11.0
FADE_IN, FADE_OUT = 2.0, 3.0
CLEAN = ["-vn", "-sn", "-dn", "-map_metadata", "-1", "-map_chapters", "-1"]


def ffmpeg(args, what):
    r = subprocess.run(["ffmpeg", "-hide_banner", "-nostdin", "-y", *args], capture_output=True, text=True)
    if r.returncode:
        sys.exit("ffmpeg could not %s:\n%s" % (what, r.stderr[-800:]))
    return r.stderr


def duration(path):
    r = subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "json", path],
                       check=True, capture_output=True, text=True)
    return float(json.loads(r.stdout)["format"]["duration"])


def loudness(args):
    """Run loudnorm in measuring mode over args (input options + input) and return its numbers."""
    err = ffmpeg([*args, "-vn", "-af", f"loudnorm=I={LUFS}:TP={TP}:LRA={LRA}:print_format=json", "-f", "null", "-"],
                 "read the file")
    return json.loads(err[err.rindex("{"):err.rindex("}") + 1])


def has_apple_aac():
    r = subprocess.run(["ffmpeg", "-hide_banner", "-encoders"], capture_output=True, text=True)
    return " aac_at " in r.stdout


def main():
    if len(sys.argv) < 2:
        sys.exit(__doc__)
    src = sys.argv[1]
    if not os.path.isfile(src):
        sys.exit("No such file: " + src)
    start = float(sys.argv[2]) if len(sys.argv) > 2 else 0.0
    end = float(sys.argv[3]) if len(sys.argv) > 3 else duration(src)
    length = end - start
    if length <= FADE_IN + FADE_OUT + 1:
        sys.exit("The part to keep must be longer than %d seconds." % (FADE_IN + FADE_OUT + 1))
    cut = ["-ss", "%.3f" % start, "-t", "%.3f" % length, "-i", src]

    m = loudness(cut)                                                    # pass 1: measure
    if m["input_i"] in ("-inf", "inf"):
        sys.exit("The part to keep is silent.")
    af = (f"loudnorm=I={LUFS}:TP={TP}:LRA={LRA}:measured_I={m['input_i']}:measured_TP={m['input_tp']}:"
          f"measured_LRA={m['input_lra']}:measured_thresh={m['input_thresh']}:offset={m['target_offset']}:linear=true,"
          f"aresample=48000,afade=t=in:st=0:d={FADE_IN},afade=t=out:st={length - FADE_OUT:.3f}:d={FADE_OUT}")
    os.makedirs(AUDIO, exist_ok=True)
    opus, aac = os.path.join(AUDIO, "song.webm"), os.path.join(AUDIO, "song.m4a")
    with tempfile.TemporaryDirectory() as tmp:
        wav = os.path.join(tmp, "song.wav")                              # pass 2: level, fades -> clean PCM
        ffmpeg([*cut, *CLEAN, "-af", af, "-ac", "2", "-c:a", "pcm_s16le", wav], "level the song")
        ffmpeg(["-i", wav, *CLEAN, "-c:a", "libopus", "-b:a", "40k", "-vbr", "on", "-application", "audio", opus],
               "write the Opus file")
        if has_apple_aac():
            enc = ["-c:a", "aac_at", "-profile:a", "4", "-b:a", "48k"]       # profile 4 = HE-AAC
        else:
            enc = ["-c:a", "aac", "-b:a", "64k"]
        ffmpeg(["-i", wav, *CLEAN, "-ar", "44100", *enc, "-movflags", "+faststart", aac], "write the AAC file")

    check = loudness(["-i", opus])
    for p in (opus, aac):
        print("site/audio/%-10s %5.1f s  %4.2f MB" % (os.path.basename(p), duration(p), os.path.getsize(p) / 1e6))
    print("loudness %s LUFS, peak %s dBTP" % (check["input_i"], check["input_tp"]))
    print('Now set  music: ["audio/song.webm", "audio/song.m4a"]  in site/data.js')


if __name__ == "__main__":
    main()
