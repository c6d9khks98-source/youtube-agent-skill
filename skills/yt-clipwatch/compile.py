#!/usr/bin/env python3
"""compile.py - build a horizontal 1920x1080 compilation ("best moments this week") from raw cuts.

    python3 compile.py LIST_FILE OUT_DIR

LIST_FILE (written by the scheduled poster into the Drive folder as longform_<id>.list.txt):
    # comment lines are ignored
    intro | Best GTA 6 Streamer Moments This Week
    thumb | LACY GOT BETRAYED          (2-4 big words for the thumbnail; default: first clip's title)
    lacy_20261205-031500_x4.2 | Lacy Gets Robbed By His Own Crew | He trusted the wrong guy
    ...
One clip per line, in order: <clip name as in Drive> | <chapter title> | <one short context line>.
The first 2 clips must be swear-free (by their captions); compile.py moves clean clips to the
front if needed and refuses to build if there are not 2. Each clip gets a ~3 s title card (chapter title + context), then the raw 16:9 cut with the
streamer's name in the corner and burned captions when a .srt exists.

Writes OUT_DIR/longform_<id>.mp4 (via .part, so never half-written) and
OUT_DIR/longform_<id>.chapters.txt (YouTube chapter lines for the description) and
OUT_DIR/longform_<id>.thumb.jpg (1280x720 thumbnail from the first clip + its chapter title).
Raw cuts live in clips/<channel>/work/<clip>.mp4 and are kept 8 days (see clipwatch.py)."""
import os
import re
import shutil
import subprocess
import sys
import tempfile

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from clipwatch import FONT_CANDIDATES, SLUR, SWEAR, clean_srt, wrap  # noqa: E402

W, H, FPS = 1920, 1080, 30
CARD_SECONDS, INTRO_SECONDS = 3.0, 4.0
CLEAN_OPENERS = 2  # the first this-many clips (~the first minute) must have no swearing at all
MASKED = re.compile(r"\w#+\w|\*{2,}")  # f#ck, sh#t, **** - already-masked swears in older .srt files


def has_swearing(srt):
    """True if the clip's captions show any swear or slur, written out or masked. No .srt = unknown
    = not clean (could be anything)."""
    if not srt:
        return True
    text = open(srt, encoding="utf-8", errors="replace").read()
    return bool(SWEAR.search(text) or SLUR.search(text) or MASKED.search(text))
ENC = ["-c:v", "libx264", "-preset", "medium", "-crf", "20", "-pix_fmt", "yuv420p", "-r", str(FPS),
       "-c:a", "aac", "-b:a", "160k", "-ar", "48000", "-ac", "2"]


def ff(args):
    r = subprocess.run(["ffmpeg", "-y", "-hide_banner", "-loglevel", "error"] + args,
                       capture_output=True, text=True)
    if r.returncode:
        raise RuntimeError(r.stderr.strip()[-600:])


def duration(path):
    r = subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of",
                        "default=nw=1:nk=1", path], capture_output=True, text=True)
    return float(r.stdout.strip())


def textfile(tmp, text):
    fd, p = tempfile.mkstemp(dir=tmp, suffix=".txt")
    with os.fdopen(fd, "w", encoding="utf-8") as f:
        f.write(text)
    return p


def draw(font, tf, size, color, y, border=0):
    return (f"drawtext=fontfile='{font}':textfile='{tf}':fontsize={size}:fontcolor={color}"
            f":borderw={border}:bordercolor=black:x=(w-text_w)/2:y={y}")


def card(tmp, font, title, sub, seconds, out):
    """Dark title card: big title (up to 3 lines), smaller context line under it."""
    title_lines = wrap(title.upper(), width=26, max_lines=3)
    sub_lines = wrap(sub, width=48, max_lines=2) if sub else []
    big, small, step_b, step_s = 96, 54, 112, 66
    total = len(title_lines) * step_b + (30 + len(sub_lines) * step_s if sub_lines else 0)
    y = (H - total) // 2
    filters = []
    for l in title_lines:
        filters.append(draw(font, textfile(tmp, l), big, "white", y, 6))
        y += step_b
    y += 30
    for l in sub_lines:
        filters.append(draw(font, textfile(tmp, l), small, "0xF5C518", y, 3))
        y += step_s
    v = ",".join(filters) or "null"
    ff(["-f", "lavfi", "-i", f"color=c=0x111111:s={W}x{H}:r={FPS}:d={seconds}",
        "-f", "lavfi", "-i", f"anullsrc=r=48000:cl=stereo:d={seconds}",
        "-vf", f"{v},fade=t=in:st=0:d=0.3,fade=t=out:st={seconds - 0.3}:d=0.3",
        "-t", str(seconds)] + ENC + [out])


def clip(tmp, font, raw, srt, name, out):
    """Raw 16:9 cut fitted to 1920x1080, streamer name top-left, captions at the bottom."""
    v = f"scale={W}:{H}:force_original_aspect_ratio=decrease,pad={W}:{H}:(ow-iw)/2:(oh-ih)/2,setsar=1"
    if font:
        v += "," + (f"drawtext=fontfile='{font}':textfile='{textfile(tmp, name)}':fontsize=44"
                    ":fontcolor=white:box=1:boxcolor=black@0.55:boxborderw=14:x=40:y=40")
    cwd = None
    if srt:
        local = os.path.join(tmp, "subs.srt")
        shutil.copy(srt, local)
        if clean_srt(local):  # masks swears; None when nothing spoken is left
            cwd = tmp
            v += (",subtitles=subs.srt:force_style='Fontname=Arial,Fontsize=18,Bold=1,"
                  "PrimaryColour=&H00FFFFFF,OutlineColour=&H00000000,Outline=2,MarginV=28'")
    args = ["-i", os.path.abspath(raw), "-vf", v, "-af", "aresample=48000"] + ENC + [os.path.abspath(out)]
    r = subprocess.run(["ffmpeg", "-y", "-hide_banner", "-loglevel", "error"] + args,
                       capture_output=True, text=True, cwd=cwd)
    if r.returncode:
        raise RuntimeError(r.stderr.strip()[-600:])


def thumbnail(tmp, font, raw, text, out):
    """1280x720 jpg: a frame from the middle of the first clip, darkened, big 2-line text."""
    lines = wrap(text.upper(), width=14, max_lines=2)
    size = min(120, int(1180 / (0.72 * max(len(l) for l in lines))))  # Arial Black ~0.72 em per char
    step = int(size * 1.08)
    y0 = 720 - 50 - len(lines) * step
    v = "scale=1280:720:force_original_aspect_ratio=increase,crop=1280:720,eq=brightness=-0.08:saturation=1.3"
    for i, l in enumerate(lines):
        color = "0xF5C518" if i == len(lines) - 1 else "white"
        v += "," + draw(font, textfile(tmp, l), size, color, y0 + i * step, 10)
    ff(["-ss", f"{duration(raw) / 2:.2f}", "-i", os.path.abspath(raw), "-frames:v", "1", "-vf", v,
        "-q:v", "2", out])


def stamp(t):
    t = int(t)
    return f"{t // 3600}:{t % 3600 // 60:02d}:{t % 60:02d}" if t >= 3600 else f"{t // 60}:{t % 60:02d}"


def main():
    if len(sys.argv) != 3:
        sys.exit(__doc__)
    listfile, out_dir = sys.argv[1], sys.argv[2]
    lid = os.path.basename(listfile).replace(".list.txt", "")
    font = next((f for f in FONT_CANDIDATES if os.path.exists(f)), None)
    if not font:
        sys.exit("no font found for the title cards")
    intro, thumb_text, items = None, None, []
    for line in open(listfile, encoding="utf-8", errors="replace"):
        line = line.strip()
        if not line or line.startswith("#"):
            continue
        parts = [p.strip() for p in line.split("|")] + ["", ""]
        if parts[0].lower() == "intro":
            intro = parts[1]
            continue
        if parts[0].lower() == "thumb":
            thumb_text = parts[1]
            continue
        m = re.search(r"(\d{8}-\d{6}_x[0-9.]+)$", parts[0].replace(".mp4", "").replace("_v2", ""))
        if not m:
            print(f"skip (not a clip name): {parts[0]}")
            continue
        name = m.group(1)
        ch = parts[0][:parts[0].index(name)].rstrip("_")
        raw = os.path.join(HERE, "clips", ch, "work", name + ".mp4")
        if not os.path.exists(raw):
            print(f"skip (raw cut gone or never here): {raw}")
            continue
        srt = os.path.join(HERE, "clips", ch, "work", name + ".srt")
        items.append((raw, srt if os.path.exists(srt) else None, parts[1] or ch, parts[2], ch))
    # no swearing at the start: move the first clean clips (in list order) to the front
    clean = [it for it in items if not has_swearing(it[1])]
    openers = clean[:CLEAN_OPENERS]
    if len(openers) < min(CLEAN_OPENERS, len(items)):
        sys.exit(f"only {len(openers)} clip(s) without swearing; need {CLEAN_OPENERS} to open the video, not building")
    moved = [it[2] for it in items[:len(openers)] if it not in openers]
    items = openers + [it for it in items if it not in openers]
    if moved:
        print("moved back (swearing, not allowed in the opening): " + "; ".join(moved))
    if len(items) < 3:
        sys.exit(f"only {len(items)} usable clips; YouTube chapters need 3+, not building")
    tmp = tempfile.mkdtemp(prefix="longform_")
    try:
        parts, chapters, t = [], [], 0.0
        if intro:
            p = os.path.join(tmp, "000_intro.mp4")
            card(tmp, font, intro, "", INTRO_SECONDS, p)
            parts.append(p); chapters.append((0.0, "Intro")); t += duration(p)
        for i, (raw, srt, title, sub, ch) in enumerate(items, 1):
            label = title.split(" ")[0].upper() if title else ch.upper()
            c, v = os.path.join(tmp, f"{i:03d}a.mp4"), os.path.join(tmp, f"{i:03d}b.mp4")
            card(tmp, font, title, sub, CARD_SECONDS, c)
            clip(tmp, font, raw, srt, label, v)
            chapters.append((t, title))
            t += duration(c) + duration(v)
            parts += [c, v]
            print(f"{i}/{len(items)} {title}")
        lst = os.path.join(tmp, "concat.txt")
        with open(lst, "w") as f:
            f.writelines(f"file '{p}'\n" for p in parts)
        final = os.path.join(out_dir, lid + ".mp4")
        ff(["-f", "concat", "-safe", "0", "-i", lst, "-c", "copy", "-movflags", "+faststart",
            "-f", "mp4", final + ".part"])
        os.replace(final + ".part", final)
        with open(os.path.join(out_dir, lid + ".chapters.txt"), "w", encoding="utf-8") as f:
            f.writelines(f"{stamp(s)} {title}\n" for s, title in chapters)
        try:
            thumbnail(tmp, font, items[0][0], thumb_text or " ".join(items[0][2].split()[:4]), os.path.join(out_dir, lid + ".thumb.jpg"))
        except RuntimeError as e:
            print(f"thumbnail failed: {e}")
        print(f"{final}  {stamp(t)} long, {len(items)} clips")
    finally:
        shutil.rmtree(tmp, ignore_errors=True)


if __name__ == "__main__":
    main()
