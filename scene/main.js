import * as THREE from 'three';

// 1. Create the scene
const scene = new THREE.Scene();
scene.background = new THREE.Color("#F0F0F0"); // Set background color to black

// 2. Add a camera
const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
camera.position.z = 5; // Position the camera away from the origin

// 3. Create and add a cube object
const geometry = new THREE.BoxGeometry();
const material = new THREE.MeshLambertMaterial({ color: "#468585", emissive: '#468585' }); 

const cube = new THREE.Mesh(geometry, material);
scene.add(cube);

// 4. Add a light source
const light = new THREE.DirectionalLight(0x9CDBA, 1);
light.position.set(1, 1, 1);
scene.add(light);

// 5. Create a renderer
const renderer = new THREE.WebGLRenderer();
renderer.setSize(window.innerWidth, window.innerHeight);
document.body.appendChild(renderer.domElement);

// 6. Animate the scene
function animate() {
    requestAnimationFrame(animate);
    cube.rotation.x += 0.01; // Rotate the cube around the x-axis
    cube.rotation.y += 0.01; // Rotate the cube around the y-axis
    renderer.render(scene, camera); // Render the scene from the perspective of the camera
}
animate();