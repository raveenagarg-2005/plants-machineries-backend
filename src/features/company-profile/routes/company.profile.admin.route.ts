import { Router } from "express";
import { companyProfileController } from "../controllers/company.profile.controller";
const router = Router();
// Company profile
router.get(
    '/', companyProfileController.getAllCompaniesProfileCommon);

router.get(
    '/:companyId',
    companyProfileController.getCompanyByIdWithFilterOptions
);


export default router;
