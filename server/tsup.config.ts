import { defineConfig } from 'tsup'

export default defineConfig({
  entry: ['src/index.ts'],
  format: ['esm'],
  platform: 'node',
  target: 'node20',
  outDir: 'dist',
  clean: true,
  // shared es código TS fuente: se empaqueta dentro del server.
  noExternal: ['@mafioocchi/shared'],
})
