import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

const local = (p: string) => fileURLToPath(new URL(`./node_modules/${p}`, import.meta.url));

export default defineConfig({
  resolve: {
    // db/schema.ts and contracts/zod/index.ts resolve these from this package.
    alias: [
      { find: /^drizzle-orm(\/.*)?$/, replacement: `${local('drizzle-orm')}$1` },
      { find: /^zod$/, replacement: local('zod') },
    ],
  },
  test: {
    include: ['tests/**/*.test.ts'],
    globalSetup: ['tests/global-setup.ts'],
    fileParallelism: false,
    testTimeout: 60_000,
    hookTimeout: 60_000,
  },
});
