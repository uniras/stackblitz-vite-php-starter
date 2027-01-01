import { PHP, PHPRequestHandler } from '@php-wasm/universal';
import { loadNodeRuntime, createNodeFsMountHandler } from '@php-wasm/node';

export default function phpWasm({ version = '8.4' } = {}) {
  return {
    name: 'php-wasm',
    apply: 'serve',
    configureServer(server) {
      const { root, publicDir } = server.config;
      const handler = new PHPRequestHandler({
        documentRoot: publicDir,
        absoluteUrl: `http://localhost:${server.config.server.port}`,
        cookieStore: false,
        maxPhpInstances: 1,
        phpFactory: async () => {
          const php = new PHP(
            await loadNodeRuntime(version, { emscriptenOptions: { processId: 1 } })
          );
          php.mkdir(root);
          await php.mount(root, createNodeFsMountHandler(root));
          php.chdir(root);
          return php;
        },
      });

      server.watcher.on('change', (file) => {
        if (file.endsWith('.php')) server.ws.send({ type: 'full-reload' });
      });

      server.middlewares.use(async (req, res, next) => {
        const { pathname } = new URL(req.url, 'http://localhost');
        if (!pathname.endsWith('.php')) return next();
        try {
          const chunks = [];
          for await (const chunk of req) chunks.push(chunk);
          const result = await handler.request({
            method: req.method,
            url: req.url,
            headers: Object.fromEntries(
              Object.entries(req.headers).map(([k, v]) => [k, String(v)])
            ),
            body: new Uint8Array(Buffer.concat(chunks)),
          });
          res.writeHead(result.httpStatusCode, result.headers);
          res.end(result.bytes);
          if (result.errors) server.config.logger.error(result.errors);
        } catch (e) {
          server.config.logger.error(String(e));
          res.writeHead(500, { 'content-type': 'text/html; charset=utf-8' });
          res.end(e.response?.bytes ?? 'Internal Server Error');
        }
      });
    },
  };
}
