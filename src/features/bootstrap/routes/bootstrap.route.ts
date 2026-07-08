import express from "express";
import { bootstrapController } from "../controllers/bootstrap.controller";
const router = express.Router();

router.get("/", bootstrapController.getBootstrapData);


export default router;
