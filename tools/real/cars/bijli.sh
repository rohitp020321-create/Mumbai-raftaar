# the Bijli V12: full and simple versions, then one file each. bijli.sh [out folder]
cd "$(dirname "$0")"; export NUMBA_NUM_THREADS=1; O="${1:-../../../real}"
python -W ignore make_bijli.py .006 20000 bijli & python -W ignore make_bijli.py .012 6500 bijli1 & wait
python -W ignore export.py bijli "$O/bijli.bin"
python -W ignore export.py bijli1 "$O/bijli-lite.bin" '{"paint":3400,"gloss":500,"panel":400,"pocket":300,"trim":800,"lens":240,"gap":360,"carbon":1100,"tail":420,"dark":140,"chrome":620,"white":90,"drl":180,"seat":240,"tyre":420,"rim":160,"rimdark":420,"disc":150,"caliper":90,"glass":500,"helmet":100}'
