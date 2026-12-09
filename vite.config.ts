import { defineConfig, type Plugin } from 'vite';
import { PROJECT_ID_PATH, projectId } from './tools/project-id.mjs';

// lets tools/start.mjs tell this folder's dev server from another copy of the engine
const projectIdEndpoint: Plugin = {
  name: 'project-id',
  configureServer(server) {
    server.middlewares.use(PROJECT_ID_PATH, (_req, res) => { res.end(projectId); });
  },
};

// the build's id: baked into the scripts and written to version.json, so an old page kept by the browser
// notices the site was updated (old scripts reading new pack data silently drop new effects)
const buildId = Date.now().toString(36);
const versionFile: Plugin = {
  name: 'version-file',
  apply: 'build',
  generateBundle() { this.emitFile({ type: 'asset', fileName: 'version.json', source: JSON.stringify({ id: buildId }) }); },
};

// base './' so the build works under any GitHub Pages sub-path (https://<user>.github.io/<repo>/)
// two pages: index.html (the game) and editor.html (the editor)
export default defineConfig({
  base: './',
  plugins: [projectIdEndpoint, versionFile],
  define: { __BUILD_ID__: JSON.stringify(buildId) },
  build: {
    target: 'es2022',
    outDir: 'dist',
    assetsInlineLimit: 0,
    rollupOptions: { input: { game: 'index.html', editor: 'editor.html' } },
  },
});
