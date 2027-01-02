#!/bin/bash
# The bikes and riders, full and simple: bash bikes.sh [out folder] [names]   (needs WORK, a scratch folder)
cd "$(dirname "$0")" && : "${WORK:?set WORK to a scratch folder}" && mkdir -p "$WORK" && export WORK OUT=${1:-../../../real} NUMBA_NUM_THREADS=1 OMP_NUM_THREADS=1 OPENBLAS_NUM_THREADS=1
export FULL='{"*":9000,"paint":7000,"chrome":6000,"trim":3600,"body.reflect":1500,"rimdark":2400,"front.dark":1500,"rear.dark":1500,"spring":900,"front.rim":2000,"rear.rim":2000,"front.gold":2000,"rear.gold":2000,"tyre":1672}'
export LITE='{"*":700,"body.paint":2000,"chrome":900,"trim":700,"rimdark":600,"rider.jacket":700,"rider.denim":520,"rider.boot":200,"rider.glove":160,"front.rim":420,"rear.rim":420,"front.gold":420,"rear.gold":420,"tyre":400,"steer.paint":220,"carbon":320,"disc":200,"amber":120,"steel":220,"spring":160}'
one() { n=$1 d=$2; [ $d = 1 ] && o=$n b=$FULL f=$n || { o=${n}1; b=$LITE; f=$n-lite; }; python -W ignore bikes.py $n $d $o > "$WORK/$o.log" 2>&1 && python -W ignore export.py $o "$OUT/$f.bin" "$b" >> "$WORK/$o.log" 2>&1; tail -n 2 "$WORK/$o.log" | cut -c1-260; }; export -f one
for n in ${2:-chai tapori sahyadri toofan copbike}; do echo $n 1; echo $n 0; done | xargs -P 4 -L 1 bash -c 'one $0 $1'
