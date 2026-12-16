import { defineConfig } from "vite";
import fs from "node:fs";
import path from "node:path";

function assetsFolder() {
  const root = path.resolve("assets");
  const types = {
    ".svg": "image/svg+xml",
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".png": "image/png",
    ".webp": "image/webp",
    ".ico": "image/x-icon",
  };

  return {
    name: "assets-folder",
    configureServer(server) {
      server.middlewares.use("/assets", (req, res, next) => {
        try {
          const rel = decodeURIComponent((req.url || "/").split("?")[0]).replace(/^\/+/, "");
          const filePath = path.normalize(path.join(root, rel));
          if (!filePath.startsWith(root + path.sep) && filePath !== root) return next();
          if (!fs.existsSync(filePath) || !fs.statSync(filePath).isFile()) return next();
          const ext = path.extname(filePath).toLowerCase();
          res.setHeader("Content-Type", types[ext] || "application/octet-stream");
          fs.createReadStream(filePath).pipe(res);
        } catch {
          next();
        }
      });
    },
    closeBundle() {
      fs.cpSync(root, path.resolve("dist/assets"), { recursive: true });
    },
  };
}

export default defineConfig({
  plugins: [assetsFolder()],
  server: { port: 5173, host: "0.0.0.0", strictPort: true },
  preview: { port: 4173, host: "0.0.0.0", strictPort: true },
});
