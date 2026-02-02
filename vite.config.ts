import { jsxLocPlugin } from "@builder.io/vite-plugin-jsx-loc";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import path from "node:path";
import { defineConfig } from "vite";

// Small plugin to ignore requests to /.well-known/* which some browsers
// proxy for devtools and which can produce Vite JSON parse warnings.
const ignoreWellKnown = () => ({
  name: 'ignore-well-known',
  configureServer(server: any) {
    server.middlewares.use((req: any, res: any, next: any) => {
      try {
        if (req && req.url && req.url.startsWith('/.well-known/')) {
          res.statusCode = 404;
          res.end();
          return;
        }
      } catch (e) {
        // ignore
      }
      next();
    });
  }
});

const plugins = [ignoreWellKnown(), react(), tailwindcss(), jsxLocPlugin()];

export default defineConfig({
  plugins,
  resolve: {
    alias: {
      "@": path.resolve(import.meta.dirname, "client", "src"),
      "@shared": path.resolve(import.meta.dirname, "shared"),
      "@assets": path.resolve(import.meta.dirname, "attached_assets"),
    },
  },
  envDir: path.resolve(import.meta.dirname),
  root: path.resolve(import.meta.dirname, "client"),
  publicDir: path.resolve(import.meta.dirname, "client", "public"),
  build: {
    outDir: path.resolve(import.meta.dirname, "dist/public"),
    emptyOutDir: true,
  },
  server: {
    host: true,
    allowedHosts: [
      "localhost",
      "127.0.0.1",
    ],
    fs: {
      strict: true,
      deny: ["**/.*"],
    },
  },
});
