import { menuGetHandler } from '../createApp.ts';
import { runNodeHandler } from './http.ts';

export function GET(request: Request) {
  return runNodeHandler(request, menuGetHandler);
}
