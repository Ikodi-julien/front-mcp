import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// https://vitejs.dev/config/
export default defineConfig({
    plugins: [react()],
    build: {
        outDir: 'dist',
        assetsDir: 'assets',
        sourcemap: true,
    },
    server: {
        port: 5173,
        watch: {
            ignored: ['**/src/todo-ln/**'],
        },
        proxy: {
            // Proxy les appels MCP vers le serveur Express
            '/mcp': {
                target: 'http://localhost:3210',
                changeOrigin: true,
            },
        },
    },
});
