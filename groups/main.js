import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { CSS2DRenderer, CSS2DObject } from 'three/addons/renderers/CSS2DRenderer.js';
import GUI from 'lil-gui';

// ─── Scene ────────────────────────────────────────────────────────────────────
const scene = new THREE.Scene();
scene.background = new THREE.Color('#04040c');

const camera = new THREE.PerspectiveCamera(55, window.innerWidth / window.innerHeight, 0.1, 200);
camera.position.set(0, 14, 20);

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
document.body.appendChild(renderer.domElement);

const labelRenderer = new CSS2DRenderer();
labelRenderer.setSize(window.innerWidth, window.innerHeight);
labelRenderer.domElement.style.position = 'absolute';
labelRenderer.domElement.style.top = '0';
labelRenderer.domElement.style.pointerEvents = 'none';
document.body.appendChild(labelRenderer.domElement);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.05;

scene.add(new THREE.AmbientLight(0x111133, 2));

// ─── Helpers ──────────────────────────────────────────────────────────────────
function sphere(radius, color) {
    return new THREE.Mesh(
        new THREE.SphereGeometry(radius, 32, 32),
        new THREE.MeshStandardMaterial({ color })
    );
}

// Orbit ring drawn as a flat torus
function orbitRing(radius, color = 0x222244) {
    return new THREE.Mesh(
        new THREE.TorusGeometry(radius, 0.015, 8, 120),
        new THREE.MeshBasicMaterial({ color })
    );
}

// CSS2D label that shows local + world position
function makeLabel(name, localStr) {
    const div = document.createElement('div');
    div.className = 'body-label';
    div.innerHTML = `
        <span class="name">${name}</span><br>
        <span class="local">local: ${localStr}</span><br>
        <span class="world" data-world></span>`;
    const obj = new CSS2DObject(div);
    return { obj, worldEl: div.querySelector('[data-world]') };
}

// ─── Hierarchy ────────────────────────────────────────────────────────────────
//
// Pattern for orbiting bodies:
//   pivot (stays at parent center, just rotates)
//     └─ bodyGroup (offset by orbit radius, self-rotates)
//           └─ mesh + label + children
//
// Setting pivot.rotation.y makes the body orbit.
// Setting bodyGroup.rotation.y makes the body spin.
// bodyGroup.position.x = orbitRadius gives the offset in LOCAL space.

// ── Sun ───────────────────────────────────────────────────────────────────────
const sunGroup = new THREE.Group();
scene.add(sunGroup);

const sunMesh = sphere(1.5, 0xffcc44);
sunGroup.add(sunMesh);

// Sun emits light from its center
const sunLight = new THREE.PointLight(0xfff4cc, 120, 60, 1.5);
sunGroup.add(sunLight);

const { obj: sunLabel, worldEl: sunWorld } = makeLabel('Sun', '(0, 0, 0)');
sunLabel.position.set(0, 2.2, 0);
sunGroup.add(sunLabel);

// ── Earth ─────────────────────────────────────────────────────────────────────
const EARTH_ORBIT = 6;
const earthPivot  = new THREE.Group();   // orbits sun — lives inside sunGroup
sunGroup.add(earthPivot);

const earthGroup = new THREE.Group();
earthGroup.position.x = EARTH_ORBIT;    // LOCAL offset from pivot
earthPivot.add(earthGroup);

const earthMesh = sphere(0.65, 0x2255aa);
earthGroup.add(earthMesh);

const { obj: earthLabel, worldEl: earthWorld } = makeLabel('Earth', `(${EARTH_ORBIT}, 0, 0)`);
earthLabel.position.set(0, 1.2, 0);
earthGroup.add(earthLabel);

// Optional: show local axes on the earthGroup
earthGroup.add(new THREE.AxesHelper(1.2));

// Orbit ring for Earth
const earthRing = orbitRing(EARTH_ORBIT);
earthRing.rotation.x = -Math.PI / 2;
sunGroup.add(earthRing);

// ── Moon ──────────────────────────────────────────────────────────────────────
const MOON_ORBIT = 1.4;
const moonPivot  = new THREE.Group();   // orbits earth — lives inside earthGroup
earthGroup.add(moonPivot);

const moonGroup = new THREE.Group();
moonGroup.position.x = MOON_ORBIT;
moonPivot.add(moonGroup);

const moonMesh = sphere(0.22, 0x888899);
moonGroup.add(moonMesh);

const { obj: moonLabel, worldEl: moonWorld } = makeLabel('Moon', `(${MOON_ORBIT}, 0, 0)`);
moonLabel.position.set(0, 0.5, 0);
moonGroup.add(moonLabel);

const moonRing = orbitRing(MOON_ORBIT, 0x222235);
moonRing.rotation.x = -Math.PI / 2;
earthGroup.add(moonRing);

// ── Mars ──────────────────────────────────────────────────────────────────────
const MARS_ORBIT = 10;
const marsPivot  = new THREE.Group();
sunGroup.add(marsPivot);

const marsGroup = new THREE.Group();
marsGroup.position.x = MARS_ORBIT;
marsPivot.add(marsGroup);

const marsMesh = sphere(0.45, 0xcc4422);
marsGroup.add(marsMesh);

const { obj: marsLabel, worldEl: marsWorld } = makeLabel('Mars', `(${MARS_ORBIT}, 0, 0)`);
marsLabel.position.set(0, 0.9, 0);
marsGroup.add(marsLabel);

marsGroup.add(new THREE.AxesHelper(0.9));

const marsRing = orbitRing(MARS_ORBIT);
marsRing.rotation.x = -Math.PI / 2;
sunGroup.add(marsRing);

// ─── GUI ──────────────────────────────────────────────────────────────────────
const params = {
    earthOrbit: 0.4,
    marsOrbit:  0.2,
    moonOrbit:  1.2,
    showAxes:   true,
};

const gui = new GUI({ title: 'Orbit speeds' });
gui.add(params, 'earthOrbit', 0, 2, 0.01).name('Earth orbit');
gui.add(params, 'marsOrbit',  0, 2, 0.01).name('Mars orbit');
gui.add(params, 'moonOrbit',  0, 4, 0.01).name('Moon orbit');
gui.add(params, 'showAxes').name('Show local axes').onChange(v => {
    earthGroup.children.find(c => c.isAxesHelper).visible = v;
    marsGroup.children.find(c => c.isAxesHelper).visible  = v;
});

// ─── World position labels ────────────────────────────────────────────────────
// getWorldPosition() computes the object's position in WORLD space,
// traversing the full parent chain. Compare to .position which is LOCAL.
const wp = new THREE.Vector3();

function fmt(v) {
    return `(${v.x.toFixed(1)}, ${v.y.toFixed(1)}, ${v.z.toFixed(1)})`;
}

function updateWorldLabels() {
    sunMesh.getWorldPosition(wp);  sunWorld.textContent  = `world: ${fmt(wp)}`;
    earthMesh.getWorldPosition(wp); earthWorld.textContent = `world: ${fmt(wp)}`;
    moonMesh.getWorldPosition(wp);  moonWorld.textContent  = `world: ${fmt(wp)}`;
    marsMesh.getWorldPosition(wp);  marsWorld.textContent  = `world: ${fmt(wp)}`;
}

// ─── Animate ──────────────────────────────────────────────────────────────────
function animate() {
    requestAnimationFrame(animate);
    controls.update();

    // Rotate pivots  → orbital motion
    earthPivot.rotation.y += 0.004 * params.earthOrbit;
    marsPivot.rotation.y  += 0.004 * params.marsOrbit;
    moonPivot.rotation.y  += 0.004 * params.moonOrbit;

    // Rotate bodies themselves → self-rotation (spin)
    sunGroup.rotation.y   += 0.001;
    earthGroup.rotation.y += 0.008;
    marsGroup.rotation.y  += 0.006;

    updateWorldLabels();

    renderer.render(scene, camera);
    labelRenderer.render(scene, camera);
}
animate();

window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
    labelRenderer.setSize(window.innerWidth, window.innerHeight);
});
