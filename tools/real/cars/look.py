"""Quick pictures of a clay model with Cycles: python look.py parts.npz out.png [views] [w h spp]"""
import sys, bpy, numpy as np, math, time
import os; WORK = os.path.abspath(os.environ.get('WORK') or os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'work'))
MATS = {
 'hood': dict(c=(.72, .42, .02), m=0, r=.7, coat=0), 'tarpb': dict(c=(.03, .14, .42), m=0, r=.45, coat=0), 'wood': dict(c=(.22, .13, .07), m=0, r=.8, coat=0), 'sack': dict(c=(.45, .36, .22), m=0, r=.9, coat=0), 'caliper2': dict(c=(.5, .01, .01), m=0, r=.5, coat=0), 'art': dict(c=(.6, .35, .05), m=0, r=.5, coat=0), 'brand': dict(c=(.7, .7, .7), m=0, r=.5, coat=0), 'jacket': dict(c=(.05, .06, .08), m=0, r=.7, coat=0), 'jacket2': dict(c=(.015, .017, .02), m=0, r=.6, coat=0), 'band': dict(c=(.52, .012, .010), m=0, r=.6, coat=0), 'reflect': dict(c=(.7, .7, .7), m=.3, r=.4, coat=0), 'denim': dict(c=(.035, .055, .10), m=0, r=.9, coat=0), 'boot': dict(c=(.02, .014, .010), m=0, r=.45, coat=.3), 'visor': dict(c=(.01, .012, .016), m=0, r=.05, coat=1, cr=.02), 'alu': dict(c=(.42, .43, .45), m=.9, r=.38, coat=0), 'blued': dict(c=(.30, .24, .28), m=1, r=.25, coat=0), 'spring': dict(c=(.5, .5, .5), m=1, r=.25, coat=0), 'dial': dict(c=(.02, .03, .03), m=0, r=.2, coat=1), 'sign1': dict(c=(.6, .6, .6), m=0, r=.3, coat=1), 'navy': dict(c=(.01, .03, .2), m=0, r=.3, coat=1), 'beacon': dict(c=(.5, .5, .9), m=0, r=.2, coat=1), 'tarp': dict(c=(.62, .40, .05), m=0, r=.9, coat=0), 'leather': dict(c=(.16, .055, .018), m=0, r=.5, coat=.2), 'case': dict(c=(.02, .06, .10), m=0, r=.35, coat=.4), 'canvas': dict(c=(.17, .15, .07), m=0, r=.9, coat=0), 'ivory': dict(c=(.62, .55, .40), m=0, r=.35, coat=.5), 'amber': dict(c=(.75, .22, .01), m=0, r=.15, coat=1, e=(1, .35, .02), es=.5), 'white1': dict(c=(.72, .71, .68), m=0, r=.6, coat=0), 'glove': dict(c=(.02, .02, .02), m=0, r=.6, coat=0), 'shirt': dict(c=(.05, .07, .11), m=0, r=.8, coat=0), 'helmet': dict(c=(.75, .73, .68), m=0, r=.25, coat=1), 'lemon': dict(c=(.75, .55, .04), m=0, r=.4, coat=.3), 'chilli': dict(c=(.03, .18, .02), m=0, r=.3, coat=.5), 'marigold': dict(c=(.85, .28, .01), m=0, r=.8, coat=0), 'gold': dict(c=(.72, .44, .10), m=1, r=.25, coat=.6), 'white0': dict(c=(.7, .7, .7), m=0, r=.2, coat=1), 'skin': dict(c=(.28, .13, .07), m=0, r=.55, coat=0), 'khaki': dict(c=(.36, .25, .12), m=0, r=.85, coat=0), 'rope': dict(c=(.45, .33, .18), m=0, r=.9, coat=0), 'jerry': dict(c=(.10, .12, .05), m=0, r=.5, coat=.2), 'rubber': dict(c=(.015, .015, .016), m=0, r=.7, coat=0),
 'window': dict(c=(.010, .012, .014), m=0, r=.05, coat=1, cr=.02), 'lampf': dict(c=(.55, .57, .6), m=.7, r=.18, coat=1, cr=.02), 'panel': dict(c=(.012, .012, .013), m=0, r=.28, coat=.5), 'paint2': dict(c=(.80, .46, .02), m=0, r=.35, coat=1, cr=.05), 'steel': dict(c=(.45, .46, .48), m=.8, r=.38, coat=0), 'sign0': dict(c=(.85, .80, .62), m=0, r=.4, coat=0), 'board': dict(c=(.9, .75, .2), m=0, r=.4, coat=0), 'white0': dict(c=(.7, .7, .7), m=0, r=.1, coat=1),
 'paint': dict(c=(.52, .012, .010), m=.55, r=.30, coat=1, cr=.03), 'clay': dict(c=(.45, .45, .45), m=0, r=.45, coat=0), 'glass': dict(c=(.006, .007, .008), m=0, r=.04, coat=1, cr=.02),
 'trim': dict(c=(.012, .012, .013), m=0, r=.42, coat=0), 'carbon': dict(c=(.02, .02, .022), m=.2, r=.32, coat=.8, cr=.08), 'metal': dict(c=(.62, .62, .63), m=1, r=.22, coat=0), 'dark': dict(c=(.03, .03, .032), m=.9, r=.35, coat=.3),
 'tyre': dict(c=(.018, .018, .019), m=0, r=.72, coat=0), 'red': dict(c=(.35, .003, .002), m=0, r=.12, coat=1, e=(1, .02, .01), es=1.6), 'glow': dict(c=(1, .02, .01), m=0, r=.3, coat=0, e=(1, .03, .015), es=9),
 'white': dict(c=(.9, .9, .9), m=0, r=.3, coat=0, e=(1, .97, .9), es=7), 'chrome': dict(c=(.85, .85, .86), m=1, r=.08, coat=0), 'caliper': dict(c=(.75, .42, .01), m=0, r=.35, coat=.6, cr=.1), 'gloss': dict(c=(.006, .006, .007), m=0, r=.10, coat=1), 'pocket': dict(c=(.015, .015, .017), m=.6, r=.3, coat=.3), 'lens': dict(c=(1, 1, 1), m=0, r=.0, coat=0, tr=1), 'gap': dict(c=(.002, .002, .002), m=0, r=.8, coat=0, thin=1), 'tail': dict(c=(.45, .004, .003), m=0, r=.15, coat=1, e=(1, .018, .010), es=5), 'drl': dict(c=(1, 1, 1), m=0, r=.3, coat=0, e=(.85, .93, 1), es=10), 'mirror': dict(c=(.9, .9, .9), m=1, r=.03, coat=0), 'helmet': dict(c=(.7, .7, .68), m=0, r=.25, coat=.8), 'rim': dict(c=(.55, .55, .57), m=1, r=.20, coat=.3), 'rimdark': dict(c=(.035, .035, .038), m=.85, r=.34, coat=.4), 'disc': dict(c=(.38, .37, .36), m=1, r=.38, coat=0), 'panel': dict(c=(.008, .008, .009), m=0, r=.22, coat=1), 'plate': dict(c=(.8, .8, .78), m=0, r=.4, coat=.3), 'seat': dict(c=(.05, .045, .045), m=0, r=.7, coat=0),
}


def mat(n, clay=False):
    d = MATS.get(n, MATS['clay']) if not clay else MATS['clay']; m = bpy.data.materials.new(n); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']; i = b.inputs
    i['Base Color'].default_value = (*d['c'], 1); i['Metallic'].default_value = d['m']; i['Roughness'].default_value = d['r']; i['Coat Weight'].default_value = d['coat']; i['Coat Roughness'].default_value = d.get('cr', .05)
    if 'tr' in d: i['Transmission Weight'].default_value = 1; i['IOR'].default_value = 1.08
    if 'thin' in d:
        nt = m.node_tree; uv = nt.nodes.new('ShaderNodeUVMap'); sp = nt.nodes.new('ShaderNodeSeparateXYZ'); nt.links.new(uv.outputs[0], sp.inputs[0]); mt = nt.nodes.new('ShaderNodeMath'); mt.operation = 'COMPARE'; mt.inputs[1].default_value = .5; mt.inputs[2].default_value = .20; nt.links.new(sp.outputs[1], mt.inputs[0]); nt.links.new(mt.outputs[0], i['Alpha'])
    if 'e' in d: i['Emission Color'].default_value = (*d['e'], 1); i['Emission Strength'].default_value = d['es']
    return m


def add(name, v, t, n=None, clay=False, mname=None, uv=None):
    me = bpy.data.meshes.new(name); v = np.stack([v[:, 0], -v[:, 2], v[:, 1]], 1)      # x right, y forward, z up
    me.from_pydata(v.tolist(), [], t.tolist()) if len(v) < 2000 else fill(me, v, t); me.polygons.foreach_set('use_smooth', np.ones(len(me.polygons), bool)); me.update()
    if n is not None: me.normals_split_custom_set_from_vertices(np.stack([n[:, 0], -n[:, 2], n[:, 1]], 1).tolist())
    if uv is not None: me.uv_layers.new(name='UVMap').uv.foreach_set('vector', uv[t.ravel()].astype(np.float32).ravel())
    o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o); me.materials.append(mat(mname or name, clay)); return o


def fill(me, v, t):
    me.vertices.add(len(v)); me.vertices.foreach_set('co', v.ravel().astype(np.float32)); me.loops.add(len(t) * 3); me.loops.foreach_set('vertex_index', t.ravel().astype(np.int32))
    me.polygons.add(len(t)); me.polygons.foreach_set('loop_start', np.arange(0, len(t) * 3, 3, dtype=np.int32)); me.update(calc_edges=True)


VIEWS = {'tr1': ((5.0, 2.4, 9.0), (0, 1.2, .0), 40), 'tr2': ((-4.6, 2.0, -8.6), (0, 1.2, 0), 40), 'trs': ((11, 1.8, 0), (0, 1.5, 0), 52), 'au1': ((1.9, 1.5, 2.9), (0, .8, .0), 46), 'au2': ((-1.9, 1.4, -3.1), (0, .8, 0), 46), 'bk1': ((2.1, 1.4, 2.6), (0, .84, .0), 46), 'bk2': ((-2.1, 1.25, -2.5), (0, .84, -.05), 46), 'bk3': ((3.1, .85, 0), (0, .78, 0), 50), 'bk4': ((-3.1, .85, 0), (0, .78, 0), 50), 'bk7': ((.55, 1.75, 3.0), (0, .95, 0), 46), 'bk8': ((1.0, .75, 1.7), (0, .6, .35), 46), 'bk5': ((0, 1.45, 3.1), (0, .85, 0), 50), 'bk6': ((0, 1.1, -3.1), (0, .8, 0), 50),'busq': ((-9.5, 3.6, 12.5), (0, 1.6, .2), 50), 'busf': ((-8.5, 2.2, -12.5), (0, 1.6, -.4), 50),  # eye, aim, lens
 'rear': ((2.9, 2.0, 5.3), (0, .55, .2), 50), 'front': ((-2.9, 1.25, -5.0), (0, .5, -.25), 50), 'side': ((-9, .9, 0), (0, .58, 0), 75), 'back': ((0, 1.5, 7.4), (0, .55, 0), 60), 'nose': ((0, 1.0, -7.4), (0, .55, 0), 60), 'top': ((0.01, 9.0, .01), (0, 0, 0), 72),
 'chase': ((0, 2.55, 7.3), (0, .95, -13), 30), 'low': ((2.0, .55, 4.6), (0, .5, .6), 40), 'q': ((-3.6, 2.3, 4.6), (0, .5, .1), 50), 'tail': ((1.1, 1.15, 4.3), (0, .55, 1.7), 50), 'hips': ((-3.0, 1.0, 2.6), (0, .6, .7), 45), 'face': ((-1.5, .9, -4.6), (0, .45, -1.7), 50), 'wheel': ((1.9, .75, 1.0), (0, .36, 0), 75), 'wheelb': ((-1.3, .9, 1.5), (0, .36, 0), 75),
}


def scene(w, h, spp, hdr='kloofendal_48d_partly_cloudy_puresky_2k.hdr', turn=2.2, power=.55):
    bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.samples = spp; sc.cycles.use_denoising = True; sc.cycles.max_bounces = 5
    sc.render.resolution_x, sc.render.resolution_y = w, h; sc.view_settings.view_transform = 'AgX'; sc.render.threads_mode = 'AUTO'
    wd = bpy.data.worlds.new('w'); sc.world = wd; wd.use_nodes = True; nt = wd.node_tree; e = nt.nodes.new('ShaderNodeTexEnvironment')
    import glob; e.image = bpy.data.images.load(glob.glob(WORK + '/pictures/*/package/**/' + hdr, recursive=True)[0]); mp = nt.nodes.new('ShaderNodeMapping'); tc = nt.nodes.new('ShaderNodeTexCoord'); mp.inputs['Rotation'].default_value = (0, 0, turn)
    nt.links.new(tc.outputs['Generated'], mp.inputs[0]); nt.links.new(mp.outputs[0], e.inputs[0]); nt.links.new(e.outputs[0], nt.nodes['Background'].inputs[0]); nt.nodes['Background'].inputs[1].default_value = power
    bpy.ops.mesh.primitive_plane_add(size=60); g = bpy.context.object; m = bpy.data.materials.new('ground'); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = (.09, .09, .092, 1); b.inputs['Roughness'].default_value = .7; g.data.materials.append(m)
    return sc


def shoot(sc, view, path):
    from mathutils import Vector
    eye, aim, lens = VIEWS[view]; c = bpy.data.cameras.new('c'); c.lens = lens; o = bpy.data.objects.new('c', c); sc.collection.objects.link(o)
    E, A = Vector((eye[0], -eye[2], eye[1])), Vector((aim[0], -aim[2], aim[1])); o.location = E; o.rotation_euler = (A - E).to_track_quat('-Z', 'Y').to_euler(); sc.camera = o; sc.render.filepath = path; bpy.ops.render.render(write_still=True)


if __name__ == '__main__':
    src, out = sys.argv[1:3]; views = (sys.argv[3] if len(sys.argv) > 3 else 'rear,front,side,back').split(','); w, h, spp = [int(q) for q in (sys.argv[4:7] or (760, 400, 20))]; clay = 'clay' in sys.argv
    d = np.load(src, allow_pickle=True); sc = scene(w, h, spp)
    for k in sorted({q.split('|')[0] for q in d.files}):
        n = d[k + '|n'] if k + '|n' in d.files else None; add(k, d[k + '|v'], d[k + '|t'], n, clay, k.split('.')[0], d[k + '|u'] if k + '|u' in d.files else None)
    import io, contextlib, os
    ims = []; t0 = time.time()
    for v in views:
        p = f'{out}.{v}.tmp.png'
        fd = os.dup(1); os.dup2(os.open(os.devnull, os.O_WRONLY), 1); shoot(sc, v, p); os.dup2(fd, 1); ims.append(p)
    from PIL import Image
    c = 2 if len(ims) > 1 else 1; a = [Image.open(p).convert('RGB') for p in ims]; o = Image.new('RGB', (w * c, h * ((len(a) + c - 1) // c)))
    for i, m in enumerate(a): o.paste(m, (w * (i % c), h * (i // c)))
    o.save(out); print('pictures', round(time.time() - t0, 1), 's')
