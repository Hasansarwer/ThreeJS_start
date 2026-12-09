import { defineConfig } from 'vite'
import { resolve } from 'path'

export default defineConfig({
    build: {
        rollupOptions: {
            input: {
                main: resolve(__dirname, 'index.html'),
                basic: resolve(__dirname, 'basic/index.html'),
                orbit: resolve(__dirname, 'orbit/index.html'),
                lines: resolve(__dirname, 'lines/index.html'),
                surface: resolve(__dirname, 'surface/index.html'),
                helpers: resolve(__dirname, 'helpers/index.html'),
                raycasting: resolve(__dirname, 'raycasting/index.html'),
                lights: resolve(__dirname, 'lights/index.html'),
                gui:    resolve(__dirname, 'gui/index.html'),
                shader:     resolve(__dirname, 'shader/index.html'),
                responsive: resolve(__dirname, 'responsive/index.html'),
                instanced:  resolve(__dirname, 'instanced/index.html'),
                groups:     resolve(__dirname, 'groups/index.html'),
                postfx:     resolve(__dirname, 'postfx/index.html'),
                scene: resolve(__dirname, 'scene/index.html'),
                text: resolve(__dirname, 'text/index.html'),
                fluid:      resolve(__dirname, 'fluid/index.html'),
            },
        },
    },
})
