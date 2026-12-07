import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

const scene = new THREE.Scene();
scene.background = new THREE.Color('#0d0d14');

const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 100);
camera.position.set(4, 3, 6);

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(window.devicePixelRatio);
document.body.appendChild(renderer.domElement);

// OrbitControls — left drag rotates, right drag pans, scroll zooms
const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;   // smooth inertia on release
controls.dampingFactor = 0.05;
controls.minDistance = 1;
controls.maxDistance = 100;

// Helpers
scene.add(new THREE.GridHelper(10, 10, '#1e1e30', '#161624'));
scene.add(new THREE.AxesHelper(3)); // red=X, green=Y, blue=Z

// Cube
const cube = new THREE.Mesh(
    new THREE.BoxGeometry(1, 1, 1),
    new THREE.MeshStandardMaterial({ color: '#468585' })
);
cube.position.set(-1.5, 0.5, 0);
scene.add(cube);

// Sphere
const sphere = new THREE.Mesh(
    new THREE.SphereGeometry(0.6, 32, 32),
    new THREE.MeshStandardMaterial({ color: '#a78bfa' })
);
sphere.position.set(1.5, 0.6, 0);
scene.add(sphere);

// Torus
const torus = new THREE.Mesh(
    new THREE.TorusGeometry(0.5, 0.2, 16, 40),
    new THREE.MeshStandardMaterial({ color: '#f59e0b' })
);
torus.position.set(0, 0.5, -2);
scene.add(torus);

// Lights
scene.add(new THREE.AmbientLight(0xffffff, 0.5));
const sun = new THREE.DirectionalLight(0xffffff, 1.5);
sun.position.set(5, 8, 5);
scene.add(sun);

// Resize
window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
});

function animate() {
    requestAnimationFrame(animate);
    controls.update(); // must call every frame when damping is on
    renderer.render(scene, camera);
}
animate();
