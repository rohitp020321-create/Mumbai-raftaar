"""Turns a built car into one small game file: python export.py name out.bin [budget]
   Header (JSON): groups -> parts (name, first vertex, vertices, first index, indices). Then positions + shade (u16 x4), normals (i16 x4), uv (u16 x2), indices (u16/u32)."""
import sys, json, pickle, struct, time, numpy as np
from carkit import *
import trimesh
from trimesh.ray.ray_pyembree import RayMeshIntersector

T0 = time.time()
OWN = ('bijli', 'rani', 'chhotu', 'sherpa', 'tashan', 'police'); SPIN = ('tyre', 'rim', 'rimdark', 'disc', 'caliper'); CLEAR = ('lens', 'gap', 'glass')


def weld(v, t, n, u):
    key = np.round(np.concatenate([v * 2e4, n * 300, u * 4000], 1)).astype(np.int64); _, first, inv = np.unique(key, axis=0, return_index=True, return_inverse=True); inv = inv.ravel(); t = inv[t]; t = t[(t[:, 0] != t[:, 1]) & (t[:, 1] != t[:, 2]) & (t[:, 0] != t[:, 2])]; return v[first], t, n[first], u[first]


def less(v, t, n, u, k, err=.03):
    if not k or len(t) <= k: return v, t, n, u
    o, _ = slim(v, t, np.concatenate([n, u], 1), k, err, [.25] * 3 + [.5] * 2); v, o, (n, u) = compact(v, o, (n, u)); return v, o, n, u


rng = np.random.default_rng(5); N = 160; a = (np.arange(N) + .5) / N; ph = np.pi * (1 + 5 ** .5) * np.arange(N); HEMI = np.stack([np.sqrt(a) * np.cos(ph), np.sqrt(a) * np.sin(ph), np.sqrt(1 - a)], 1)
def shade(v, n, caster, ground=True, far=1.0, lift=.003):
    """How open to the sky each point is, 0..1. lift: start this far out, so posters stuck on a bus do not darken the panel behind them."""
    up = np.where(np.abs(n[:, :1]) < .9, [[1., 0, 0]], [[0, 1., 0]]); s = np.cross(n, up); s /= np.maximum(np.linalg.norm(s, axis=1, keepdims=True), 1e-9); b = np.cross(n, s); o = np.zeros(len(v)); R = RayMeshIntersector(caster)
    for i in range(0, len(v), 4000):
        p, q = v[i:i + 4000], slice(i, i + 4000); D = (s[q][:, None] * HEMI[None, :, :1] + b[q][:, None] * HEMI[None, :, 1:2] + n[q][:, None] * HEMI[None, :, 2:]).reshape(-1, 3); P = np.repeat(p + n[q] * lift, N, 0)
        hit, ray = R.intersects_location(P, D, multiple_hits=False)[:2]; l = np.full(len(P), 9.); l[ray] = np.linalg.norm(hit - P[ray], axis=1); occ = np.clip(1 - l / far, 0, 1) ** .6
        if ground: g = np.where(D[:, 1] < -1e-3, P[:, 1] / np.maximum(-D[:, 1], 1e-3), 9.); occ = np.maximum(occ, .75 * np.clip(1 - g / .9, 0, 1))
        o[q] = 1 - occ.reshape(-1, N).mean(1)
    return o


def pack(name, budget):
    d = np.load(WORK + f'/{name}.npz', allow_pickle=True); whole = {k.split('|')[0]: [d[k.split('|')[0] + '|' + q] for q in 'vtnu'] for k in d.files}; W = pickle.load(open(WORK + f'/{name}.wheels', 'rb'))
    groups = {'body': {k: q for k, q in whole.items() if k not in SPIN}}; cast = [trimesh.Trimesh(q[0], q[1], process=False) for k, q in whole.items() if k not in CLEAR]; cast = trimesh.util.concatenate(cast)
    pos, nor, uvs, idx, head, nv, ni = [], [], [], [], {'groups': {}, 'wheels': []}, 0, 0
    for nm, (spin, still, w, z, *x) in W.items():
        head['wheels'].append(dict(name=nm, w=w, z=z, **({'x': round(x[0], 4)} if x else {}))); k = Kit(); k.m = spin; groups[nm] = {m: list(k.one(m)) for m in spin}; k = Kit(); k.m = still; groups[nm + '-still'] = {m: list(k.one(m)) for m in still}
    lo, hi = (np.array([-1.2, -.5, -2.6]), np.array([1.2, 1.6 if name.startswith('bijli') else 2.7, 2.6])) if name.rstrip('1') in OWN else (np.array([-1.6, -.6, -5.8]), np.array([1.6, 4.8, 5.8])); head['lo'], head['hi'] = lo.tolist(), hi.tolist()
    for g, ps in groups.items():
        if not ps: continue
        head['groups'][g] = []; alone = None
        if g != 'body': alone = trimesh.util.concatenate([trimesh.Trimesh(q[0], q[1], process=False) for q in ps.values()])
        for m, q in sorted(ps.items()):
            m = m.removesuffix('.b'); v, t, n, u = weld(*less(*weld(*q), budget.get(m, budget.get('*')))); s = shade(v, n, cast if g == 'body' else alone, g == 'body', 1.0 if g == 'body' else .25, .022 if 'bus' in name and g == 'body' else .003)
            if m in CLEAR: s = np.full(len(v), 1.)
            p = np.clip((v - lo) / (hi - lo), 0, 1); pos.append(np.concatenate([p, s[:, None]], 1)); nor.append(n); uvs.append(u); idx.append(t); head['groups'][g].append([m, nv, len(v), ni, len(t) * 3]); nv += len(v); ni += len(t) * 3
    return finish_(name, head, pos, nor, uvs, idx, nv, ni)


def finish_(name, head, pos, nor, uvs, idx, nv, ni):
    P = (np.concatenate(pos) * 65535 + .5).astype('<u2'); N_ = np.concatenate(nor); N_ /= np.maximum(np.linalg.norm(N_, axis=1, keepdims=True), 1e-9); N_ = np.concatenate([np.round(N_ * 32767), np.zeros((len(N_), 1))], 1).astype('<i2'); U = (np.clip(np.concatenate(uvs), 0, 1) * 65535 + .5).astype('<u2')
    big = max(q[2] for ps in head['groups'].values() for q in ps) > 65535; X = np.concatenate([q.ravel() for q in idx]).astype('<u4' if big else '<u2'); head.update(vertices=nv, indices=ni, wide=bool(big))

    j = json.dumps(head, separators=(',', ':')).encode(); j += b' ' * (-len(j) % 4); print(name, nv, 'vertices', ni // 3, 'triangles', {g: {q[0]: q[4] // 3 for q in ps} for g, ps in head['groups'].items()} if '-v' in sys.argv else '', flush=True); return struct.pack('<I', len(j)) + j + P.tobytes() + N_.tobytes() + U.tobytes() + X.tobytes()


def bike(name, budget):
    """A bike comes in groups that move on their own: body, steer, front, rear, rider, head, each around its own middle."""
    d = pickle.load(open(WORK + f'/{name}.parts', 'rb')); G = d['groups']; lo, hi = np.array([-.75, -.45, -1.3]), np.array([.75, 1.95, 1.3]); head = dict(groups={}, wheels=[], lo=lo.tolist(), hi=hi.tolist(), bike=dict(at={g: [round(float(q), 4) for q in at] for g, (_, at) in G.items()}, axis=[round(float(q), 5) for q in d['axis']], tail=d['tail'])); cast = trimesh.util.concatenate([trimesh.Trimesh(q[0] + at, q[1], process=False) for g, (ps, at) in G.items() for m, q in ps.items() if m not in CLEAR]); pos, nor, uvs, idx, nv, ni = [], [], [], [], 0, 0
    for g, (ps, at) in G.items():
        head['groups'][g] = []; spin = g in ('front', 'rear'); alone = trimesh.util.concatenate([trimesh.Trimesh(q[0], q[1], process=False) for q in ps.values()]) if spin else None
        for m, q in sorted(ps.items()):
            v, t, n, u = weld(*less(*weld(*q), budget.get(f'{g}.{m}', budget.get(m, budget.get('*'))), .03 if budget.get('*', 9e9) > 2000 else .12)); s = shade(v, n, alone, False, .25) if spin else shade(v + np.array(at), n, cast, True, .8)
            if m in CLEAR: s = np.full(len(v), 1.)
            pos.append(np.concatenate([np.clip((v - lo) / (hi - lo), 0, 1), s[:, None]], 1)); nor.append(n); uvs.append(u); idx.append(t); head['groups'][g].append([m, nv, len(v), ni, len(t) * 3]); nv += len(v); ni += len(t) * 3
    return finish_(name, head, pos, nor, uvs, idx, nv, ni)


def job(a): return pack(*a)


if __name__ == '__main__':
    import os
    names, out = sys.argv[1].split(','), sys.argv[2]; budget = json.loads(sys.argv[3]) if len(sys.argv) > 3 and sys.argv[3][0] == '{' else {}
    if os.path.exists(WORK + f'/{names[0]}.parts'): b = bike(names[0], budget)
    elif len(names) == 1: b = pack(names[0], budget)
    else: # a small index first, then each vehicle's own file
        from multiprocessing import Pool
        with Pool(4) as p: parts = p.map(job, [(n, budget) for n in names], chunksize=1)
        ix, o = {}, 0
        for n, q in zip(names, parts): q += b'\0' * (-len(q) % 4); ix[n.removeprefix('t_')] = [o, len(q)]; o += len(q)
        j = json.dumps(ix, separators=(',', ':')).encode(); j += b' ' * (-len(j) % 4); b = struct.pack('<I', len(j)) + j + b''.join(q + b'\0' * (-len(q) % 4) for q in parts)
    open(out, 'wb').write(b); print(out, len(b) // 1024, 'KB', round(time.time() - T0, 1), 's')
