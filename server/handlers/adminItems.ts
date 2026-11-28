import { adminCreateItemHandler } from '../createApp.ts';
import { runNodeHandler } from './http.ts';

export function POST(request: Request) {
  return runNodeHandler(request, adminCreateItemHandler);
}
