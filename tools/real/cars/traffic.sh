#!/bin/bash
# Everyday traffic, near and far versions, four at a time, then one file per kind: bash traffic.sh [out folder]   (needs WORK, a scratch folder)
cd "$(dirname "$0")" && : "${WORK:?set WORK to a scratch folder}" && mkdir -p "$WORK" && export WORK OUT=${1:-../../../real} NUMBA_NUM_THREADS=1 OMP_NUM_THREADS=1 OPENBLAS_NUM_THREADS=1
printf '%s\n' "ordinary hatch .014 2600" "ordinary sedan .014 2600" "ordinary taxi .014 2600" "ordinary suv .014 2700" "ordinary bus .025 2000" "ordinary ddbus .025 2200" "ordinary hatch .03 420" "ordinary sedan .03 420" "ordinary taxi .03 420" "ordinary suv .03 440" "ordinary bus .05 340" "ordinary ddbus .05 560" "ordinary polkit" \
  "goods auto" "goods auto far" "goods tempo" "goods tempo far" "goods truck" "goods truck far" "goods tanker" "goods tanker far" "goods trailer" "goods trailer far" "goods st" "goods st far" | xargs -P 4 -I{} bash -c 'set -- {}; f=$1; shift; python -W ignore $f.py "$@" 2>&1 | tail -n 1 | cut -c1-90'
one() { k=$1; python -W ignore export.py t_$k,t_${k}_far${2:+,t_$2,t_${2}_far} "$OUT/t-$k.bin" 2>&1 | tail -n 1; }; export -f one
printf '%s\n' hatch sedan taxi "suv polkit" bus ddbus auto tempo truck tanker trailer st | xargs -P 2 -L 1 bash -c 'one $0 $1'
