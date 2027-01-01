# stackblitz-vite-php-starter

[![Open in StackBlitz](https://developer.stackblitz.com/img/open_in_stackblitz.svg)](https://stackblitz.com/github/uniras/stackblitz-vite-php-starter)

A TypeScript frontend and a PHP backend on a single Vite dev server. No PHP installation required: PHP runs as WebAssembly, powered by [@php-wasm/node](https://www.npmjs.com/package/@php-wasm/node).

## Getting started

```bash
npm install
npm run dev
```

## Usage

- Write your frontend in `src/`.
- Put your PHP files in `public/`, and call them from TypeScript:

```ts
const res = await fetch('/api/counter.php');
```

- Saving a `.php` file reloads the browser.
- Keep shared PHP code and SQLite files outside `public/`.

To change the PHP version, edit `vite.config.js`:

```js
plugins: [phpWasm({ version: '8.3' })],
```

## Build

```bash
npm run build
```

`dist/` contains the built frontend together with your `.php` files. Serve it as the document root of a regular PHP server.

The sample API stores its SQLite database one level above the document root, so that directory must be writable. Anything else you keep outside `public/` is not copied to `dist/` and must be deployed separately.

## How it works

`vite-plugin-php-wasm.js` passes requests for URLs ending in `.php` to PHP. Vite handles everything else. The plugin is only active in the dev server.

## Limitations

- Only URLs ending in `.php` reach PHP. Front controller routing, as used by Laravel, is not supported.
- File locking is stubbed (`fs-ext-stub`), because native modules may not load on StackBlitz. Do not write to the same SQLite file from multiple processes.
- Sessions are lost when the dev server restarts.
- The dev server is for development only.
