import "dotenv/config";
import express from "express";
import { applySecurityMiddleware } from "./server/middleware/security.ts";
import { registerAdminAndCommunityRoutes } from "./server/routes/adminAndCommunityRoutes.ts";
import { registerGroundedRoutes } from "./server/routes/groundedRoutes.ts";
import { registerHealthAndBenchmarkRoutes } from "./server/routes/healthAndBenchmarks.ts";
import { registerInferenceRoutes } from "./server/routes/inferenceRoutes.ts";
import { registerMonetizationRoutes } from "./server/routes/monetizationRoutes.ts";
import { registerPlatformRoutes } from "./server/routes/platformRoutes.ts";
import { startAgentScheduler } from "./server/scheduler.ts";
import { registerStaticAndViteHandlers } from "./server/staticAndVite.ts";

async function startServer() {
  const app = express();

  applySecurityMiddleware(app);

  registerHealthAndBenchmarkRoutes(app);
  registerMonetizationRoutes(app);
  registerAdminAndCommunityRoutes(app);
  registerGroundedRoutes(app);
  registerPlatformRoutes(app);
  registerInferenceRoutes(app);

  await registerStaticAndViteHandlers(app);

  const port = Number(process.env.PORT) || 3000;
  app.listen(port, "0.0.0.0", () => {
    console.log(`WurieAI full-stack server running on http://0.0.0.0:${port}`);
    startAgentScheduler();
  });
}

startServer().catch((err) => {
  console.error("Failed to start WurieAI server:", err);
  process.exit(1);
});
