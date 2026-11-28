import fs from 'node:fs';
import * as esbuild from 'esbuild';

fs.rmSync('api', { recursive: true, force: true });

await esbuild.build({
  entryPoints: {
    health: 'server/handlers/health.ts',
    menu: 'server/handlers/menu.ts',
    'admin/status': 'server/handlers/adminStatus.ts',
    'admin/bootstrap': 'server/handlers/adminBootstrap.ts',
    'admin/login': 'server/handlers/adminLogin.ts',
    'admin/verify': 'server/handlers/adminVerify.ts',
    'admin/daily-config': 'server/handlers/adminDailyConfig.ts',
    'admin/business': 'server/handlers/adminBusiness.ts',
    'admin/items': 'server/handlers/adminItems.ts',
    'admin/items/[id]': 'server/handlers/adminItemById.ts',
    'admin/items/[id]/toggle-stock': 'server/handlers/adminItemToggleStock.ts',
    'admin/items/[id]/price': 'server/handlers/adminItemPrice.ts',
  },
  bundle: true,
  platform: 'node',
  format: 'esm',
  packages: 'external',
  outdir: 'api',
});
