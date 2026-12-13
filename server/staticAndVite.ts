import express from "express";
import fs from "node:fs";
import path from "node:path";

const VITE_CLIENT_SHIM = `
const sheetsMap = new Map();
export function updateStyle(id, content) {
  let style = sheetsMap.get(id);
  if (!style) {
    style = document.createElement("style");
    style.setAttribute("type", "text/css");
    style.setAttribute("data-vite-dev-id", id);
    style.textContent = content;
    document.head.appendChild(style);
    sheetsMap.set(id, style);
  } else if (style.textContent !== content) {
    style.textContent = content;
  }
}
export function removeStyle(id) {
  const style = sheetsMap.get(id);
  if (style) {
    style.remove();
    sheetsMap.delete(id);
  }
}
export function createHotContext() {
  return {
    accept() {},
    dispose() {},
    prune() {},
    invalidate() {},
    on() {},
    off() {},
    send() {},
    data: {}
  };
}
export function injectQuery(url) { return url; }
export class ErrorOverlay extends HTMLElement {}
if (typeof customElements !== "undefined" && !customElements.get("vite-error-overlay")) {
  customElements.define("vite-error-overlay", ErrorOverlay);
}
`;

export async function registerStaticAndViteHandlers(
  app: express.Express
): Promise<void> {
  // AI Search & Crawler Discovery Files
  const publicDir = path.resolve(process.cwd(), "public");
  app.get("/llms.txt", (_req, res) => {
    const filePath = path.join(publicDir, "llms.txt");
    if (fs.existsSync(filePath)) {
      res.type("text/plain; charset=utf-8").sendFile(filePath);
    } else {
      res.status(404).type("text/plain").send("Not found");
    }
  });
  app.get("/robots.txt", (_req, res) => {
    const filePath = path.join(publicDir, "robots.txt");
    if (fs.existsSync(filePath)) {
      res.type("text/plain; charset=utf-8").sendFile(filePath);
    } else {
      res.status(404).type("text/plain").send("Not found");
    }
  });
  app.get("/sitemap.xml", (_req, res) => {
    const filePath = path.join(publicDir, "sitemap.xml");
    if (fs.existsSync(filePath)) {
      res.type("application/xml; charset=utf-8").sendFile(filePath);
    } else {
      res.status(404).type("text/plain").send("Not found");
    }
  });

  const isProd = process.env.NODE_ENV === "production";
  if (!isProd) {
    // WebSocket-free @vite/client shim for iframe previews with HMR disabled
    app.get("/@vite/client", (_req, res) => {
      res.type("application/javascript").send(VITE_CLIENT_SHIM);
    });

    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: false,
        ws: false,
      },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), "dist");
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get("*", (_req, res) => {
        res.sendFile(path.join(distDir, "index.html"));
      });
    }
  }
}
