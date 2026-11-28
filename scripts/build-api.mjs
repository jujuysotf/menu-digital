import * as esbuild from 'esbuild';

await esbuild.build({
  entryPoints: {
    index: 'server/vercelEntry.ts',
  },
  bundle: true,
  platform: 'node',
  format: 'esm',
  packages: 'external',
  outdir: 'api',
});
