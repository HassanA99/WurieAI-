import express from "express";

const MULTIMODAL_ROUTES = new Set([
  "/api/v1/chat/completions",
  "/api/v1/audio/transcriptions",
  "/api/v1/studio/dub",
  "/api/v1/documents/extract",
  "/api/community/contributions",
  "/api/agents/run",
]);

export function applySecurityMiddleware(app: express.Express): void {
  app.disable("x-powered-by");
  app.set("trust proxy", 1);

  const isProdEnv = process.env.NODE_ENV === "production";

  app.use((_req, res, next) => {
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
    res.setHeader(
      "Permissions-Policy",
      "camera=(), geolocation=(), microphone=(self)"
    );
    res.setHeader(
      "Content-Security-Policy",
      [
        "default-src 'self'",
        `script-src 'self' 'unsafe-inline'${isProdEnv ? "" : " 'unsafe-eval'"} https://apis.google.com https://www.gstatic.com https://accounts.google.com https://*.firebaseapp.com`,
        "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
        "font-src 'self' data: https://fonts.gstatic.com",
        "img-src 'self' data: blob: https:",
        "media-src 'self' data: blob:",
        "connect-src 'self' https://*.googleapis.com https://*.firebaseio.com https://*.firebaseapp.com https://accounts.google.com wss:",
        "frame-src 'self' https://accounts.google.com https://*.firebaseapp.com",
        "worker-src 'self' blob:",
        "manifest-src 'self'",
        "object-src 'none'",
        "base-uri 'self'",
      ].join("; ")
    );
    if (isProdEnv) {
      res.setHeader(
        "Strict-Transport-Security",
        "max-age=31536000; includeSubDomains"
      );
    }
    next();
  });

  const standardJsonParser = express.json({ limit: "256kb" });
  const multimodalJsonParser = express.json({ limit: "10mb" });
  const whatsappJsonParser = express.json({
    limit: "1mb",
    verify: (req, _res, buf) => {
      (req as express.Request & { rawBody?: Buffer }).rawBody = buf;
    },
  });

  app.use((req, res, next) => {
    if (req.path === "/api/webhooks/whatsapp") {
      return whatsappJsonParser(req, res, next);
    }
    const isKbDocUpload =
      req.path.startsWith("/api/knowledge-bases/") &&
      req.path.endsWith("/documents");
    return (
      MULTIMODAL_ROUTES.has(req.path) || isKbDocUpload
        ? multimodalJsonParser
        : standardJsonParser
    )(req, res, next);
  });
}
