import { adminUpdateBusinessHandler } from '../createApp.ts';
import { runNodeHandler } from './http.ts';

export function PUT(request: Request) {
  return runNodeHandler(request, adminUpdateBusinessHandler);
}
