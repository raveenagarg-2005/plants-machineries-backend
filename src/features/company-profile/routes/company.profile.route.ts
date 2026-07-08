import { Router } from "express";
import { companyProfileController } from "../controllers/company.profile.controller";
import { validateInputDto } from "@/middlewares/validateInputDto";
import { certificationSchema, updateSellerCompanyProfileSchema } from "@/utils/validations/updateSellerCompanyProfileSchema";



const router = Router();
// Company profile
router.get(
    '/', companyProfileController.getMyCompanyProfile);

router.patch(
    '/',
    validateInputDto({ body: updateSellerCompanyProfileSchema }),
    companyProfileController.updateCompanyProfile
);

// Certificates
router.patch(
    '/certificates/:certificateId',
    validateInputDto({ body: certificationSchema }),
    companyProfileController.updateCertificateByCertificateId
);

router.delete(
    '/certificates/:certificateId',
    companyProfileController.deleteCertificateByCertificateId
);


export default router;
