#!/bin/sh
# Triassic Park ships as the draft, copied as it is: Tria dresses it from outside
# (dressPark in js/app.js), so this copy is the whole of an update. Then bump and sync.
cd "$(dirname "$0")/games/triassicpark" || exit 1
SRC="../../Tria Minigames/TriassicPark"
cp "$SRC/index.html" index.html && mkdir -p sfx && cp "$SRC/sfx/"* sfx/ && echo "Triassic Park copied from the draft."
