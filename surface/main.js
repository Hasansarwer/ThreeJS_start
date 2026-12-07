import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

const scene = new THREE.Scene();
scene.background = new THREE.Color('#0d0d14');

const camera = new THREE.PerspectiveCamera(55, window.innerWidth / window.innerHeight, 0.1, 100);
camera.position.set(6, 7, 10);

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(window.devicePixelRatio);
document.body.appendChild(renderer.domElement);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.05;

scene.add(new THREE.GridHelper(20, 20, '#1e1e30', '#161624'));
scene.add(new THREE.AxesHelper(4));

// ─── 1. Single triangle — the atom of all 3D geometry ───────────────────────
//
// Every mesh is ultimately triangles. A BufferGeometry stores raw typed arrays.
// 'position' attribute: 3 floats per vertex (x, y, z), listed in order.
// Without indices, every 3 vertices define one triangle.

const triGeo = new THREE.BufferGeometry();
triGeo.setAttribute('position', new THREE.BufferAttribute(
    new Float32Array([
        -1.0,  0.0,  0.0,   // vertex 0
         1.0,  0.0,  0.0,   // vertex 1
         0.0,  2.0,  0.0,   // vertex 2
    ]), 3
));
triGeo.computeVertexNormals();

const triMesh = new THREE.Mesh(
    triGeo,
    new THREE.MeshStandardMaterial({ color: '#667eea', side: THREE.DoubleSide })
);
triMesh.position.set(-6, 0, 0);
scene.add(triMesh);

// ─── 2. Parametric surface: z = sinc(r) ─────────────────────────────────────
//
// Strategy:
//   • Build a (SEGS+1)×(SEGS+1) grid of vertices
//   • Each vertex stores position (xyz) and color (rgb)
//   • Use an index buffer so adjacent triangles SHARE vertices — no duplicates
//   • Call computeVertexNormals() to auto-derive normals from face geometry

const SEGS = 80;
const SCALE = 6;

const vertCount = (SEGS + 1) * (SEGS + 1);
const positions = new Float32Array(vertCount * 3);  // 3 floats per vertex
const colors    = new Float32Array(vertCount * 3);  // rgb per vertex

const tmpColor = new THREE.Color();
let vi = 0, ci = 0;

for (let iz = 0; iz <= SEGS; iz++) {
    for (let ix = 0; ix <= SEGS; ix++) {
        const x = (ix / SEGS - 0.5) * SCALE;
        const z = (iz / SEGS - 0.5) * SCALE;

        const r = Math.sqrt(x * x + z * z);
        const y = r < 0.0001 ? 1 : Math.sin(r * 2.5) / (r * 2.5);  // sinc

        positions[vi++] = x;
        positions[vi++] = y * 2.5;   // amplify height
        positions[vi++] = z;

        // hue shifts from blue (peak) to red (trough)
        tmpColor.setHSL(0.65 - y * 0.55, 1.0, 0.45 + y * 0.15);
        colors[ci++] = tmpColor.r;
        colors[ci++] = tmpColor.g;
        colors[ci++] = tmpColor.b;
    }
}

// Index buffer: 2 triangles per quad cell
//
//  a ── b
//  │  /w │
//  c ── d
//
//  triangle 1: a, c, b
//  triangle 2: b, c, d

const indices = [];
for (let iz = 0; iz < SEGS; iz++) {
    for (let ix = 0; ix < SEGS; ix++) {
        const a = iz * (SEGS + 1) + ix;
        const b = a + 1;
        const c = a + (SEGS + 1);
        const d = c + 1;
        indices.push(a, c, b);
        indices.push(b, c, d);
    }
}

const surfGeo = new THREE.BufferGeometry();
surfGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
surfGeo.setAttribute('color',    new THREE.BufferAttribute(colors,    3));
surfGeo.setIndex(indices);
surfGeo.computeVertexNormals();  // derives normals from triangle faces

const surface = new THREE.Mesh(
    surfGeo,
    new THREE.MeshStandardMaterial({
        vertexColors: true,
        side: THREE.DoubleSide,
        roughness: 0.6,
    })
);
scene.add(surface);

// Wireframe overlay — same geometry, different material
const wire = new THREE.Mesh(
    surfGeo,
    new THREE.MeshBasicMaterial({
        color: '#ffffff',
        wireframe: true,
        transparent: true,
        opacity: 0.04,
    })
);
scene.add(wire);

// W key toggles wireframe visibility
window.addEventListener('keydown', e => {
    if (e.key === 'w' || e.key === 'W') wire.material.opacity = wire.material.opacity > 0 ? 0 : 0.12;
});

// Lights
scene.add(new THREE.AmbientLight(0xffffff, 0.5));
const sun = new THREE.DirectionalLight(0xffffff, 1.8);
sun.position.set(6, 10, 6);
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
