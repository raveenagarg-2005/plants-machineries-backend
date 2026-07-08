import dotenv from "dotenv";
dotenv.config();
import "express-async-errors";
import "./config/mongoose.config";
import app from "./app";
import { ENV } from "./config/env.config";
import http from "http";
import { startSocketEngine } from "./sockets/socketServer";
import { auctionPublisher } from "./features/auction/sockets/services/auction.socket.service";
import { startAgenda, getAgenda } from "./config/agenda";
import connectDB from "./config/database";
import { FileCleanupJob } from "./features/file/jobs/file.jobs";
import { startAuctionLifecycleScheduler } from "./features/auction/cron/auction-lifecycle.cron";

const port = ENV.PORT;
const server = http.createServer(app);

const webSocketIO = startSocketEngine(server);
auctionPublisher.setIO(webSocketIO);

async function bootstrap() {
  try {
    await connectDB();
    console.log("✅ MongoDB connected");
    await startAgenda();
    await FileCleanupJob.init();
    startAuctionLifecycleScheduler()

    server.listen(port, () => {
      console.log(`🚀 Server running in ${ENV.NODE_ENV} mode on port ${port}`);
    });

  } catch (error) {
    console.error("❌ Failed to start application, Database is unreachable", error);
    process.exit(1);
  }
}


async function shutdown(signal: string) {
  console.log(`🛑 ${signal} received`);
  try {
    const agenda = getAgenda();
    if (agenda) await agenda.stop();
  } catch (err) {
    console.error("❌ Error stopping agenda:", err);
  }
  server.close(() => {
    console.log("✅ Server closed gracefully");
    process.exit(0);
  });
}

process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("SIGINT", () => shutdown("SIGINT"));

bootstrap();

export { webSocketIO };
