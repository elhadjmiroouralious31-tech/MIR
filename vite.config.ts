import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import tsconfigPaths from 'vite-tsconfig-paths';
import { TanStackRouterVite } from '@tanstack/router-plugin/vite';
import { cloudflare } from '@cloudflare/vite-plugin';

// استخدم متغيرات البيئة للتمييز بين المنصات
const isCloudflare = process.env.CF_PAGES === 'true' || process.env.USE_CLOUDFLARE === 'true';
const isVercel = process.env.VERCEL === '1';

export default defineConfig({
  plugins: [
    TanStackRouterVite(),
    react(),
    tailwindcss(),
    tsconfigPaths(),
    // فقط إذا كنا على Cloudflare نضيف هذا المكون الإضافي
    ...(isCloudflare ? [cloudflare()] : []),
  ],
  server: {
    port: 3000,
    strictPort: false,
    host: true,
  },
  build: {
    outDir: 'dist',
    sourcemap: true,
  },
  // تعريف المتغيرات البيئية التي ستُمرر للعميل
  define: {
    'process.env.VERCEL': JSON.stringify(isVercel),
    'process.env.CF_PAGES': JSON.stringify(isCloudflare),
  },
});