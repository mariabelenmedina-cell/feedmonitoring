import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const projectRoot = path.dirname(fileURLToPath(import.meta.url));
const fontawesomeStubPath = path.resolve(
  projectRoot,
  'src/shims/fontawesomeProIcons.js',
);

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@fortawesome/pro-solid-svg-icons': fontawesomeStubPath,
      '@fortawesome/pro-regular-svg-icons': fontawesomeStubPath,
      '@fortawesome/pro-duotone-svg-icons': fontawesomeStubPath,
    },
  },
  server: {
    host: '127.0.0.1',
    port: 5174,
    strictPort: true,
    allowedHosts: ['dev.groovinads.com'],
  },
});
