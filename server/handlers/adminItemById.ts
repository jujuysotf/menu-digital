import { adminDeleteItemHandler, adminUpdateItemHandler } from '../createApp.ts';
import { runNodeHandler } from './http.ts';

export function PUT(request: Request) {
  return runNodeHandler(request, adminUpdateItemHandler);
}

export function DELETE(request: Request) {
  return runNodeHandler(request, adminDeleteItemHandler);
}
