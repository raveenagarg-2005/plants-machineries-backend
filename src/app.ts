import express from "express";
import cors from "cors";
import helmet from "helmet";
import cookieParser from "cookie-parser";
import ExpressMongoSanitize from "express-mongo-sanitize";
import swaggerUi from "swagger-ui-express";

import router from "./routes";
import { errorHandler, routeNotFound } from "./middlewares/error-handler.middleware";
import { specs } from "./config/swagger";
import { setupPlaceSessionConfig } from "./middlewares/session.middleware";
import path from "path";
import { apiResponseMiddleware } from "./middlewares/response.middleware";
import { ENV } from "./config/env.config";
import { paginationMiddleware } from "./features/pagination/middleware/pagination.middleware";
const app = express();

/* ---------- Security ---------- */
app.use(helmet());
app.use(ExpressMongoSanitize());
app.use(
  cors({
    origin: [
      "http://localhost:5173",
      "http://localhost:5174",
      "http://localhost:5175",
      "http://localhost:4173",

      "https://plant-machinery.web.app",
      "https://plant-and-machinery-admin.web.app",
      "https://client-plant-and-machinery.web.app",
      "https://admin-plant-and-machinery.web.app",
      "https://admin-plant-machinery.web.app",
      "https://client-plant-machinery.web.app",
      "https://steelplantandmachinery.mexxiss.com",
      "https://admin.steelplantandmachinery.mexxiss.com",
      "https://admin.stage.steelplantandmachinery.mexxiss.com",
      "https://stage.steelplantandmachinery.mexxiss.com",
    ],
    credentials: true,
  }),
);

const publicPath = ENV.IS_PROD
  ? path.join(process.cwd(), "dist/public")
  : path.join(process.cwd(), "src/public");


app.use("/public", express.static(publicPath));
app.disable("etag");

/* ---------- Webhook (RAW) ---------- */
app.use(
  "/api/v1/user/subscriptions/webhook",
  express.raw({ type: "application/json" }),
);

/* ---------- Parsers ---------- */
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

/* ---------- Infra ---------- */
app.set("trust proxy", 1);

/* ---------- populated session options ---------- */
const sessionOptions = setupPlaceSessionConfig(app);
sessionOptions.attachPreSessionOptions();
sessionOptions.initializeSessionOptions();

/* ---------- Server Health ---------- */
app.get("/", (_, res) => {
  res.status(200).json({
    ok: true,
    message: "Server is running",
    uptime: process.uptime(),
  });
});

/* ---------- Server endpoint version Health ---------- */
app.get("/api/v1/health", (_, res) => {
  res.status(200).json({
    ok: true,
    message: "API v1 is running",
    version: "v1",
    uptime: process.uptime(),
  });
});
/* ---------- Docs ---------- */
app.use("/api-docs", swaggerUi.serve, swaggerUi.setup(specs));

/*----------Populated business logic options -----*/
app.use(paginationMiddleware.parseQueryOptions);

app.use(apiResponseMiddleware);

/* ---------- Routes ---------- */
app.use("/api/v1", router);

/* ---------- 404 ---------- */
app.use("*", routeNotFound);

sessionOptions.initializeAutoCleanupSession();

/* ---------- Errors (LAST) ---------- */
app.use(errorHandler);

export default app;
