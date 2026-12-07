import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

const scene = new THREE.Scene();
scene.background = new THREE.Color('#080810');

const camera = new THREE.PerspectiveCamera(55, window.innerWidth / window.innerHeight, 0.1, 100);
camera.position.set(0, 9, 13);

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(window.devicePixelRatio);
document.body.appendChild(renderer.domElement);

// ─── Shadow map — must be set before any lights are added ────────────────────
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;  // PCFSoftShadowMap was deprecated r163+; softness is set via shadow.radius

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.05;
controls.target.set(0, 1, 0);

// ─── Floor ────────────────────────────────────────────────────────────────────
const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(18, 18),
    new THREE.MeshStandardMaterial({ color: 0x111122, roughness: 0.95, metalness: 0 })
);
floor.rotation.x = -Math.PI / 2;
floor.receiveShadow = true;      // floor receives shadows cast by objects
scene.add(floor);

// ─── Helper: build a mesh that casts AND receives shadows ────────────────────
function makeMesh(geo, color, x, y, z) {
    const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color, roughness: 0.5 }));
    m.position.set(x, y, z);
    m.castShadow    = true;   // object casts a shadow
    m.receiveShadow = true;   // object can have shadows cast onto it
    scene.add(m);
    return m;
}

makeMesh(new THREE.SphereGeometry(1, 32, 32),          0xa78bfa,  0,   1,  0);
makeMesh(new THREE.BoxGeometry(1.2, 1.2, 1.2),         0x468585, -3,  0.6, -1);
makeMesh(new THREE.CylinderGeometry(0.5, 0.5, 2, 32),  0x667eea,  3,  1,  -1);
makeMesh(new THREE.TorusKnotGeometry(0.6, 0.2, 100, 16), 0xf59e0b, 0, 1.2, -3.5);

// ─── 1. AmbientLight — no direction, no shadows, just lifts the dark areas ───
scene.add(new THREE.AmbientLight(0xffffff, 0.15));

// ─── 2. DirectionalLight — parallel rays (sun). Best for large-scale shadows ─
const dirLight = new THREE.DirectionalLight(0xfff4e0, 2.5);
dirLight.position.set(6, 10, 6);
dirLight.castShadow = true;

// Shadow camera is an orthographic frustum — tune it to tightly wrap your scene.
// Too large → shadow map resolution is wasted. Too small → objects outside get no shadow.
dirLight.shadow.camera.near   =  0.5;
dirLight.shadow.camera.far    = 30;
dirLight.shadow.camera.left   = -8;
dirLight.shadow.camera.right  =  8;
dirLight.shadow.camera.top    =  8;
dirLight.shadow.camera.bottom = -8;
dirLight.shadow.mapSize.set(2048, 2048);  // higher = sharper, more GPU cost
dirLight.shadow.radius = 3;              // PCF blur — only effective with PCFSoftShadowMap
scene.add(dirLight);
scene.add(new THREE.DirectionalLightHelper(dirLight, 1.5, 0xffff88));

// CameraHelper visualises the shadow frustum — toggle with C
const shadowCamHelper = new THREE.CameraHelper(dirLight.shadow.camera);
shadowCamHelper.visible = false;
scene.add(shadowCamHelper);

// ─── 3. SpotLight — cone of light with soft penumbra ─────────────────────────
// angle: half-angle of cone in radians
// penumbra: 0 = hard edge, 1 = fully soft fade
const spot = new THREE.SpotLight(0x4488ff, 80, 14, Math.PI / 7, 0.35, 1.5);
spot.position.set(-4, 7, 2);
spot.castShadow = true;
spot.shadow.mapSize.set(1024, 1024);
spot.shadow.camera.near = 1;
spot.shadow.camera.far  = 16;
scene.add(spot);
const spotHelper = new THREE.SpotLightHelper(spot, 0x4488ff);
scene.add(spotHelper);

// ─── 4. PointLight — radiates in all directions; no shadow here (expensive) ──
const point = new THREE.PointLight(0xff5533, 15, 9, 1.5);
point.position.set(3.5, 1.5, 3);
scene.add(point);
scene.add(new THREE.PointLightHelper(point, 0.25, 0xff5533));

// ─── Keyboard toggles ────────────────────────────────────────────────────────
const lblDir   = document.getElementById('lbl-dir');
const lblSpot  = document.getElementById('lbl-spot');
const lblPoint = document.getElementById('lbl-point');
const lblCam   = document.getElementById('lbl-cam');
const lblAnim  = document.getElementById('lbl-anim');

let animating = true;

window.addEventListener('keydown', e => {
    if (e.key === '1') {
        dirLight.visible = !dirLight.visible;
        if (!dirLight.visible) shadowCamHelper.visible = false;
        lblDir.classList.toggle('on', dirLight.visible);
    }
    if (e.key === '2') {
        spot.visible = !spot.visible;
        spotHelper.visible = spot.visible;
        lblSpot.classList.toggle('on', spot.visible);
    }
    if (e.key === '3') {
        point.visible = !point.visible;
        lblPoint.classList.toggle('on', point.visible);
    }
    if (e.key === 'c' || e.key === 'C') {
        shadowCamHelper.visible = !shadowCamHelper.visible;
        lblCam.classList.toggle('on', shadowCamHelper.visible);
    }
    if (e.key === ' ') {
        animating = !animating;
        lblAnim.classList.toggle('on', animating);
        e.preventDefault();
    }
});

// ─── Animate ──────────────────────────────────────────────────────────────────
let t = 0;

function animate() {
    requestAnimationFrame(animate);
    controls.update();

    if (animating) {
        t += 0.004;
        dirLight.position.set(Math.cos(t) * 9, 10, Math.sin(t) * 9);
        // CameraHelper and DirectionalLightHelper must be updated manually when the light moves
        shadowCamHelper.update();
        spotHelper.update();
    }

    renderer.render(scene, camera);
}
animate();

window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
});
