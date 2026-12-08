import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import GUI from 'lil-gui';

// ─── Scene ────────────────────────────────────────────────────────────────────
const scene = new THREE.Scene();
scene.background = new THREE.Color('#0d0d14');

const camera = new THREE.PerspectiveCamera(55, window.innerWidth / window.innerHeight, 0.1, 100);
camera.position.set(0, 7, 12);

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(window.devicePixelRatio);
document.body.appendChild(renderer.domElement);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.05;

scene.add(new THREE.GridHelper(16, 16, 0x1e2233, 0x161624));
scene.add(new THREE.AxesHelper(3));

// ─── Parametric surface ───────────────────────────────────────────────────────
const SEGS  = 70;
const SCALE = 7;
const vertCount = (SEGS + 1) * (SEGS + 1);

const positions = new Float32Array(vertCount * 3);
const colors    = new Float32Array(vertCount * 3);
const tmpColor  = new THREE.Color();

// Build index buffer once — it never changes
const indices = [];
for (let iz = 0; iz < SEGS; iz++) {
    for (let ix = 0; ix < SEGS; ix++) {
        const a = iz * (SEGS + 1) + ix;
        const b = a + 1, c = a + SEGS + 1, d = c + 1;
        indices.push(a, c, b, b, c, d);
    }
}

const geo = new THREE.BufferGeometry();
geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
geo.setAttribute('color',    new THREE.BufferAttribute(colors,    3));
geo.setIndex(indices);

const mat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    side: THREE.DoubleSide,
    roughness: 0.5,
});
const surface = new THREE.Mesh(geo, mat);
scene.add(surface);

const wireMat = new THREE.MeshBasicMaterial({ color: 0xffffff, wireframe: true, transparent: true, opacity: 0.06 });
const wire    = new THREE.Mesh(geo, wireMat);
scene.add(wire);

// ─── All tweakable parameters live in one plain object ────────────────────────
// lil-gui reads property types: number → slider, bool → checkbox,
// string → text field, function → button, array/object → dropdown.
const params = {
    // Surface shape
    amplitude:  2.5,
    frequency:  2.5,
    // Animation
    animate:    true,
    speed:      0.4,
    // Render
    wireframe:  false,
    colorMode:  'height',   // 'height' | 'radial' | 'flat'
    flatColor:  '#a78bfa',
    // Light
    lightColor: '#ffffff',
    intensity:  1.8,
    // Actions
    snapshot() { params.animate = false; gui.controllers.forEach(c => c.updateDisplay()); },
    reset() {
        params.amplitude = 2.5; params.frequency = 2.5; params.speed = 0.4;
        gui.controllersRecursive().forEach(c => c.updateDisplay());
        rebuildSurface(0);
    },
};

// ─── Lights ───────────────────────────────────────────────────────────────────
scene.add(new THREE.AmbientLight(0xffffff, 0.4));
const dirLight = new THREE.DirectionalLight(params.lightColor, params.intensity);
dirLight.position.set(5, 10, 5);
scene.add(dirLight);

// ─── Surface update ───────────────────────────────────────────────────────────
// Modify the position/color buffer IN PLACE — no geometry rebuild needed.
// After changes, set needsUpdate = true to re-upload to the GPU.
function rebuildSurface(time = 0) {
    const { amplitude, frequency } = params;
    const posArr = geo.attributes.position.array;
    const colArr = geo.attributes.color.array;
    let vi = 0, ci = 0;

    for (let iz = 0; iz <= SEGS; iz++) {
        for (let ix = 0; ix <= SEGS; ix++) {
            const x = (ix / SEGS - 0.5) * SCALE;
            const z = (iz / SEGS - 0.5) * SCALE;
            const r = Math.sqrt(x * x + z * z);
            const phase = r * frequency - time;
            const y = r < 0.0001 ? amplitude : (Math.sin(phase) / (r * frequency)) * amplitude;

            posArr[vi]     = x;
            posArr[vi + 1] = y;
            posArr[vi + 2] = z;
            vi += 3;

            // color by selected mode
            const t = (y / amplitude) * 0.5 + 0.5; // normalize to [0,1]
            if (params.colorMode === 'height') {
                tmpColor.setHSL(0.65 - t * 0.55, 1.0, 0.4 + t * 0.2);
            } else if (params.colorMode === 'radial') {
                tmpColor.setHSL((r / (SCALE * 0.6)) % 1, 0.9, 0.5);
            } else {
                tmpColor.set(params.flatColor);
            }
            colArr[ci++] = tmpColor.r;
            colArr[ci++] = tmpColor.g;
            colArr[ci++] = tmpColor.b;
        }
    }

    geo.attributes.position.needsUpdate = true; // tells Three.js to re-upload
    geo.attributes.color.needsUpdate    = true;
    geo.computeVertexNormals();
}

// ─── GUI ──────────────────────────────────────────────────────────────────────
const gui = new GUI({ title: 'Surface Controls' });

// Folder: group related controls
const shapeFolder = gui.addFolder('Shape');
shapeFolder.add(params, 'amplitude', 0.5, 5,   0.01).name('Amplitude').onChange(() => rebuildSurface(clock.getElapsedTime() * params.speed));
shapeFolder.add(params, 'frequency', 0.5, 6,   0.01).name('Frequency').onChange(() => rebuildSurface(clock.getElapsedTime() * params.speed));

const animFolder = gui.addFolder('Animation');
animFolder.add(params, 'animate').name('Play');              // boolean → checkbox
animFolder.add(params, 'speed',  0.05, 2, 0.01).name('Speed');
animFolder.add(params, 'snapshot').name('Pause (snapshot)'); // function → button

const renderFolder = gui.addFolder('Render');
renderFolder.add(params, 'wireframe').name('Wireframe').onChange(v => { wire.material.opacity = v ? 0.18 : 0.06; });
renderFolder.add(params, 'colorMode', ['height', 'radial', 'flat']).name('Color mode'); // array → dropdown
renderFolder.addColor(params, 'flatColor').name('Flat color');   // addColor → color picker

const lightFolder = gui.addFolder('Light');
lightFolder.addColor(params, 'lightColor').name('Color').onChange(v => dirLight.color.set(v));
lightFolder.add(params, 'intensity', 0, 4, 0.05).name('Intensity').onChange(v => { dirLight.intensity = v; });
lightFolder.close();

gui.add(params, 'reset').name('↺ Reset all');

// ─── Animate ──────────────────────────────────────────────────────────────────
const clock = new THREE.Clock();
rebuildSurface(0);

function animate() {
    requestAnimationFrame(animate);
    controls.update();
    if (params.animate) rebuildSurface(clock.getElapsedTime() * params.speed);
    renderer.render(scene, camera);
}
animate();

window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
});
