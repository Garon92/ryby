#!/bin/bash
# pictures for the game: public/fish/<id>.webp, <id>.swim.webp for the bent ones, thumb/<id>.webp for lists
cd "$(dirname "$0")"; W=${FISH:-work}; OUT=../../public/fish
mkdir -p $OUT/thumb
one() {
  n=$(basename "$1" .png); w=704
  case $n in uhor_ricni.swim|mihule_potocni.swim) w=896;; esac
  cwebp -quiet -resize $w 0 -q 77 -alpha_q 78 -m 6 -sharp_yuv "$1" -o $OUT/$n.webp
  case $n in *.swim) ;; *) cwebp -quiet -resize 232 0 -q 78 -alpha_q 78 -m 6 "$1" -o $OUT/thumb/$n.webp;; esac
}
i=0; for f in "$W"/big/*.png; do one "$f" & i=$((i+1)); [ $((i%5)) = 0 ] && wait; done; wait
