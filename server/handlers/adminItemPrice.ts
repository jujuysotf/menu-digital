import { adminUpdatePriceHandler } from '../createApp.ts';
import { runNodeHandler } from './http.ts';

export function PATCH(request: Request) {
  return runNodeHandler(request, adminUpdatePriceHandler);
}
