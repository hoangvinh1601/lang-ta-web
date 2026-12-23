// A building between the camera and the player turns to a light veil. The screen keeps four samples per pixel to smooth
// its edges; a veiled wall fills only some of them (alpha to coverage), so it looks like thin glass: no dots, no sorting,
// and only its nearest surface shows. A tree, a bamboo clump or a signboard goes the same way, whole: every point of it knows
// where its tree stands and reads one number for all of it. Without those samples an even grid of pixels is left out instead. The materials
// are ready from the start and only read numbers, so a building fades without loading or rebuilding anything.
import { THREE, toonVC } from './models.js';
import { cover, TREES } from '../game/camera.js';

const MAX = 3, THINS = 6; // buildings, and trees, that can be fading at once
const vecs = (n = MAX) => ({ value: Array.from({ length: n }, () => new THREE.Vector4()) });
const U = { veilAt: vecs(), veilSize: vecs(), veilWall: vecs(), veilSide: vecs(), veilBody: { value: new Array(MAX).fill(0) }, veilDots: { value: false }, thinAt: vecs(THINS) }; // thinAt: where a fading tree stands (x, z) and how far it is gone
export const veilOn = (gl) => { U.veilDots.value = gl.getParameter(gl.SAMPLES) < 4; };
function patch(sh) {
  Object.assign(sh.uniforms, U);
  sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>
varying vec3 vAt;
#ifdef VEIL_LEAF
attribute vec3 tree; varying float vThin; uniform vec4 thinAt[${THINS}]; // tree: x, z and 1 once it is merged or drawn many times; before that its own place
#endif`).replace('#include <project_vertex>', '#include <project_vertex>\nvAt = (modelMatrix *\n#ifdef USE_INSTANCING\ninstanceMatrix *\n#endif\nvec4(transformed, 1.)).xyz;\n#ifdef VEIL_LEAF\nvec2 root = tree.z > .5 ? tree.xy : modelMatrix[3].xz; vThin = 0.;\nfor (int i = 0; i < ' + THINS + '; i++) if (distance(root, thinAt[i].xy) < (tree.z > .5 ? .05 : 1.3)) vThin = max(vThin, thinAt[i].z);\n#endif');
  sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vAt; uniform vec4 veilAt[${MAX}], veilSize[${MAX}], veilWall[${MAX}], veilSide[${MAX}]; uniform float veilBody[${MAX}]; uniform bool veilDots;
#ifdef VEIL_LEAF
varying float vThin;
#endif
float veil() { // how much of this spot is gone
#ifdef VEIL_LEAF
  return vThin;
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
// Everything of this tree or sign, standing at (x, z) as TREES has it, fades as one.
export const seeThrough = (tree, x, z) => { dress(tree, 'LEAF'); tree.traverse((o) => { if (o.isMesh) o.userData.tree = [x, z, 1]; }); return tree; };
// veils: what camera.js keeps, Map(prop -> how far each of its parts is gone); thin: Map(place in TREES -> how far the whole tree is gone)
export function setVeils(veils, thin) {
  const go = [...thin].sort((a, b) => b[1] - a[1]);
  U.thinAt.value.forEach((v, i) => (go[i] ? v.set(TREES[go[i][0]].x, TREES[go[i][0]].z, go[i][1], 0) : v.set(1e4, 1e4, 0, 0)));
  const list = [...veils].sort((a, b) => b[1].roof - a[1].roof);
  for (let i = 0; i < MAX; i++) {
    const [P, v] = list[i] || [];
    if (!P) { U.veilSize.value[i].set(0, 0, 0, 0); continue; }
    const b = cover(P);
    U.veilAt.value[i].set(b.x, b.z, b.c, b.s); U.veilSize.value[i].set(b.hx, b.hz, b.y, v.roof); U.veilWall.value[i].set(b.w, b.w, b.front, b.back);
    U.veilSide.value[i].set(v.right, v.left, v.front, v.back); U.veilBody.value[i] = v.body;
  }
}
