import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({ mode }) => {
  const envDir = process.cwd();
  const env = loadEnv(mode, envDir);
  const api = URL.canParse(env.VITE_SUPABASE_URL || '')
    ? new URL(env.VITE_SUPABASE_URL).origin
    : '';
  const policy = [
    "default-src 'self'",
    "base-uri 'none'",
    "object-src 'none'",
    "frame-ancestors 'none'",
    "form-action 'self'",
    "img-src 'self' data:",
    "style-src 'self'",
    `connect-src 'self'${api ? ` ${api}` : ''}`,
  ];
  return {
    root: 'client',
    envDir,
    plugins: [react()],
    build: {
      outDir: mode === 'demo' ? '../dist/demo' : '../dist/client',
      emptyOutDir: true,
      rollupOptions: {
        output: {
          manualChunks: (id) =>
            mode !== 'demo' && id.includes('/node_modules/@supabase/') ? 'supabase' : undefined,
        },
      },
    },
    preview: {
      headers: {
        'Content-Security-Policy': policy.join('; '),
        'Referrer-Policy': 'no-referrer',
        'X-Content-Type-Options': 'nosniff',
        'X-Frame-Options': 'DENY',
        'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
        'Cross-Origin-Embedder-Policy': 'require-corp',
        'Cross-Origin-Opener-Policy': 'same-origin',
        'Cross-Origin-Resource-Policy': 'same-origin',
      },
    },
  };
});
