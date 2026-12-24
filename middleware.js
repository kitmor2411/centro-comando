export const config = { matcher: '/:path*' };

const PAGINA = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="robots" content="noindex"><meta name="viewport" content="width=device-width,initial-scale=1"><title>404: NOT_FOUND</title><style>body{margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;font-family:system-ui,-apple-system,sans-serif;background:#fff;color:#111}main{max-width:320px;padding:24px}h1{font-size:22px;margin:0 0 8px}p{color:#555;margin:0 0 20px;line-height:1.5}code{font-size:13px;color:#555}</style></head><body><main><h1>This page doesn't exist</h1><p>It may have been moved, removed, or never existed.</p><code>404 NOT_FOUND</code></main></body></html>`;

// Rutas que SÍ se sirven en el dominio desnudo brookhorizons.com.
// Todo lo demás sigue dando 404. Añade aquí cada página nueva del ápex.
const PERMITIDAS = ['/ruta', '/diario'];

const permitida = (pathname) =>
  PERMITIDAS.some((p) => pathname === p || pathname.startsWith(p + '/'));

export default function middleware(request) {
  const { hostname, pathname } = new URL(request.url);
  if (hostname === 'brookhorizons.com' && !permitida(pathname)) {
    return new Response(PAGINA, {
      status: 404,
      headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' },
    });
  }
}
