import express from "express";
import { createServer as createViteServer } from "vite";
import { exec } from "child_process";
import fs from "fs-extra";
import path from "path";
import os from "os";

async function startServer() {
  const app = express();
  const PORT = 3000;
  const CONFIG_FILE = path.join(process.cwd(), "custom_buttons.json");

  app.use(express.json());

  // --- API ROUTES ---

  // Execute shell command
  app.post("/api/execute", (req, res) => {
    const { command, cwd } = req.body;
    exec(command, { cwd: cwd || process.cwd() }, (error, stdout, stderr) => {
      res.json({
        stdout,
        stderr,
        error: error ? error.message : null,
        cwd: cwd || process.cwd()
      });
    });
  });

  // List directory contents
  app.get("/api/files", async (req, res) => {
    const targetPath = (req.query.path as string) || process.cwd();
    try {
      const items = await fs.readdir(targetPath);
      const details = await Promise.all(
        items.map(async (item) => {
          try {
            const fullPath = path.join(targetPath, item);
            const stats = await fs.stat(fullPath);
            return {
              name: item,
              isDirectory: stats.isDirectory(),
              size: stats.size,
              mtime: stats.mtime,
            };
          } catch (e) {
            return null;
          }
        })
      );
      res.json({
        path: targetPath,
        parent: path.dirname(targetPath),
        items: details.filter(Boolean),
      });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // File Operations
  app.post("/api/files/op", async (req, res) => {
    const { action, source, target } = req.body;
    try {
      if (action === "copy") await fs.copy(source, target);
      else if (action === "move") await fs.move(source, target);
      else if (action === "delete") await fs.remove(source);
      res.json({ success: true });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // Custom Buttons Config
  app.get("/api/config", async (req, res) => {
    try {
      const data = await fs.readJson(CONFIG_FILE);
      res.json(data);
    } catch {
      res.json({ "Allgemein": {} });
    }
  });

  app.post("/api/config", async (req, res) => {
    try {
      await fs.writeJson(CONFIG_FILE, req.body, { spaces: 2 });
      res.json({ success: true });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // System Info
  app.get("/api/sysinfo", (req, res) => {
    res.json({
      platform: os.platform(),
      release: os.release(),
      arch: os.arch(),
      cpus: os.cpus().length,
      totalMem: os.totalmem(),
      freeMem: os.freemem(),
      hostname: os.hostname(),
    });
  });

  // --- VITE MIDDLEWARE ---
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.join(process.cwd(), "dist")));
    app.get("*", (req, res) => {
      res.sendFile(path.join(process.cwd(), "dist/index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running at http://localhost:${PORT}`);
  });
}

startServer();
