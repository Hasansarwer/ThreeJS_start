import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

const scene = new THREE.Scene();
scene.background = new THREE.Color('#0d0d14');

const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 100);
camera.position.set(7, 6, 9);

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(window.devicePixelRatio);
document.body.appendChild(renderer.domElement);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.05;

// ─── GridHelper(size, divisions, centerLineColor, gridColor) ─────────────────
scene.add(new THREE.GridHelper(16, 16, 0x334455, 0x1e2233));

// ─── AxesHelper(size) ────────────────────────────────────────────────────────
// Always: red = +X, green = +Y, blue = +Z
scene.add(new THREE.AxesHelper(5));

// ─── ArrowHelper(dir, origin, length, color, headLength, headWidth) ──────────
// dir must be a *normalized* Vector3 — it sets direction only, not magnitude.
// length is set separately as the 3rd argument.

const O = new THREE.Vector3(0, 0, 0);   // shared origin

// Vector v = (2, 3, 1)
const v = new THREE.Vector3(2, 3, 1);
scene.add(new THREE.ArrowHelper(v.clone().normalize(), O, v.length(), 0xf59e0b, 0.4, 0.25));

// Component decomposition: show how v = vx + vy + vz step by step
// Each component arrow starts where the previous one ended
const p0 = new THREE.Vector3(0, 0, 0);
const p1 = new THREE.Vector3(v.x, 0, 0);
const p2 = new THREE.Vector3(v.x, v.y, 0);

scene.add(new THREE.ArrowHelper(new THREE.Vector3(1, 0, 0), p0, v.x, 0xff4455, 0.25, 0.18)); // x
scene.add(new THREE.ArrowHelper(new THREE.Vector3(0, 1, 0), p1, v.y, 0xff4455, 0.25, 0.18)); // y
scene.add(new THREE.ArrowHelper(new THREE.Vector3(0, 0, 1), p2, v.z, 0xff4455, 0.25, 0.18)); // z

// Dashed "shadow" lines showing projections onto the grid
const dashedMat = new THREE.LineDashedMaterial({ color: 0x444466, dashSize: 0.15, gapSize: 0.1 });

function dashedLine(from, to) {
    const geo = new THREE.BufferGeometry().setFromPoints([from, to]);
    const line = new THREE.Line(geo, dashedMat);
    line.computeLineDistances(); // required for dashes to work
    scene.add(line);
}
dashedLine(new THREE.Vector3(v.x, 0,    0   ), new THREE.Vector3(v.x, v.y, 0   ));
dashedLine(new THREE.Vector3(0,   0,    v.z ), new THREE.Vector3(v.x, 0,   v.z ));
dashedLine(new THREE.Vector3(v.x, 0,    v.z ), new THREE.Vector3(v.x, v.y, v.z ));
dashedLine(new THREE.Vector3(v.x, v.y,  0   ), v);

// ─── BoxHelper(object, color) ────────────────────────────────────────────────
// Draws the axis-aligned bounding box of any Object3D.
// Call boxHelper.update() each frame if the object moves or is transformed.
const cube = new THREE.Mesh(
    new THREE.BoxGeometry(1.2, 0.8, 1.6),
    new THREE.MeshStandardMaterial({ color: 0x468585 })
);
cube.position.set(-3, 0.4, -2);
cube.rotation.y = 0.5;
scene.add(cube);

const boxHelper = new THREE.BoxHelper(cube, 0xffffff);
scene.add(boxHelper);

// ─── DirectionalLightHelper(light, size, color) ───────────────────────────────
// Shows the light's position and direction as a small plane + line.
const dirLight = new THREE.DirectionalLight(0xffffff, 1.2);
dirLight.position.set(5, 7, 4);
scene.add(dirLight);
scene.add(new THREE.DirectionalLightHelper(dirLight, 1.2, 0xffff00));

// ─── PointLightHelper(light, sphereSize, color) ───────────────────────────────
// Shows the light's position as a wireframe sphere.
const pointLight = new THREE.PointLight(0xff8844, 20, 10);
pointLight.position.set(-2, 3, 3);
scene.add(pointLight);
scene.add(new THREE.PointLightHelper(pointLight, 0.3, 0xff8800));

scene.add(new THREE.AmbientLight(0xff0000, 1));

window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
});

function animate() {
    requestAnimationFrame(animate);
    controls.update();
    boxHelper.update();  // recalculates AABB every frame
    renderer.render(scene, camera);
}
animate();
