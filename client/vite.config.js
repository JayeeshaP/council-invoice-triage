import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({ mode }) => {
  const target = loadEnv(mode, process.cwd()).VITE_API_TARGET || 'http://localhost:5000';
  return { plugins: [react()], server: { proxy: { '/api': target, '/uploads': target } } };
});
