import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  // tsconfig keeps `jsx: preserve` for Next; vitest must transform JSX itself.
  esbuild: { jsx: 'automatic' },
  resolve: {
    alias: [
      { find: '@', replacement: fileURLToPath(new URL('./src', import.meta.url)) },
      // See src/test/next-server-shim.ts for why this exists: Next's real
      // `next/server` pulls in a CJS-only dependency that breaks under
      // vitest's SSR module loading. Applies to both this app's own code and
      // (via `server.deps.inline` below) the published `@ima-jin/*` packages,
      // which also import `NextResponse` from `next/server`.
      // @ima-jin/config >=0.8.15 imports the explicit `next/server.js` specifier; a string alias
      // only matches the bare `next/server` key (or `next/server/…`), so it needs its own entry.
      { find: 'next/server.js', replacement: fileURLToPath(new URL('./src/test/next-server-shim.ts', import.meta.url)) },
      { find: 'next/server', replacement: fileURLToPath(new URL('./src/test/next-server-shim.ts', import.meta.url)) },
      // See src/test/next-headers-shim.ts — same rationale, for
      // `@ima-jin/auth-client`'s single-entrypoint import of `next/headers`'
      // request-scoped `cookies()`.
      { find: 'next/headers', replacement: fileURLToPath(new URL('./src/test/next-headers-shim.ts', import.meta.url)) },
      // pino/thread-stream `require('buffer')` / `require('assert')`. A UI dependency
      // pulls the userland `buffer@6` / `assert` packages into the pnpm store, and the
      // SSR dependency optimizer would resolve those names to them instead of to
      // Node's builtins (userland `buffer` has no `constants`, so thread-stream
      // crashes on import). Pin them to the builtins.
      { find: /^(buffer|assert)$/, replacement: 'node:$1' },
    ],
  },
  test: {
    environment: 'node',
    include: ['**/__tests__/**/*.test.{ts,tsx}'],
    // Component/page tests opt into jsdom with a `@vitest-environment jsdom` docblock;
    // everything else (routes, libs) stays on the node environment.
    setupFiles: ['./src/test/setup.ts'],
    exclude: ['node_modules/**', '.next/**'],
    server: {
      // Force these through Vite's own resolution pipeline instead of
      // handing them straight to Node's native loader (which is what
      // vitest does for externalized node_modules deps by default).
      deps: {
        inline: [/^@ima-jin\//],
      },
    },
    deps: {
      // Plain `server.deps.inline` above does not, on its own, route an
      // already-built ESM dependency's OWN internal bare-specifier imports
      // through Vite's resolver (and therefore never sees `resolve.alias`) —
      // Node's native loader still handles those directly. Esbuild's
      // dependency-optimizer pass, by contrast, uses Vite's real resolver
      // (including aliases) while pre-bundling, which is what actually gets
      // the `next/server` / `next/headers` aliases above applied inside
      // `@ima-jin/*`.
      optimizer: {
        ssr: {
          enabled: true,
          include: ['@ima-jin/auth', '@ima-jin/auth-client', '@ima-jin/auth-client/middleware', '@ima-jin/config', '@ima-jin/logger'],
        },
      },
    },
    coverage: {
      // lcov is what SonarCloud ingests (sonar.javascript.lcov.reportPaths).
      provider: 'v8',
      reporter: ['text-summary', 'lcov'],
      reportsDirectory: 'coverage',
      // `scripts/**` was missing here — scripts/import-legacy.ts has real
      // tests (scripts/__tests__/import-legacy.test.ts) but, since v8's
      // coverage report only lists files matched by `include`, none of that
      // coverage was ever surfaced to SonarCloud; the file silently read as
      // 0% covered instead.
      include: ['middleware.ts', 'app/**/*.ts', 'app/**/*.tsx', 'src/**/*.ts', 'src/**/*.tsx', 'scripts/**/*.ts', 'scripts/lib/**/*.mjs', 'scripts/ci-guard-db-pools.mjs', 'scripts/check-db-client-bundle.mjs'],
      exclude: [
        '**/__tests__/**',
        '**/*.test.ts',
        '**/*.test.tsx',
        'src/test/**',
        '**/*.d.ts',
        '**/.next/**',
        '**/node_modules/**',
      ],
    },
  },
});
