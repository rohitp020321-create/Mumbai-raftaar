/* The finishing pass: glow round bright lights, colour grading, and ink lines for the comic look.
   Only used on phones that can afford it, or when the comic look is on. */
import * as THREE from '../vendor/three.js';

const VERT = 'varying vec2 uv0; void main(){ uv0 = uv; gl_Position = vec4(position.xy, 0., 1.); }';
const pass = (uniforms, fragmentShader) => new THREE.ShaderMaterial({ uniforms, vertexShader: VERT, fragmentShader: 'varying vec2 uv0;' + fragmentShader, depthTest: false, depthWrite: false });

export class Post {
  constructor(renderer) {
    this.r = renderer; const gl = renderer.getContext();
    this.float = !!(gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float'));
    this.scene = new THREE.Scene(); this.cam = new THREE.Camera(); this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); this.quad.frustumCulled = false; this.scene.add(this.quad);
    this.bright = pass({ t: { value: null }, px: { value: new THREE.Vector2() } }, `uniform sampler2D t; uniform vec2 px;
      void main(){ vec3 c = vec3(0.); for (int i = 0; i < 4; i++) { vec2 o = vec2(i == 0 || i == 3 ? -1. : 1., i < 2 ? -1. : 1.); vec3 s = min(texture2D(t, uv0 + o * px).rgb, vec3(4.)); float l = max(s.r, max(s.g, s.b)); c += s * smoothstep(.72, 1.5, l); } gl_FragColor = vec4(c * .25, 1.); }`);
    this.blur = pass({ t: { value: null }, d: { value: new THREE.Vector2() } }, `uniform sampler2D t; uniform vec2 d;
      void main(){ vec3 c = texture2D(t, uv0).rgb * .227; c += (texture2D(t, uv0 + d * 1.385).rgb + texture2D(t, uv0 - d * 1.385).rgb) * .316; c += (texture2D(t, uv0 + d * 3.231).rgb + texture2D(t, uv0 - d * 3.231).rgb) * .0703; gl_FragColor = vec4(c, 1.); }`);
    this.mix = pass({ t: { value: null }, b: { value: null }, z: { value: null }, px: { value: new THREE.Vector2() }, glow: { value: 0 }, look: { value: 0 }, near: { value: 0.1 }, far: { value: 1000 } }, `uniform sampler2D t, b, z; uniform vec2 px; uniform float glow, near, far; uniform int look;
      float deep(vec2 o){ float d = texture2D(z, uv0 + o * px).r; return near * far / (far - d * (far - near)); }
      vec3 hue(vec3 c, float s){ float l = dot(c, vec3(.2126, .7152, .0722)); return max(vec3(0.), mix(vec3(l), c, s)); }
      vec3 film(vec3 x){ x *= .88; return clamp(x * (2.51 * x + .03) / (x * (2.43 * x + .59) + .14), 0., 1.); }
      vec3 enc(vec3 c){ return mix(1.055 * pow(max(c, vec3(0.)), vec3(1. / 2.4)) - .055, c * 12.92, step(c, vec3(.0031308))); }
      void main(){
        vec3 c = texture2D(t, uv0).rgb; if (glow > 0.) c += texture2D(b, uv0).rgb * glow;
        float v = dot(uv0 - .5, uv0 - .5);
        if (look == 2) {
          /* flat steps of light, strong colour, ink where the depth folds or jumps */
          c = hue(c, 1.5); float l = max(.0001, dot(c, vec3(.2126, .7152, .0722))), p = pow(l, .4545) * 6.5, f = floor(p), q = (f + smoothstep(.25, .75, p - f)) / 6.5; c *= mix(1., pow(q + .03, 2.2) / l, .7);
          float w = 1.25, d = deep(vec2(0.)), e = abs(deep(vec2(w, 0.)) + deep(vec2(-w, 0.)) - 2. * d) + abs(deep(vec2(0., w)) + deep(vec2(0., -w)) - 2. * d);
          float k = smoothstep(.012, .05, e / (d * (.35 + d * .012))) * (1. - smoothstep(90., 260., d)); c = mix(c, vec3(.012, .01, .02), k * .92);
          gl_FragColor = vec4(enc(clamp(c, 0., 1.)) * (1. - v * .22), 1.);
        } else if (look == 1) { c = film(hue(c, 1.04) * 1.22); vec3 s = enc(c); s = mix(s, s * s * (3. - 2. * s), .18); gl_FragColor = vec4(s * (1. - v * .5), 1.); }
        else { float m = max(c.r, max(c.g, c.b)); c *= m > .75 ? (.75 + (m - .75) / (1. + (m - .75) * 2.2)) / m : 1.; vec3 s = enc(hue(c, 1.05)); s = mix(s, s * s * (3. - 2. * s), .14); gl_FragColor = vec4(s * (1. - v * .26), 1.); }
      }`);
  }
  size(w, h, samples, depth) {
    const k = [w, h, samples, depth].join(); if (this.key === k) return; this.free(); this.key = k; const type = this.float ? THREE.HalfFloatType : THREE.UnsignedByteType;
    this.main = new THREE.WebGLRenderTarget(w, h, { type, samples }); if (depth) this.main.depthTexture = new THREE.DepthTexture(w, h, THREE.UnsignedIntType);
    const a = Math.max(2, w >> 2), b = Math.max(2, h >> 2); this.a = new THREE.WebGLRenderTarget(a, b, { type, depthBuffer: false }); this.b = new THREE.WebGLRenderTarget(a, b, { type, depthBuffer: false });
  }
  free() { for (const k of ['main', 'a', 'b']) { if (this[k]) { this[k].depthTexture?.dispose(); this[k].dispose(); this[k] = null; } } this.key = ''; }
  run(m, to) { this.quad.material = m; this.r.setRenderTarget(to); this.r.render(this.scene, this.cam); }
  /* look: 0 normal, 1 realistic, 2 comic */
  render(scene, cam, { look, bloom, samples }) {
    const s = this.r.getDrawingBufferSize(new THREE.Vector2()); this.size(s.x, s.y, samples, look === 2);
    const auto = this.r.shadowMap.autoUpdate; this.r.setRenderTarget(this.main); this.r.render(scene, cam); this.r.shadowMap.autoUpdate = false;
    if (bloom && this.float) {
      const { a, b } = this; this.bright.uniforms.t.value = this.main.texture; this.bright.uniforms.px.value.set(1 / s.x, 1 / s.y); this.run(this.bright, a);
      for (const k of [1, 2.2]) { this.blur.uniforms.t.value = a.texture; this.blur.uniforms.d.value.set(k / a.width, 0); this.run(this.blur, b); this.blur.uniforms.t.value = b.texture; this.blur.uniforms.d.value.set(0, k / a.height); this.run(this.blur, a); }
    }
    const u = this.mix.uniforms; u.t.value = this.main.texture; u.b.value = this.a.texture; u.z.value = this.main.depthTexture || null; u.px.value.set(Math.max(1, s.y / 900) / s.x, Math.max(1, s.y / 900) / s.y); u.glow.value = bloom && this.float ? (look === 1 ? 0.75 : 0.55) : 0; u.look.value = look; u.near.value = cam.near; u.far.value = cam.far;
    this.run(this.mix, null); this.r.shadowMap.autoUpdate = auto;
  }
}
