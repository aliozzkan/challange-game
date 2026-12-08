import { defineConfig } from 'vite';
import { appVersion } from './version.mjs';

export default defineConfig({
    base: './',
    define: {
        __APP_VERSION__: JSON.stringify(appVersion())
    },
    build: {
        rollupOptions: {
            output: {
                manualChunks: {
                    phaser: ['phaser']
                }
            }
        },
    },
    server: {
        port: 8080
    }
});
