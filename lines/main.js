import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

const scene = new THREE.Scene();
scene.background = new THREE.Color('#0d0d14');

const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 100);
camera.position.set(0, 5, 14);

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(window.devicePixelRatio);
document.body.appendChild(renderer.domElement);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.05;

scene.add(new THREE.GridHelper(20, 20, '#1e1e30', '#161624'));
scene.add(new THREE.AxesHelper(4));

// ─── 1. THREE.Line ──────────────────────────────────────────────────────────
// Build a sine wave by pushing a Vector3 per sample into an array,
// then hand the array to BufferGeometry.setFromPoints().
const sinePoints = [];
for (let x = -6; x <= 6; x += 0.05) {
    sinePoints.push(new THREE.Vector3(x, Math.sin(x * 1.5), 0));
}
const sineLine = new THREE.Line(
    new THREE.BufferGeometry().setFromPoints(sinePoints),
    new THREE.LineBasicMaterial({ color: '#667eea' })
);
scene.add(sineLine);

// ─── 2. CatmullRomCurve3 ────────────────────────────────────────────────────
// Pass an array of control points; Three.js fits a smooth spline through them.
// getPoints(n) samples n+1 evenly-spaced positions along the curve.
const controlPoints = [
    new THREE.Vector3(-5, 0, 3),
    new THREE.Vector3(-2, 3, 2),
    new THREE.Vector3( 0, 1, 4),
    new THREE.Vector3( 2, 3, 2),
    new THREE.Vector3( 5, 0, 3),
];
const spline = new THREE.CatmullRomCurve3(controlPoints);

const splineLine = new THREE.Line(
    new THREE.BufferGeometry().setFromPoints(spline.getPoints(120)),
    new THREE.LineBasicMaterial({ color: '#f59e0b' })
);
scene.add(splineLine);

// Small spheres marking the raw control points
const dotGeo = new THREE.SphereGeometry(0.1, 8, 8);
const dotMat = new THREE.MeshBasicMaterial({ color: '#f59e0b' });
controlPoints.forEach(p => {
    const dot = new THREE.Mesh(dotGeo, dotMat);
    dot.position.copy(p);
    scene.add(dot);
});

// ─── 3. TubeGeometry ────────────────────────────────────────────────────────
// TubeGeometry wraps a solid mesh around any curve object.
// Here the path is a helix built from a CatmullRomCurve3.
const helixPoints = Array.from({ length: 40 }, (_, i) => {
    const t = (i / 39) * Math.PI * 6;          // 3 full turns
    return new THREE.Vector3(
        Math.cos(t) * 1.2,
        (i / 39) * 5 - 2,                      // rise from -2 to +3
        Math.sin(t) * 1.2 - 4                   // offset left so it doesn't overlap
    );
});
const helixCurve = new THREE.CatmullRomCurve3(helixPoints);

const tube = new THREE.Mesh(
    new THREE.TubeGeometry(helixCurve, 120, 0.07, 8, false),
    new THREE.MeshStandardMaterial({ color: '#a78bfa', roughness: 0.4 })
);
scene.add(tube);

// Lights (TubeGeometry uses MeshStandardMaterial, which needs light)
scene.add(new THREE.AmbientLight(0xffffff, 0.5));
const sun = new THREE.DirectionalLight(0xffffff, 1.5);
sun.position.set(5, 8, 5);
scene.add(sun);

window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
});

function animate() {
    requestAnimationFrame(animate);
    controls.update();
    renderer.render(scene, camera);
}
animate();
