// A building between the camera and the player turns to a light veil. The screen keeps four samples per pixel to smooth
// its edges; a veiled wall fills only some of them (alpha to coverage), so it looks like thin glass: no dots, no sorting,
// and only its nearest surface shows. Trees and bamboo thin out the same way in a round patch between the camera and
// the player, so you see yourself through any grove. Without those samples an even grid of pixels is left out instead. The materials
// are ready from the start and only read numbers, so a building fades without loading or rebuilding anything.
import { THREE, toonVC } from './models.js';
import { cover } from '../game/camera.js';

const MAX = 3; // buildings that can be fading at once
const vecs = () => ({ value: Array.from({ length: MAX }, () => new THREE.Vector4()) });
const U = { veilAt: vecs(), veilSize: vecs(), veilWall: vecs(), veilSide: vecs(), veilBody: { value: new Array(MAX).fill(0) }, veilDots: { value: false }, seeAt: { value: new THREE.Vector4() } }; // seeAt: the player's middle, and 1 when the camera follows them
export const veilOn = (gl) => { U.veilDots.value = gl.getParameter(gl.SAMPLES) < 4; };
function patch(sh) {
  Object.assign(sh.uniforms, U);
  sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vAt;').replace('#include <project_vertex>', '#include <project_vertex>\nvAt = (modelMatrix *\n#ifdef USE_INSTANCING\ninstanceMatrix *\n#endif\nvec4(transformed, 1.)).xyz;');
  sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vAt; uniform vec4 veilAt[${MAX}], veilSize[${MAX}], veilWall[${MAX}], veilSide[${MAX}]; uniform float veilBody[${MAX}]; uniform bool veilDots; uniform vec4 seeAt;
float veil() { // how much of this spot is gone
#ifdef VEIL_LEAF
  vec3 a = vAt - cameraPosition, b = seeAt.xyz - cameraPosition; float t = dot(a, b) / dot(b, b), r = .15 + 1.5 * t;
  return t < 0. || t > .94 ? 0. : seeAt.w * (gl_FrontFacing ? .8 : 1.) * (1. - smoothstep(.6 * r, r, length(a - b * t)));
#else
  float k = 0.;
  for (int i = 0; i < ${MAX}; i++) {
    vec2 d = vAt.xz - veilAt[i].xy, q = vec2(d.x * veilAt[i].z - d.y * veilAt[i].w, d.x * veilAt[i].w + d.y * veilAt[i].z);
    if (abs(q.x) > veilSize[i].x || abs(q.y) > veilSize[i].y || vAt.y < veilSize[i].z) continue;
#ifdef VEIL_ROOF
    k = max(k, veilSize[i].w);
#else
    vec4 s = veilSide[i] * step(veilWall[i], vec4(q.x, -q.x, q.y, -q.y));
    k = max(k, max(veilBody[i], max(max(s.x, s.y), max(s.z, s.w))));
#endif
  }
  return k;
#endif
}`).replace('void main() {', `void main() {
  float gone = veil();
  if (veilDots ? gone > .01 : gone > .99) {
    ivec2 p = ivec2(gl_FragCoord.xy) & 3;
    int b[16] = int[16](0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5);
    if ((float(b[p.x + p.y * 4]) + .5) / 16. < gone) discard;
  }`).replace('#include <dithering_fragment>', '#include <dithering_fragment>\nif (!veilDots) gl_FragColor.a *= 1. - gone;');
}
const made = new Map();
// the alpha only picks samples, it is never written to the screen
const THIN = { alphaToCoverage: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.ZeroFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor };
function veiled(mat, part) { // part: 'BODY' or 'ROOF' of a building, or 'LEAF'
  if (mat.userData.veil) return mat;
  const key = mat.uuid + part;
  if (!made.has(key)) {
    const m = Object.assign(mat.clone(), THIN, { onBeforeCompile: patch, customProgramCacheKey: () => 'veil' });
    m.defines = { ...m.defines, ['VEIL_' + part]: '' }; m.userData.veil = part; made.set(key, m);
  }
  return made.get(key);
}
export const veiledVC = (part) => veiled(toonVC(), part); // for the merged pieces
function dress(o, part, roof) {
  if (o === roof) part = 'ROOF';
  if (o.isMesh) o.material = Array.isArray(o.material) ? o.material.map((m) => veiled(m, part)) : veiled(o.material, part);
  for (const c of o.children) dress(c, part, roof);
}
// Everything of this building can fade from now on; what hangs under its roof node goes with the roof.
export const veilable = (building, roof) => dress(building, 'BODY', roof);
export const seeThrough = (tree) => { dress(tree, 'LEAF'); return tree; };
// veils: what camera.js keeps, Map(prop -> how far each of its parts is gone); at: the player, or nothing in first person
export function setVeils(veils, at) {
  if (at) U.seeAt.value.set(at.x, at.y + 0.9, at.z, 1); else U.seeAt.value.w = 0;
  const list = [...veils].sort((a, b) => b[1].roof - a[1].roof);
  for (let i = 0; i < MAX; i++) {
    const [P, v] = list[i] || [];
    if (!P) { U.veilSize.value[i].set(0, 0, 0, 0); continue; }
    const b = cover(P);
    U.veilAt.value[i].set(b.x, b.z, b.c, b.s); U.veilSize.value[i].set(b.hx, b.hz, b.y, v.roof); U.veilWall.value[i].set(b.w, b.w, b.front, b.back);
    U.veilSide.value[i].set(v.right, v.left, v.front, v.back); U.veilBody.value[i] = v.body;
  }
}
