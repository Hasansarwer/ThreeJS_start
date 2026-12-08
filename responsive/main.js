import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

// ─── Target container — NOT document.body ────────────────────────────────────
// In a real app the canvas lives inside a layout element.
// The renderer must match THAT element's size, not the window.
const container = document.getElementById('canvas-wrap');

// ─── Scene ────────────────────────────────────────────────────────────────────
const scene = new THREE.Scene();
scene.background = new THREE.Color('#0d0d14');

// aspect starts at 1; onResize() corrects it immediately
const camera = new THREE.PerspectiveCamera(55, 1, 0.1, 100);
camera.position.set(0, 4, 7);

// ─── Renderer ────────────────────────────────────────────────────────────────
const renderer = new THREE.WebGLRenderer({ antialias: true });

// devicePixelRatio is 1 on standard screens, 2 on Retina, 3+ on some phones.
// Capping at 2 halves the fill-rate cost on 3× screens with barely visible quality loss.
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

// Don't set size yet — onResize() does that
container.appendChild(renderer.domElement);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.05;

// ─── Objects ──────────────────────────────────────────────────────────────────
scene.add(new THREE.GridHelper(10, 10, 0x1e2233, 0x161624));
scene.add(new THREE.AmbientLight(0xffffff, 0.5));
const sun = new THREE.DirectionalLight(0xffffff, 2);
sun.position.set(5, 8, 5);
scene.add(sun);

const torusKnot = new THREE.Mesh(
    new THREE.TorusKnotGeometry(1.2, 0.4, 128, 16),
    new THREE.MeshStandardMaterial({ color: 0xa78bfa, roughness: 0.4, metalness: 0.2 })
);
torusKnot.position.y = 1.5;
scene.add(torusKnot);

// ─── Sidebar stats ────────────────────────────────────────────────────────────
const elCssSize   = document.getElementById('css-size');
const elDpr       = document.getElementById('dpr');
const elRenderRes = document.getElementById('render-res');
const elCappedDpr = document.getElementById('capped-dpr');
const elAspect    = document.getElementById('aspect');

// ─── onResize — called whenever the container changes size ───────────────────
function onResize() {
    const w = container.clientWidth;
    const h = container.clientHeight;

    if (w === 0 || h === 0) return; // sidebar is collapsing, skip

    // 1. Update camera aspect and re-compute projection matrix.
    //    Without updateProjectionMatrix(), the camera change has no effect.
    camera.aspect = w / h;
    camera.updateProjectionMatrix();

    // 2. Resize the renderer.
    //    This sets canvas.width/height = w * pixelRatio, canvas style = w×h px.
    renderer.setSize(w, h);

    // 3. Update stats display
    const dpr    = window.devicePixelRatio;
    const capped = Math.min(dpr, 2);
    elCssSize.textContent   = `${w} × ${h}`;
    elDpr.textContent       = dpr.toFixed(2) + '×';
    elRenderRes.textContent = `${renderer.domElement.width} × ${renderer.domElement.height}`;
    elCappedDpr.textContent = capped.toFixed(2) + '×';
    elAspect.textContent    = (w / h).toFixed(3);
}

// ─── ResizeObserver — fires when the container element itself resizes ─────────
// window.addEventListener('resize', ...) only fires when the WINDOW resizes.
// ResizeObserver fires for ANY size change to the target element, including:
//   • sidebar collapse / expand
//   • CSS grid / flex reflows
//   • browser zoom
const ro = new ResizeObserver(onResize);
ro.observe(container);

// Also handle devicePixelRatio changes (browser zoom, moving window to a
// different-DPI display) — these don't trigger ResizeObserver.
window.matchMedia(`(resolution: ${window.devicePixelRatio}dppx)`)
      .addEventListener('change', () => {
          renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
          onResize();
      });

// ─── Sidebar toggle — shows ResizeObserver firing without window resize ───────
const sidebar = document.getElementById('sidebar');
const btn     = document.getElementById('toggle-sidebar');
btn.addEventListener('click', () => {
    const collapsed = sidebar.classList.toggle('collapsed');
    btn.textContent = collapsed ? 'Show sidebar' : 'Hide sidebar';
    // ResizeObserver fires automatically as container grows/shrinks
});

// ─── Animate ──────────────────────────────────────────────────────────────────
function animate() {
    requestAnimationFrame(animate);
    controls.update();
    torusKnot.rotation.y += 0.004;
    renderer.render(scene, camera);
}
animate();
