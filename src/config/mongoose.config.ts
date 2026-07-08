import mongoose from "mongoose";
import { paginationModelPlugin } from "@/features/pagination/plugins/pagination.plugin";

mongoose.plugin(paginationModelPlugin.applyFacet);