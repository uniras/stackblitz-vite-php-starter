import { defineConfig } from 'vite';
import phpWasm from './vite-plugin-php-wasm.js';

export default defineConfig({
  plugins: [phpWasm()],
});
