# everyday vehicles: near and far versions, four at a time, then one file
cd "$(dirname "$0")"; export NUMBA_NUM_THREADS=1
printf '%s\n' "hatch .014 2600" "sedan .014 2600" "taxi .014 2600" "suv .014 2700" "bus .025 2000" "ddbus .025 2200" "hatch .03 420" "sedan .03 420" "taxi .03 420" "suv .03 440" "bus .05 340" "ddbus .05 560" "polkit" | xargs -P 4 -I{} sh -c 'python -W ignore ordinary.py {} 2>&1 | tail -1 | cut -c1-90'
python -W ignore export.py t_hatch,t_sedan,t_taxi,t_suv,t_bus,t_ddbus,t_polkit,t_hatch_far,t_sedan_far,t_taxi_far,t_suv_far,t_bus_far,t_ddbus_far,t_polkit_far "${1:-../../../real}/traffic.bin" 2>&1 | tail -14
