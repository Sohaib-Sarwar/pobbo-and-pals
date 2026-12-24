import { defineConfig } from 'vitest/config';
export default defineConfig({ resolve: { alias: { '@': import.meta.dirname, 'server-only': `${import.meta.dirname}/tests/empty.ts` } }, test: { include: ['tests/unit/**/*.test.ts'], environment: 'node' } });
