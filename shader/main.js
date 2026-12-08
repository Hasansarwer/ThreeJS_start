import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import GUI from 'lil-gui';

// ─── Scene ────────────────────────────────────────────────────────────────────
const scene = new THREE.Scene();
scene.background = new THREE.Color('#080810');

const camera = new THREE.PerspectiveCamera(55, window.innerWidth / window.innerHeight, 0.1, 100);
camera.position.set(0, 9, 13);

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(window.devicePixelRatio);
document.body.appendChild(renderer.domElement);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.05;

scene.add(new THREE.GridHelper(16, 16, 0x1a1a2e, 0x111120));

// ─── GLSL shaders ─────────────────────────────────────────────────────────────
// Three.js auto-injects: projectionMatrix, modelViewMatrix, normalMatrix,
// position, normal, uv — no need to declare them yourself.

const vertexShader = /* glsl */`
    // uniforms declared here are set from JS every frame
    uniform float uTime;
    uniform float uFreq;
    uniform float uAmp;

    // varyings pass values FROM the vertex shader TO the fragment shader
    // interpolated across the triangle for each fragment
    varying float vValue;    // the raw function value at this vertex
    varying vec2  vWorldXZ;  // world-space XZ position for the flat heat map

    void main() {
        // position.xz are world X and Z after we bake the plane rotation
        vec2 p  = vec2(position.x, position.z);
        float r = length(p);

        // sinc-like ripple:  sin(r*freq - time) / r
        float val = r < 0.001
            ? 1.0
            : sin(r * uFreq - uTime) / (r * uFreq * 0.35);

        vValue    = val;
        vWorldXZ  = p;

        // displace the vertex upward along Y
        vec3 displaced = position + vec3(0.0, val * uAmp, 0.0);

        // standard MVP transform — always the last line in a vertex shader
        gl_Position = projectionMatrix * modelViewMatrix * vec4(displaced, 1.0);
    }
`;

const fragmentShader = /* glsl */`
    uniform int uColorMap;

    varying float vValue;

    // ── Color map functions ────────────────────────────────────────────────
    // All take t ∈ [0,1] and return an RGB color.
    // These are polynomial approximations of matplotlib's colormaps.
    // Source: Matt Zucker / Matplotlib (MIT license).

    vec3 viridis(float t) {
        const vec3 c0 = vec3(0.2777, 0.0054, 0.3341);
        const vec3 c1 = vec3(0.1051, 1.4046, 1.3846);
        const vec3 c2 = vec3(-0.3309, 0.2148, 0.0951);
        const vec3 c3 = vec3(-4.6342, -5.7991, -19.3324);
        const vec3 c4 = vec3(6.2283, 14.1799, 56.6906);
        const vec3 c5 = vec3(4.7764, -13.7451, -65.3530);
        const vec3 c6 = vec3(-5.4355, 4.6459, 26.3124);
        return c0 + t*(c1 + t*(c2 + t*(c3 + t*(c4 + t*(c5 + t*c6)))));
    }

    vec3 plasma(float t) {
        const vec3 c0 = vec3(0.0587, 0.0233, 0.5433);
        const vec3 c1 = vec3(2.1765, 0.2384, 0.7540);
        const vec3 c2 = vec3(-2.6895, -7.4559, 3.1108);
        const vec3 c3 = vec3(6.1303, 42.3462, -28.5189);
        const vec3 c4 = vec3(-11.1074, -82.6663, 60.1398);
        const vec3 c5 = vec3(10.0231, 71.4136, -54.0722);
        const vec3 c6 = vec3(-3.6587, -22.9315, 18.1919);
        return c0 + t*(c1 + t*(c2 + t*(c3 + t*(c4 + t*(c5 + t*c6)))));
    }

    // Jet: the classic blue-cyan-green-yellow-red
    vec3 jet(float t) {
        float r = clamp(1.5 - abs(4.0*t - 3.0), 0.0, 1.0);
        float g = clamp(1.5 - abs(4.0*t - 2.0), 0.0, 1.0);
        float b = clamp(1.5 - abs(4.0*t - 1.0), 0.0, 1.0);
        return vec3(r, g, b);
    }

    // Cool: simple cyan → magenta
    vec3 cool(float t) {
        return vec3(t, 1.0 - t, 1.0);
    }

    void main() {
        // map vValue from roughly [-1,1] → [0,1] for color functions
        float t = clamp(vValue * 0.5 + 0.5, 0.0, 1.0);

        vec3 color;
        if      (uColorMap == 0) color = viridis(t);
        else if (uColorMap == 1) color = plasma(t);
        else if (uColorMap == 2) color = jet(t);
        else                     color = cool(t);

        gl_FragColor = vec4(color, 1.0);
    }
`;

// ─── Geometry — bake rotation so position.xz = world XZ in shader ────────────
const geo = new THREE.PlaneGeometry(10, 10, 160, 160);
geo.rotateX(-Math.PI / 2); // after this: position.x=worldX, position.z=worldZ, position.y=0

// ─── ShaderMaterial — all CPU→GPU communication goes through uniforms ─────────
const uniforms = {
    uTime:     { value: 0 },
    uFreq:     { value: 2.5 },
    uAmp:      { value: 2.5 },
    uColorMap: { value: 0 },
};

const mat = new THREE.ShaderMaterial({
    uniforms,
    vertexShader,
    fragmentShader,
    side: THREE.DoubleSide,
});

scene.add(new THREE.Mesh(geo, mat));

// ─── GUI ──────────────────────────────────────────────────────────────────────
const colorMaps = { viridis: 0, plasma: 1, jet: 2, cool: 3 };

const params = {
    frequency: 2.5,
    amplitude: 2.5,
    speed:     0.5,
    colorMap:  'viridis',
    animate:   true,
};

const gui = new GUI({ title: 'Shader Controls' });
gui.add(params, 'frequency', 0.5, 8,  0.01).name('Frequency')
   .onChange(v => { uniforms.uFreq.value = v; });
gui.add(params, 'amplitude', 0,   5,  0.01).name('Amplitude')
   .onChange(v => { uniforms.uAmp.value = v; });
gui.add(params, 'speed',    -2,   2,  0.01).name('Speed');
gui.add(params, 'colorMap', Object.keys(colorMaps)).name('Color map')
   .onChange(v => { uniforms.uColorMap.value = colorMaps[v]; });
gui.add(params, 'animate').name('Animate');

// ─── Animate ──────────────────────────────────────────────────────────────────
const clock = new THREE.Clock();

function animate() {
    requestAnimationFrame(animate);
    controls.update();

    // Uniforms are the bridge between JS and GLSL.
    // Setting .value here updates it on the GPU before the next draw call.
    if (params.animate) uniforms.uTime.value = clock.getElapsedTime() * params.speed;

    renderer.render(scene, camera);
}
animate();

window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
});
