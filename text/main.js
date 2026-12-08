import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { FontLoader } from 'three/addons/loaders/FontLoader.js';
import { TextGeometry } from 'three/addons/geometries/TextGeometry.js';
import { CSS2DRenderer, CSS2DObject } from 'three/addons/renderers/CSS2DRenderer.js';

// ─── Scene ────────────────────────────────────────────────────────────────────
const scene = new THREE.Scene();
scene.background = new THREE.Color('#0d0d14');

const camera = new THREE.PerspectiveCamera(55, window.innerWidth / window.innerHeight, 0.1, 100);
camera.position.set(0, 4, 11);

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(window.devicePixelRatio);
document.body.appendChild(renderer.domElement);

// ─── CSS2DRenderer — sits on top of the WebGL canvas ─────────────────────────
// Renders HTML <div>s projected into 3D space. Always faces the camera.
// Good for labels, annotations, tooltips.
const labelRenderer = new CSS2DRenderer();
labelRenderer.setSize(window.innerWidth, window.innerHeight);
labelRenderer.domElement.style.position = 'absolute';
labelRenderer.domElement.style.top = '0';
labelRenderer.domElement.style.pointerEvents = 'none';
document.body.appendChild(labelRenderer.domElement);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.05;

scene.add(new THREE.GridHelper(16, 16, 0x1e2233, 0x161624));
scene.add(new THREE.AmbientLight(0xffffff, 0.5));
const sun = new THREE.DirectionalLight(0xffffff, 2);
sun.position.set(5, 8, 4);
scene.add(sun);

// ─── Font loading ─────────────────────────────────────────────────────────────
// FontLoader fetches a typeface.json — a JSON representation of glyph curves.
// Using a promise so we can await it cleanly before building the scene.
const font = await new Promise(resolve =>
    new FontLoader().load('/fonts/helvetiker_regular.typeface.json', resolve)
);

// ─── 1. TextGeometry ──────────────────────────────────────────────────────────
// TextGeometry extrudes glyph outlines into 3D meshes.
// It extends ExtrudeGeometry under the hood.
function makeText(text, {
    size    = 1,
    depth   = 0.2,     // extrusion depth (was 'height' before r163)
    bevel   = true,
    color   = 0xffffff,
    metalness = 0.2,
    roughness = 0.5,
} = {}) {
    const geo = new TextGeometry(text, {
        font,
        size,
        depth,
        curveSegments: 12,       // smoothness of glyph curves
        bevelEnabled:    bevel,
        bevelThickness:  size * 0.04,
        bevelSize:       size * 0.025,
        bevelSegments:   5,
    });
    geo.center(); // center origin so position.set() lands in the middle of the text
    return new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color, metalness, roughness }));
}

// Main title
const title = makeText('THREE.JS', { size: 1.1, depth: 0.3, color: 0xa78bfa, metalness: 0.4 });
title.position.set(0, 3.2, 0);
scene.add(title);

// Math-style annotation text — no bevel, flatter
[
    { text: 'f(x) = sin(x)',  color: 0x667eea, pos: [-3.8, 1.1, -1] },
    { text: 'z = f(x, y)',    color: 0xf59e0b, pos: [ 1.5, 1.1, -1] },
    { text: 'v⃗ = xi + yj + zk', color: 0x4ade80, pos: [-1.5, -0.4, -1] },
].forEach(({ text, color, pos }) => {
    const m = makeText(text, { size: 0.32, depth: 0.06, bevel: false, color });
    m.position.set(...pos);
    scene.add(m);
});

// ─── 2. CSS2DObject — HTML labels attached to 3D objects ─────────────────────
// The label div follows the object in 3D space and is projected to screen coords.
// Unlike TextGeometry, it's always readable regardless of camera distance.

function makeLabel(title, subtitle) {
    const div = document.createElement('div');
    div.className = 'scene-label';
    div.innerHTML = `<strong>${title}</strong>${subtitle}`;
    const obj = new CSS2DObject(div);
    return obj;
}

[
    { geo: new THREE.SphereGeometry(0.7, 32, 32),          color: 0x4ade80, pos: [-3.5, 0.7, 2.5], name: 'SphereGeometry',   sub: 'radius = 0.7' },
    { geo: new THREE.BoxGeometry(1.2, 1.2, 1.2),           color: 0x468585, pos: [  0,  0.6, 2.5], name: 'BoxGeometry',      sub: '1.2 × 1.2 × 1.2' },
    { geo: new THREE.TorusGeometry(0.55, 0.22, 16, 40),    color: 0xf43f5e, pos: [ 3.5, 0.6, 2.5], name: 'TorusGeometry',    sub: 'r=0.55, tube=0.22' },
].forEach(({ geo, color, pos, name, sub }) => {
    const mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color, roughness: 0.5 }));
    mesh.position.set(...pos);
    scene.add(mesh);

    const label = makeLabel(name, sub);
    label.position.set(0, 1.5, 0); // offset above mesh, in mesh-local space
    mesh.add(label);                // parented to mesh — moves with it
});

// ─── Animate ──────────────────────────────────────────────────────────────────
function animate() {
    requestAnimationFrame(animate);
    controls.update();
    renderer.render(scene, camera);
    labelRenderer.render(scene, camera); // must render both every frame
}
animate();

window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
    labelRenderer.setSize(window.innerWidth, window.innerHeight); // keep in sync
});
