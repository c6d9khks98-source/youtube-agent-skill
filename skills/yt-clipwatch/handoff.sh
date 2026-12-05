#!/bin/bash
# handoff.sh - copy every finished clip (once) into the Google Drive for desktop folder
# "clips-approved", where the scheduled poster picks it up and schedules it on Metricool.
#
#   bash handoff.sh                 # finds ~/Library/CloudStorage/GoogleDrive-*/My Drive/clips-approved
#   bash handoff.sh /some/folder    # or hand off to any folder you name
#
# Runs next to clipwatch.py; the clippers themselves do not need a restart. A clip is sent once
# it has not changed for a minute (so never half-written); a <clip>.mp4.sent marker stops a
# second copy. Ctrl-C stops it.
DEST="${1:-$(ls -d "$HOME"/Library/CloudStorage/GoogleDrive-*/"My Drive"/clips-approved 2>/dev/null | head -1)}"
if [ ! -d "$DEST" ]; then
  echo "No 'clips-approved' folder found in Google Drive for desktop."
  echo "Install Google Drive for desktop, sign in with the account that owns the folder, wait until"
  echo "'My Drive' shows in Finder, then run this again."
  exit 1
fi
cd "$(dirname "$0")" || exit 1
mkdir -p logs
rm -f logs/*.noraw logs/*.hookseen  # say once per start (this log is rewritten on every start) why a hook waits
echo "$(date +%H:%M:%S) handing finished clips to: $DEST"
echo "$(date +%H:%M:%S) hook files waiting in Drive: $(ls "$DEST"/*.hook.txt 2>/dev/null | wc -l | tr -d ' ')"
while true; do
  find clips -mindepth 2 -maxdepth 2 -name '20*.mp4' -mmin +1 ! -path 'clips/simulated/*' 2>/dev/null |
  while IFS= read -r f; do
    [ -e "$f.sent" ] && continue
    c=$(basename "$(dirname "$f")"); b=$(basename "$f" .mp4)
    for s in "clips/$c/work/$b.srt" "clips/$c/$b.srt"; do
      if [ -f "$s" ]; then cp "$s" "$DEST/${c}_$b.srt"; break; fi
    done
    if cp "$f" "$DEST/${c}_$b.mp4.part" && mv "$DEST/${c}_$b.mp4.part" "$DEST/${c}_$b.mp4"; then
      touch "$f.sent"
      echo "$(date +%H:%M:%S) sent ${c}_$b.mp4"
    else
      echo "$(date +%H:%M:%S) could not copy $f (will retry)"
    fi
  done
  # Hook files written by the poster: "<channel>_<clip>.hook.txt" = banner name / hook line / post id.
  # Re-render that clip with the hook; the loop above then sends <clip>_v2.mp4 back to Drive.
  for h in "$DEST"/*.hook.txt; do
    [ -f "$h" ] || continue
    base=$(basename "$h" .hook.txt)
    name=$(printf '%s' "$base" | grep -oE '[0-9]{8}-[0-9]{6}_x[0-9.]+$') || continue
    ch=${base%_"$name"}
    raw="clips/$ch/work/$name.mp4"
    [ -f "$raw" ] || { [ -e "logs/$base.noraw" ] || { echo "$(date +%H:%M:%S) hook skipped, raw cut missing: $raw"; touch "logs/$base.noraw"; }; continue; }
    # a hook file newer than the last render means "render again" (new hook, or a caption fix)
    if [ -e "$raw.hookdone" ] && [ ! "$h" -nt "$raw.hookdone" ]; then
      [ -e "logs/$base.hookseen" ] || { echo "$(date +%H:%M:%S) hook already rendered, nothing to do: ${ch}_$name"; touch "logs/$base.hookseen"; }
      continue
    fi
    echo "$(date +%H:%M:%S) re-rendering with hook: ${ch}_$name"
    label=$(sed -n 1p "$h"); hook=$(sed -n 2p "$h")
    if python3 clipwatch.py --rerender "$raw" --name "$label" --hook "$hook" > "logs/$base.rerender.log" 2>&1; then
      rm -f "clips/$ch/${name}_v2.mp4.sent"  # a newer _v2 replaces an older one: send it again
      touch "$raw.hookdone"; echo "$(date +%H:%M:%S) re-rendered with hook: ${ch}_$name"
    else
      echo "$(date +%H:%M:%S) hook re-render failed: ${ch}_$name (will retry; details in logs/$base.rerender.log)"
    fi
  done
  # Keep files written by the poster: "<channel>_<clip>.keep.txt" = strong clip that did not fit the
  # Shorts schedule; keep its raw cut 8 days for the weekly compilation.
  for k in "$DEST"/*.keep.txt; do
    [ -f "$k" ] || continue
    base=$(basename "$k" .keep.txt)
    name=$(printf '%s' "$base" | grep -oE '[0-9]{8}-[0-9]{6}_x[0-9.]+$') || continue
    raw="clips/${base%_"$name"}/work/$name.mp4"
    [ -f "$raw" ] && [ ! -e "$raw.keep" ] && touch "$raw.keep" && echo "$(date +%H:%M:%S) kept for the compilation: $base"
  done
  # Compilation lists written by the poster: "longform_<id>.list.txt" -> compile.py builds
  # longform_<id>.mp4 + .chapters.txt next to it. Runs in the background (takes minutes);
  # a list newer than its last build means "build again".
  for l in "$DEST"/longform_*.list.txt; do
    [ -f "$l" ] || continue
    id=$(basename "$l" .list.txt)
    [ -e "logs/$id.building" ] && kill -0 "$(cat "logs/$id.building")" 2>/dev/null && continue
    [ -e "logs/$id.built" ] && [ ! "$l" -nt "logs/$id.built" ] && continue
    echo "$(date +%H:%M:%S) building compilation: $id"
    echo "building since $(date) on $(hostname -s), $(git rev-parse --short HEAD)" > "$DEST/$id.status.txt"
    ( if python3 compile.py "$l" "$DEST" > "logs/$id.compile.log" 2>&1; then
        touch "logs/$id.built"; echo "$(date +%H:%M:%S) compilation ready: $id.mp4"
      else
        touch "logs/$id.built"; echo "$(date +%H:%M:%S) compilation failed: $id (details in logs/$id.compile.log; save the list again to retry)"
        { echo "build failed $(date)"; tail -20 "logs/$id.compile.log"; } > "$DEST/$id.error.txt"
      fi; rm -f "logs/$id.building" ) &
    echo $! > "logs/$id.building"
  done
  sleep 60
done
