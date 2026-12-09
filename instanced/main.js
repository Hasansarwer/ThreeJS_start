import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import GUI from 'lil-gui';

const scene = new THREE.Scene();
scene.background = new THREE.Color('#080810');

const camera = new THREE.PerspectiveCamera(55, window.innerWidth / window.innerHeight, 0.1, 200);
camera.position.set(0, 12, 18);

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
document.body.appendChild(renderer.domElement);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.05;

scene.add(new THREE.AmbientLight(0xffffff, 0.4));
const sun = new THREE.DirectionalLight(0xffffff, 2);
sun.position.set(5, 12, 5);
scene.add(sun);

// ─── Parameters ───────────────────────────────────────────────────────────────
const params = {
    grid:      80,     // grid is GRID×GRID
    amplitude: 2.5,
    frequency: 2.0,
    speed:     0.6,
    animate:   true,
};

const SIZE      = 14;         // world-space extent of the grid
const MAX_GRID  = 100;
const MAX_COUNT = MAX_GRID * MAX_GRID;  // pre-allocate for the max we'll ever need

// ─── InstancedMesh ────────────────────────────────────────────────────────────
// One geometry + one material → up to MAX_COUNT transforms, all in one draw call.
// The count arg sets the MAXIMUM; iMesh.count lets you show fewer without rebuild.
const iMesh = new THREE.InstancedMesh(
    new THREE.BoxGeometry(1, 1, 1),          // unit cube — scaled per-instance
    new THREE.MeshStandardMaterial(),        // color comes from instanceColor
    MAX_COUNT
);
iMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); // hint: buffer changes every frame
scene.add(iMesh);

// ─── Per-instance update ──────────────────────────────────────────────────────
// dummy is a plain Object3D — we set its transform then read its .matrix.
// This is the standard pattern for building instance matrices.
const dummy = new THREE.Object3D();
const color  = new THREE.Color();

function updateInstances(time) {
    const G       = params.grid;
    const spacing = SIZE / G;
    const scale   = spacing * 0.78;    // cube slightly smaller than cell

    iMesh.count = G * G;               // only draw G×G instances this frame

    let idx = 0;
    for (let iz = 0; iz < G; iz++) {
        for (let ix = 0; ix < G; ix++) {
            const x = (ix / (G - 1) - 0.5) * SIZE;
            const z = (iz / (G - 1) - 0.5) * SIZE;
            const r = Math.sqrt(x * x + z * z);

            // sinc ripple — same function as the shader demo
            const y = r < 0.001
                ? params.amplitude
                : (Math.sin(r * params.frequency - time) / (r * params.frequency * 0.4)) * params.amplitude;

            // Step 1: set transform on the helper object
            dummy.position.set(x, y, z);
            dummy.scale.set(scale, scale, scale);
            dummy.updateMatrix();   // bakes position/rotation/scale → dummy.matrix

            // Step 2: write that matrix into the instanced buffer
            iMesh.setMatrixAt(idx, dummy.matrix);

            // Step 3: per-instance color (HSL based on height)
            const t = (y / params.amplitude) * 0.5 + 0.5;
            color.setHSL(0.65 - t * 0.55, 1.0, 0.45 + t * 0.15);
            iMesh.setColorAt(idx, color);

            idx++;
        }
    }

    // Step 4: flag buffers as dirty so Three.js re-uploads them to the GPU
    iMesh.instanceMatrix.needsUpdate = true;
    if (iMesh.instanceColor) iMesh.instanceColor.needsUpdate = true;
}

// ─── GUI ──────────────────────────────────────────────────────────────────────
const gui = new GUI({ title: 'InstancedMesh' });
gui.add(params, 'grid',      10, MAX_GRID, 1   ).name(`Grid (n²)`);
gui.add(params, 'amplitude',  0, 5,        0.01).name('Amplitude');
gui.add(params, 'frequency',  0.5, 6,      0.01).name('Frequency');
gui.add(params, 'speed',     -2, 2,        0.01).name('Speed');
gui.add(params, 'animate').name('Animate');

// ─── Stats ────────────────────────────────────────────────────────────────────
const elCount = document.getElementById('s-count');
const elCalls = document.getElementById('s-calls');
const elFps   = document.getElementById('s-fps');

let fpsFrames = 0, fpsLast = performance.now();

function updateStats() {
    fpsFrames++;
    const now = performance.now();
    if (now - fpsLast >= 500) {
        const fps = Math.round(fpsFrames / ((now - fpsLast) / 1000));
        elCount.textContent = (params.grid * params.grid).toLocaleString();
        elCalls.textContent = renderer.info.render.calls;   // should stay at 1 (+ grid)
        elFps.textContent   = fps;
        fpsFrames = 0;
        fpsLast   = now;
    }
}

// ─── Animate ──────────────────────────────────────────────────────────────────
const clock = new THREE.Clock();

function animate() {
    requestAnimationFrame(animate);
    controls.update();
    const t = params.animate ? clock.getElapsedTime() * params.speed : 0;
    updateInstances(t);
    renderer.render(scene, camera);
    updateStats();
}
animate();

window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
});
