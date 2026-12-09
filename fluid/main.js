import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import GUI from 'lil-gui';

// ─── Renderer ─────────────────────────────────────────────────────────────────
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.toneMapping = THREE.ACESFilmicToneMapping;
document.body.appendChild(renderer.domElement);

// ─── Scene / Camera ───────────────────────────────────────────────────────────
const scene = new THREE.Scene();
scene.background = new THREE.Color('#050510');

const camera = new THREE.PerspectiveCamera(55, window.innerWidth / window.innerHeight, 0.1, 100);
camera.position.set(0, 12, 0);
camera.lookAt(0, 0, 0);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.06;
controls.target.set(0, 0, 0);

// ─── Velocity fields ──────────────────────────────────────────────────────────
// All fields return a 2-component velocity [vx, vz] at position (x, z).
const FIELDS = {
    uniform(x, z)  { return [1, 0]; },
    vortex(x, z)   { return [-z, x]; },
    source(x, z)   { return [x, z]; },
    sink(x, z)     { return [-x, -z]; },
    saddle(x, z)   { return [x, -z]; },
    kelvin(x, z) {
        // Two counter-rotating vortices at (±2, 0)
        const r1x = x - 2, r1z = z, d1 = r1x*r1x + r1z*r1z + 0.5;
        const r2x = x + 2, r2z = z, d2 = r2x*r2x + r2z*r2z + 0.5;
        return [
            (-r1z / d1) + ( r2z / d2),
            ( r1x / d1) + (-r2x / d2),
        ];
    },
};

function getVelocity(x, z, fieldName) {
    const [vx, vz] = FIELDS[fieldName](x, z);
    return { vx, vz };
}

// ─── Background heat-map plane ────────────────────────────────────────────────
// GLSL implementations of the same velocity fields for the background shader.
const bgVertShader = /* glsl */`
    varying vec2 vUv;
    void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
`;

const bgFragShader = /* glsl */`
    uniform int   uField;   // 0=uniform 1=vortex 2=source 3=sink 4=saddle 5=kelvin
    uniform float uScale;

    varying vec2 vUv;

    // map magnitude → warm-to-cool color
    vec3 heatmap(float t) {
        t = clamp(t, 0.0, 1.0);
        vec3 a = vec3(0.02, 0.02, 0.1);   // cold blue-black
        vec3 b = vec3(0.0,  0.4,  0.9);   // blue
        vec3 c = vec3(0.0,  0.9,  0.5);   // cyan-green
        vec3 d = vec3(1.0,  0.8,  0.0);   // yellow
        vec3 e = vec3(1.0,  0.1,  0.0);   // red
        if (t < 0.25) return mix(a, b, t * 4.0);
        if (t < 0.50) return mix(b, c, (t - 0.25) * 4.0);
        if (t < 0.75) return mix(c, d, (t - 0.50) * 4.0);
        return mix(d, e, (t - 0.75) * 4.0);
    }

    vec2 field(vec2 p) {
        float x = p.x, z = p.y;
        if (uField == 0) return vec2(1.0, 0.0);
        if (uField == 1) return vec2(-z, x);
        if (uField == 2) return vec2(x, z);
        if (uField == 3) return vec2(-x, -z);
        if (uField == 4) return vec2(x, -z);
        // kelvin
        vec2 r1 = vec2(x - 2.0, z), r2 = vec2(x + 2.0, z);
        float d1 = dot(r1, r1) + 0.5, d2 = dot(r2, r2) + 0.5;
        return vec2(-r1.y/d1 + r2.y/d2, r1.x/d1 - r2.x/d2);
    }

    void main() {
        // map uv [0,1] → domain [-5,5]
        vec2 p = (vUv - 0.5) * 10.0;
        vec2 v = field(p);
        float mag = length(v);

        // normalize mag to [0,1] with tuneable scale
        float t = 1.0 - exp(-mag * uScale);

        vec3 col = heatmap(t);

        // subtle grid lines
        vec2 grid = abs(fract(p - 0.5) - 0.5) / fwidth(p);
        float line = min(grid.x, grid.y);
        float g = 1.0 - min(line, 1.0);
        col += g * 0.07;

        gl_FragColor = vec4(col * 0.75, 1.0);
    }
`;

const FIELD_NAMES = Object.keys(FIELDS);
const bgUniforms = {
    uField: { value: 0 },
    uScale: { value: 0.6 },
};

const bgMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(10, 10),
    new THREE.ShaderMaterial({
        uniforms: bgUniforms,
        vertexShader: bgVertShader,
        fragmentShader: bgFragShader,
    })
);
bgMesh.rotation.x = -Math.PI / 2;
bgMesh.position.y = -0.01;
scene.add(bgMesh);

// ─── Instanced particles ───────────────────────────────────────────────────────
const MAX_COUNT = 3000;
const DOMAIN    = 5;

// Elongated box — long along +Z (the "forward" direction we'll orient along velocity)
const pGeo  = new THREE.BoxGeometry(0.06, 0.06, 0.26);
const pMat  = new THREE.MeshBasicMaterial({ color: 0xffffff });
const iMesh = new THREE.InstancedMesh(pGeo, pMat, MAX_COUNT);
iMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
iMesh.instanceColor  = new THREE.InstancedBufferAttribute(new Float32Array(MAX_COUNT * 3), 3);
scene.add(iMesh);

// Store particle state
const px   = new Float32Array(MAX_COUNT);
const pz   = new Float32Array(MAX_COUNT);
const ages = new Float32Array(MAX_COUNT);  // 0..1

function randomInDomain() { return (Math.random() * 2 - 1) * DOMAIN; }

for (let i = 0; i < MAX_COUNT; i++) {
    px[i]   = randomInDomain();
    pz[i]   = randomInDomain();
    ages[i] = Math.random();
}

const dummy  = new THREE.Object3D();
const FWDVEC = new THREE.Vector3(0, 0, 1); // geometry's local forward
const velVec = new THREE.Vector3();
const color  = new THREE.Color();

function heatColor(mag, scale) {
    const t = 1 - Math.exp(-mag * scale);
    // same 5-stop map as GLSL
    const stops = [
        [0.02, 0.02, 0.10],
        [0.00, 0.40, 0.90],
        [0.00, 0.90, 0.50],
        [1.00, 0.80, 0.00],
        [1.00, 0.10, 0.00],
    ];
    const seg = t * 4;
    const idx = Math.min(Math.floor(seg), 3);
    const f   = seg - idx;
    const a   = stops[idx], b = stops[idx + 1];
    return color.setRGB(
        a[0] + (b[0] - a[0]) * f,
        a[1] + (b[1] - a[1]) * f,
        a[2] + (b[2] - a[2]) * f,
    );
}

// ─── GUI ──────────────────────────────────────────────────────────────────────
const params = {
    field:   'vortex',
    speed:   1.0,
    count:   2000,
    animate: true,
};

const gui = new GUI({ title: 'Fluid Flow' });
gui.add(params, 'field', FIELD_NAMES).name('Field').onChange(v => {
    bgUniforms.uField.value = FIELD_NAMES.indexOf(v);
});
gui.add(params, 'speed',   0.1, 4, 0.1).name('Speed');
gui.add(params, 'count',   100, MAX_COUNT, 100).name('Particles').onChange(v => {
    iMesh.count = Math.round(v);
});
gui.add(params, 'animate').name('Animate');

// init field index
bgUniforms.uField.value = FIELD_NAMES.indexOf(params.field);
iMesh.count = params.count;

// ─── Animate ──────────────────────────────────────────────────────────────────
const clock = new THREE.Clock();

function animate() {
    requestAnimationFrame(animate);

    const dt = Math.min(clock.getDelta(), 0.05);  // cap to avoid spiral on tab-switch

    if (params.animate) {
        const n   = iMesh.count;
        const spd = params.speed;

        for (let i = 0; i < n; i++) {
            const { vx, vz } = getVelocity(px[i], pz[i], params.field);
            const mag = Math.sqrt(vx * vx + vz * vz) + 1e-6;

            // advect
            px[i] += (vx / mag) * spd * dt * 1.4;
            pz[i] += (vz / mag) * spd * dt * 1.4;

            // wrap at domain boundary
            if (px[i] >  DOMAIN) px[i] -= DOMAIN * 2;
            if (px[i] < -DOMAIN) px[i] += DOMAIN * 2;
            if (pz[i] >  DOMAIN) pz[i] -= DOMAIN * 2;
            if (pz[i] < -DOMAIN) pz[i] += DOMAIN * 2;

            // orient particle along velocity
            velVec.set(vx / mag, 0, vz / mag);
            dummy.position.set(px[i], 0, pz[i]);
            dummy.quaternion.setFromUnitVectors(FWDVEC, velVec);
            dummy.updateMatrix();
            iMesh.setMatrixAt(i, dummy.matrix);

            // color by speed magnitude
            iMesh.setColorAt(i, heatColor(mag, 0.6));
        }

        iMesh.instanceMatrix.needsUpdate = true;
        iMesh.instanceColor.needsUpdate  = true;
    }

    controls.update();
    renderer.render(scene, camera);
}

animate();

// ─── Resize ───────────────────────────────────────────────────────────────────
window.addEventListener('resize', () => {
    const w = window.innerWidth, h = window.innerHeight;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
});
