import { adminBootstrapHandler } from '../createApp.ts';
import { runNodeHandler } from './http.ts';

export function POST(request: Request) {
  return runNodeHandler(request, adminBootstrapHandler);
}
