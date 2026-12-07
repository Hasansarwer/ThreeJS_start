import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

const scene = new THREE.Scene();
scene.background = new THREE.Color('#0d0d14');

const camera = new THREE.PerspectiveCamera(55, window.innerWidth / window.innerHeight, 0.1, 100);
camera.position.set(0, 6, 9);

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(window.devicePixelRatio);
document.body.appendChild(renderer.domElement);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.05;

scene.add(new THREE.GridHelper(14, 14, 0x1e2233, 0x161624));
scene.add(new THREE.AmbientLight(0xffffff, 0.5));
const sun = new THREE.DirectionalLight(0xffffff, 1.5);
sun.position.set(5, 8, 5);
scene.add(sun);

// ─── Objects ─────────────────────────────────────────────────────────────────
const meshData = [
    { geo: new THREE.BoxGeometry(1.1, 1.1, 1.1),       color: 0x468585, label: 'Cube'        },
    { geo: new THREE.SphereGeometry(0.65, 32, 32),      color: 0xa78bfa, label: 'Sphere'      },
    { geo: new THREE.TorusGeometry(0.55, 0.22, 16, 40), color: 0xf59e0b, label: 'Torus'       },
    { geo: new THREE.ConeGeometry(0.6, 1.2, 32),        color: 0x667eea, label: 'Cone'        },
    { geo: new THREE.CylinderGeometry(0.4, 0.4, 1.2, 32), color: 0x4ade80, label: 'Cylinder' },
    { geo: new THREE.OctahedronGeometry(0.72),           color: 0xf43f5e, label: 'Octahedron' },
];

const objects = meshData.map(({ geo, color, label }, i) => {
    const mesh = new THREE.Mesh(
        geo,
        new THREE.MeshStandardMaterial({ color, roughness: 0.45, emissive: 0x000000 })
    );
    mesh.position.set((i % 3 - 1) * 3, 0.65, Math.floor(i / 3) * -3 + 1.5);
    mesh.userData.label    = label;
    mesh.userData.selected = false;
    scene.add(mesh);
    return mesh;
});

// ─── Raycaster setup ─────────────────────────────────────────────────────────
const raycaster = new THREE.Raycaster();
const mouse     = new THREE.Vector2();

// Step 1 — track raw pixel coords on mousemove
window.addEventListener('mousemove', e => {
    // Step 2 — convert to Normalised Device Coordinates (NDC): range [-1, +1]
    // X: left=-1, right=+1
    // Y: bottom=-1, top=+1  (note the negation — screen Y is flipped)
    mouse.x =  (e.clientX / window.innerWidth)  * 2 - 1;
    mouse.y = -(e.clientY / window.innerHeight) * 2 + 1;
});

// Distinguish click from drag so orbit doesn't trigger selection
let dragStartX = 0, dragStartY = 0;
window.addEventListener('mousedown', e => { dragStartX = e.clientX; dragStartY = e.clientY; });
window.addEventListener('mouseup',   e => {
    const moved = Math.hypot(e.clientX - dragStartX, e.clientY - dragStartY);
    if (moved < 4 && hoveredMesh) {
        hoveredMesh.userData.selected = !hoveredMesh.userData.selected;
        refreshHUD();
    }
});

// ─── Emissive states ──────────────────────────────────────────────────────────
const EMISSIVE_HOVER    = new THREE.Color(0x223344);
const EMISSIVE_SELECTED = new THREE.Color(0x442266);
const EMISSIVE_BOTH     = new THREE.Color(0x553355);
const EMISSIVE_NONE     = new THREE.Color(0x000000);

function applyEmissive(mesh) {
    const hov = mesh === hoveredMesh;
    const sel = mesh.userData.selected;
    if      (hov && sel) mesh.material.emissive.copy(EMISSIVE_BOTH);
    else if (sel)        mesh.material.emissive.copy(EMISSIVE_SELECTED);
    else if (hov)        mesh.material.emissive.copy(EMISSIVE_HOVER);
    else                 mesh.material.emissive.copy(EMISSIVE_NONE);
}

// ─── HUD ──────────────────────────────────────────────────────────────────────
const hoverVal  = document.getElementById('hover-val');
const selectVal = document.getElementById('select-val');

function refreshHUD() {
    hoverVal.textContent  = hoveredMesh ? hoveredMesh.userData.label : '—';
    hoverVal.className    = `value ${hoveredMesh ? 'active' : ''}`;

    const selected = objects.filter(m => m.userData.selected).map(m => m.userData.label);
    selectVal.textContent = selected.length ? selected.join(', ') : '—';
    selectVal.className   = `value ${selected.length ? 'selected' : ''}`;
}

// ─── Animate ──────────────────────────────────────────────────────────────────
let hoveredMesh = null;

function animate() {
    requestAnimationFrame(animate);
    controls.update();

    // Step 3 — shoot a ray from the camera through the mouse NDC position
    raycaster.setFromCamera(mouse, camera);

    // Step 4 — test against all objects; returns sorted array (closest first)
    const hits = raycaster.intersectObjects(objects);

    const prevHovered = hoveredMesh;
    hoveredMesh = hits.length > 0 ? hits[0].object : null;

    // Only refresh emissive when hover state actually changed
    if (prevHovered !== hoveredMesh) {
        if (prevHovered) applyEmissive(prevHovered);
        if (hoveredMesh) applyEmissive(hoveredMesh);
        renderer.domElement.style.cursor = hoveredMesh ? 'pointer' : 'default';
        refreshHUD();
    }

    renderer.render(scene, camera);
}
animate();

window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
});
