import { readFileSync, writeFileSync } from 'node:fs';
import { MeshoptSimplifier as S } from 'meshoptimizer';
const [, , d, a, w, target, err] = process.argv, f = (n, T) => { const b = readFileSync(`${d}/${n}`); return new T(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)); };
await S.ready; S.useExperimentalFeatures = true;
const [r, e] = S.simplifyWithAttributes(f('t', Uint32Array), f('v', Float32Array), 3, f('a', Float32Array), +a, JSON.parse(w), f('l', Uint8Array), +target, +err, ['Permissive'].slice(1));
writeFileSync(`${d}/o`, Buffer.from(r.buffer, r.byteOffset, r.byteLength)); console.log(`${r.length / 3} error ${e.toFixed(5)}`);
