import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// The compiled page lands in build/, the same place the repo has always shipped it,
// with stable file names (index.html, city.js, city.css) so it can be served as-is.
export default defineConfig({
    plugins: [react()],
    base: './',
    build: {
        outDir: 'build',
        emptyOutDir: true,
        target: 'es2020',
        rollupOptions: {
            output: {
                entryFileNames: 'city.js',
                chunkFileNames: '[name].js',
                assetFileNames: info => {
                    const names = (info as any).names || [(info as any).name || ''];
                    return names.some((n: string) => n.endsWith('.css')) ? 'city.css' : 'assets/[name][extname]';
                },
            },
        },
    },
    server: { port: 5173, host: true },
    preview: { port: 8000, host: true },
});
