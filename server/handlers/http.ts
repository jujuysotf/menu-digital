import type { HandlerRequest, HandlerResponse } from '../createApp.ts';

type NodeHandler = (req: HandlerRequest, res: HandlerResponse) => unknown;

function extractParamsFromPath(pathname: string): Record<string, string> {
  // Soporta /api/admin/items/:id y /api/admin/items/:id/(toggle-stock|price)
  const segments = pathname.split('/').filter(Boolean);
  if (segments[0] === 'api' && segments[1] === 'admin' && segments[2] === 'items' && segments[3]) {
    return { id: decodeURIComponent(segments[3]) };
  }
  return {};
}

export async function runNodeHandler(request: Request, handler: NodeHandler) {
  const url = new URL(request.url);
  let statusCode = 200;
  let payload: unknown = null;
  const responseHeaders = new Headers();

  const req: HandlerRequest = {
    params: extractParamsFromPath(url.pathname),
    query: Object.fromEntries(url.searchParams.entries()),
    headers: Object.fromEntries(request.headers.entries()),
    body: undefined,
  };

  if (request.method !== 'GET' && request.method !== 'HEAD') {
    try {
      req.body = await request.json();
    } catch {
      req.body = {};
    }
  }

  const res: HandlerResponse = {
    status(code: number) {
      statusCode = code;
      return this;
    },
    json(body: unknown) {
      payload = body;
      return this;
    },
    setHeader(name: string, value: string) {
      responseHeaders.set(name, value);
    },
  };

  await handler(req, res);
  responseHeaders.set('Content-Type', 'application/json; charset=utf-8');

  return new Response(JSON.stringify(payload), {
    status: statusCode,
    headers: responseHeaders,
  });
}
