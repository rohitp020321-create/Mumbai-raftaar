# Building the realistic look

These scripts make every file in `real/`. The game itself needs none of this: it only reads the finished files. Run a script again only to change a shape or a picture.

## Once

```sh
python3 -m venv tools/real/work/py && . tools/real/work/py/bin/activate
pip install numpy scipy numba scikit-image opencv-python-headless pillow trimesh embreex fonttools brotli bpy
npm install --prefix tools/real --no-save meshoptimizer
```

The photographs come from two npm packages. Download and unpack them as data; nothing in them is run.

```sh
cd tools/real/work && mkdir -p pictures/mavrodiev pictures/enviropacks
npm pack com.mavrodiev.asset-library@1.4.0 aframe-enviropacks@0.10.0
tar -xzf com.mavrodiev.asset-library-1.4.0.tgz -C pictures/mavrodiev
tar -xzf aframe-enviropacks-0.10.0.tgz -C pictures/enviropacks
```

`tools/real/work/` is ignored by git. Set `WORK` to keep it somewhere else.

## Cars (`cars/`)

| To change | Edit | Then run |
| --- | --- | --- |
| The Bijli V12 | `bijli.py` (shape), `make_bijli.py` (panel gaps, lamps, cabin) | `sh bijli.sh`, about 2 minutes |
| The other cars you can drive, and the police jeep | `heroes.py` | `bash heroes.sh [out] [names]`, about 2 minutes |
| The bikes, their riders and the police bike | `bikes.py` | `bash bikes.sh [out] [names]`, half a minute |
| Hatchback, sedan, taxi, SUV, town buses, police kit | `ordinary.py` | `bash traffic.sh`, half a minute |
| Auto, tempo, lorry, tanker, container lorry, State Transport bus | `goods.py` | `bash traffic.sh` |

The scripts need `WORK` set to a scratch folder. Every car and bike has a full model (`<name>.bin`, for the player) and a simple one (`<name>-lite.bin`, for rivals and older phones); the police come in the simple one only, so drop the full `police.bin` and `copbike.bin` after a build. Traffic is one file per kind (`t-<kind>.bin`), each with a near and a far version.

`clay.py` turns a formula into a smooth body, `carkit.py` has the building tools, `wheels.py` the wheels, `export.py` packs a car into one small file with its soft shade baked in, and `look.py` renders a quick picture of it.

## Road and city (`scene/`)

Run from inside `scene/`; each one takes the output folder, normally `../../../real`.

| Script | Makes |
| --- | --- |
| `sky.py evening <out>`, `sky.py day <out>` | the sky picture, its brightness map and its soft light |
| `ground.py <out>` | asphalt, wear, paving, plaster, sand, planting beds |
| `windows.py <out> 20` | windows, doors and shopfronts, by day and with the lights on |
| `city.py <out>` | the buildings (run `windows.py` first) |
| `leaf.py <out>/leaf.webp` | palm fronds, bushes and leaves |
| `street.py <out>/street.bin` | palms, trees, people, tetrapods, boats, stalls |

After any change to the game's own files run `npm run stamp`. The files in `real/` are not stamped: nobody downloads them unless they open the new look.
