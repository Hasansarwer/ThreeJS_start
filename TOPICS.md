# Three.js Revision Topics

A revision plan before building the interactive learning platform.

---

## Foundation (Already Started)

- **Scene / Camera / Renderer** — the three pillars every sketch starts with
- **Geometry + Materials** — BoxGeometry, MeshLambertMaterial, MeshStandardMaterial
- **Animation loop** — `requestAnimationFrame`, the render cycle
- **Lighting basics** — DirectionalLight, AmbientLight

---

## Must Cover Next

1. **OrbitControls** — click-drag to rotate/zoom; essential for every interactive demo
2. **Lines & Curves** — `THREE.Line`, `CatmullRomCurve3`, `TubeGeometry` — for plotting functions, vectors, paths
3. **Custom BufferGeometry** — build any shape from raw vertices; needed for parametric surfaces
4. **Raycasting** — mouse hover/click on 3D objects; the core of all interactivity
5. **Lights & Shadows** — `AmbientLight`, `DirectionalLight`, `PointLight`; needed for 3D science models

---

## For Math & Science Simulations

6. **Parametric surfaces** — rendering `z = f(x, y)` as a mesh; direct need for calculus and geometry sections
7. **ArrowHelper / AxesHelper** — visualizing vectors and coordinate systems (linear algebra)
8. **TextGeometry / HTML labels** — annotations on graphs and diagrams
9. **Dat.GUI or Leva** — sliders/inputs to tweak simulation parameters in real time
10. **Custom ShaderMaterial** — color maps (heat maps, gradient fields) for gradient descent and field visualizations

---

## Before Building the Component Library

11. **Responsive canvas** — handling resize and pixel ratio correctly
12. **InstancedMesh** — render thousands of identical objects cheaply (particle systems, numerical grids)
13. **Object grouping & transforms** — `THREE.Group`, local vs world space; essential for composable components
14. **Post-processing (EffectComposer)** — bloom, outlines for highlighted elements

---

## Suggested Practice Order

Each demo maps directly to a feature needed in the platform.

| # | Demo | Key concept |
|---|------|-------------|
| 01 | Basic Cube | Scene, materials, animation loop |
| 02 | OrbitControls | Camera interaction |
| 03 | Function plotter (`y = sin x`) | Lines, curves |
| 04 | Parametric surface (`z = sin(x²+y²)`) | Custom BufferGeometry |
| 05 | Hover highlight | Raycasting |
| 06 | Axes + vectors | ArrowHelper, linear algebra |
| 07 | Interactive param tuning | GUI controls |
| 08 | Color-mapped surface | Custom ShaderMaterial |
