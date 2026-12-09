import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { EffectComposer }  from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass }      from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutlinePass }     from 'three/addons/postprocessing/OutlinePass.js';
import { OutputPass }      from 'three/addons/postprocessing/OutputPass.js';
import GUI from 'lil-gui';

// ─── Renderer ─────────────────────────────────────────────────────────────────
// When using EffectComposer, the renderer's built-in MSAA doesn't apply to
// post-processed output. Use a plain renderer and handle AA in the pass chain.
const renderer = new THREE.WebGLRenderer();
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.toneMapping = THREE.ReinhardToneMapping;   // used by OutputPass
renderer.toneMappingExposure = 1.2;
document.body.appendChild(renderer.domElement);

// ─── Scene ────────────────────────────────────────────────────────────────────
const scene = new THREE.Scene();
scene.background = new THREE.Color('#030308');

const camera = new THREE.PerspectiveCamera(55, window.innerWidth / window.innerHeight, 0.1, 100);
camera.position.set(0, 3, 10);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.05;

scene.add(new THREE.AmbientLight(0xffffff, 0.15));
const sun = new THREE.DirectionalLight(0xffffff, 1);
sun.position.set(5, 8, 5);
scene.add(sun);

// ─── Objects ─────────────────────────────────────────────────────────────────
// emissiveIntensity > 1 pushes luminance past UnrealBloomPass's threshold.
// Objects without emissive won't bloom — the threshold is the key parameter.

const meshes = [
    { geo: new THREE.SphereGeometry(0.8, 32, 32),          color: 0x0033ff, emissive: 0x0033ff, ei: 3 },
    { geo: new THREE.TorusGeometry(0.7, 0.28, 16, 60),     color: 0x8800ff, emissive: 0x8800ff, ei: 3 },
    { geo: new THREE.OctahedronGeometry(0.9),               color: 0x00ffcc, emissive: 0x00ffcc, ei: 2.5 },
    { geo: new THREE.BoxGeometry(1.1, 1.1, 1.1),           color: 0xff4400, emissive: 0xff4400, ei: 2.5 },
    { geo: new THREE.TorusKnotGeometry(0.55, 0.2, 100, 16), color: 0xffcc00, emissive: 0xffcc00, ei: 2 },
    { geo: new THREE.IcosahedronGeometry(0.75),             color: 0xffffff, emissive: 0xffffff, ei: 0.4 },  // dim — barely blooms
].map(({ geo, color, emissive, ei }, i) => {
    const mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({
        color,
        emissive,
        emissiveIntensity: ei,
        roughness: 0.4,
        metalness: 0.3,
    }));
    const angle = (i / 6) * Math.PI * 2;
    mesh.position.set(Math.cos(angle) * 3.5, 0, Math.sin(angle) * 3.5);
    scene.add(mesh);
    return mesh;
});

// ─── EffectComposer pipeline ──────────────────────────────────────────────────
//
//   RenderPass       — renders scene → internal render target
//       ↓
//   UnrealBloomPass  — extracts bright pixels, blurs and adds glow
//       ↓
//   OutlinePass      — draws edge outlines around selectedObjects
//       ↓
//   OutputPass       — tone mapping + sRGB conversion → screen
//
const size = new THREE.Vector2(window.innerWidth, window.innerHeight);

const composer = new EffectComposer(renderer);

composer.addPass(new RenderPass(scene, camera));

const bloomPass = new UnrealBloomPass(
    size,
    1.5,    // strength  — bloom brightness multiplier
    0.5,    // radius    — spread of the blur
    0.6     // threshold — luminance cutoff (0 = everything blooms, 1 = nothing)
);
composer.addPass(bloomPass);

const outlinePass = new OutlinePass(size, scene, camera);
outlinePass.edgeStrength   = 4;
outlinePass.edgeGlow       = 0.5;
outlinePass.edgeThickness  = 1;
outlinePass.visibleEdgeColor.set('#ffffff');
outlinePass.hiddenEdgeColor.set('#333333');
composer.addPass(outlinePass);

composer.addPass(new OutputPass());   // must be last — converts to sRGB

// ─── Raycasting → outline ─────────────────────────────────────────────────────
const raycaster = new THREE.Raycaster();
const mouse     = new THREE.Vector2();

window.addEventListener('mousemove', e => {
    mouse.x =  (e.clientX / window.innerWidth)  * 2 - 1;
    mouse.y = -(e.clientY / window.innerHeight) * 2 + 1;
});

// ─── GUI ──────────────────────────────────────────────────────────────────────
const params = {
    bloomStrength:  1.5,
    bloomRadius:    0.5,
    bloomThreshold: 0.6,
    exposure:       1.2,
    enabled:        true,
};

const gui = new GUI({ title: 'Post-processing' });

const bloomFolder = gui.addFolder('Bloom');
bloomFolder.add(params, 'bloomStrength',  0, 3,   0.01).name('Strength') .onChange(v => { bloomPass.strength   = v; });
bloomFolder.add(params, 'bloomRadius',    0, 1,   0.01).name('Radius')   .onChange(v => { bloomPass.radius     = v; });
bloomFolder.add(params, 'bloomThreshold',0, 1,   0.01).name('Threshold').onChange(v => { bloomPass.threshold   = v; });
bloomFolder.add(params, 'exposure',       0, 3,   0.01).name('Exposure') .onChange(v => { renderer.toneMappingExposure = v; });
gui.add(params, 'enabled').name('Post-FX on').onChange(v => {
    // switch between composer and plain renderer to see the difference
});

// ─── Animate ──────────────────────────────────────────────────────────────────
function animate() {
    requestAnimationFrame(animate);
    controls.update();

    // Rotate meshes slowly
    meshes.forEach((m, i) => { m.rotation.y += 0.005 + i * 0.001; });

    // Update outline based on hovered object
    raycaster.setFromCamera(mouse, camera);
    const hits = raycaster.intersectObjects(meshes);
    outlinePass.selectedObjects = hits.length > 0 ? [hits[0].object] : [];

    // composer.render() replaces renderer.render() — it runs all passes in order
    if (params.enabled) {
        composer.render();
    } else {
        renderer.render(scene, camera);
    }
}
animate();

window.addEventListener('resize', () => {
    const w = window.innerWidth, h = window.innerHeight;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
    composer.setSize(w, h);           // composer has its own internal render targets
    bloomPass.resolution.set(w, h);
});
