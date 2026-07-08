import winston from "winston";
import path from "path";
import fs from "fs";

// Define the logs directory
const logDir = "logs";

// Create the directory if it doesn't exist
if (!fs.existsSync(logDir)) {
  fs.mkdirSync(logDir, { recursive: true });
}

export const logger = winston.createLogger({
  level: "info",
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.json()
  ),
  transports: [
    new winston.transports.File({
      filename: path.join(logDir, "error.log"),
      level: "error",
    }),
    new winston.transports.File({
      filename: path.join(logDir, "combined.log"),
    }),
    new winston.transports.Console(),
  ],
});

// Optional: Add different log files for different purposes
export const createLoggerWithCustomDir = (customDir = "logs") => {
  // Ensure custom directory exists
  if (!fs.existsSync(customDir)) {
    fs.mkdirSync(customDir, { recursive: true });
  }

  return winston.createLogger({
    level: "info",
    format: winston.format.combine(
      winston.format.timestamp(),
      winston.format.json()
    ),
    transports: [
      new winston.transports.File({
        filename: path.join(customDir, "error.log"),
        level: "error",
      }),
      new winston.transports.File({
        filename: path.join(customDir, "combined.log"),
      }),
      new winston.transports.File({
        filename: path.join(customDir, "debug.log"),
        level: "debug",
      }),
      new winston.transports.Console({
        format: winston.format.combine(
          winston.format.colorize(),
          winston.format.simple()
        ),
      }),
    ],
  });
};
