import express from "express";
// import companyDetailController from "../../controllers/common/companyDetail.controller";
import { companyProfileController } from "../controllers/company.profile.controller";
const router = express.Router();

router.get("/list", companyProfileController.getAllCompaniesProfileCommon);

router.get("/:companyId", companyProfileController.getCompanyByIdWithFilterOptions);

router.get("/:companyId/machineries", companyProfileController.getMachineryBySellerId)
router.get("/:companyId/machineries/options", companyProfileController.getCompanyMachineryOptions)


export default router;
