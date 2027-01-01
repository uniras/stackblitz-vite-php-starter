import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { normalizePath } from 'vite';
import { PHP, PHPRequestHandler } from '@php-wasm/universal';
import { loadNodeRuntime, createNodeFsMountHandler } from '@php-wasm/node';

export default function phpWasm({ version = '8.4' } = {}) {
  return [devServer(version), buildIndex()];
}

// Dev: run .php files with PHP (WASM).
function devServer(version) {
  return {
    name: 'php-wasm:dev',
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
        const isIndex =
          pathname === '/index.php' ||
          (pathname === '/' && existsSync(join(publicDir, 'index.php')));
        if (!isIndex && !pathname.endsWith('.php')) return next();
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
          let body = result.bytes;
          const type = String(result.headers['content-type'] ?? '');
          if (isIndex && type.startsWith('text/html')) {
            // Let Vite inject its client (HMR) into the page PHP has built.
            body = await server.transformIndexHtml(req.url, result.text);
            delete result.headers['content-length'];
          }
          res.writeHead(result.httpStatusCode, result.headers);
          res.end(body);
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

// Build: hide PHP code from Vite, bundle public/index.php as if it were
// index.html, then put the PHP code back and write dist/index.php.
function buildIndex() {
  const blocks = [];
  let source;
  let entry;
  return {
    name: 'php-wasm:build',
    apply: 'build',
    enforce: 'post',
    config(config) {
      const root = config.root ?? process.cwd();
      source = join(root, config.publicDir || 'public', 'index.php');
      if (!existsSync(source)) return;
      entry = normalizePath(join(root, 'index.html'));
      return { build: { rollupOptions: { input: entry } } };
    },
    resolveId: {
      order: 'pre',
      handler: (id) => (entry && normalizePath(id) === entry ? entry : null),
    },
    load: {
      order: 'pre',
      handler(id) {
        if (!entry || id !== entry) return;
        return readFileSync(source, 'utf8').replace(
          /<\?(?:php\b|=)[\s\S]*?(?:\?>|$)/g,
          (code) => `<!--php:${blocks.push(code) - 1}-->`
        );
      },
    },
    generateBundle: {
      order: 'post',
      handler(_, bundle) {
        const html = bundle['index.html'];
        if (!entry || !html) return;
        delete bundle['index.html'];
        this.emitFile({
          type: 'asset',
          fileName: 'index.php',
          source: String(html.source).replace(
            /<!--php:(\d+)-->/g,
            (_, i) => blocks[i]
          ),
        });
      },
    },
  };
}
