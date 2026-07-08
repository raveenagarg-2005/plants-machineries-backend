import { SellerCompanyUpdateTypeValue } from "@/utils/validations/updateSellerCompanyProfileSchema";
import { companyProfileMangementService } from "../services/company.profile.managment.service";
import { companyProfileRegistrationService } from "../services/company.profile.registration";
import { Request, Response } from "express";
import { validateObjectId } from "@/utils/mongo.helper";
import { companyProfileService } from "../services/company.profile.service";

class CompanyProfileController {
    async initateRequestForm(req: Request, res: Response) {

        const userId = req.user._id
        const payload = req.body;
        await companyProfileRegistrationService.initateRequestForm({
            payload,
            userId
        })
        return res.sendApiResponse({
            statusCode: 201,
            message: "Your seller application has been submitted successfully.",
        });
    }

    async updateRequestForm(req: Request, res: Response) {
        const userId = req.user._id
        const payload = req.body;
        await companyProfileRegistrationService.updateRequestForm({
            payload,
            userId
        })
        return res.sendApiResponse({
            message: "Your seller application has been updated successfully.",
        });
    }


    async updateCompanyProfile(req: Request, res: Response) {
        const { type, payload } = req.body as {
            type: SellerCompanyUpdateTypeValue;
            payload: any;
        };
        const userId = req.user._id;

        await companyProfileMangementService.updateCompanyProfile({
            sellerId: userId,
            payload,
            type
        })

        return res.sendApiResponse({
            message: "Company profile updated successfully.",
        });
    }

    async deleteCertificateByCertificateId(req: Request, res: Response) {
        const userId = req.user._id;

        const certificateId = validateObjectId(req.params.certificateId);


        await companyProfileMangementService.deleteCertificateByCertificateId({
            certificateId,
            sellerId: userId
        })


        return res.sendApiResponse({
            message: "Company certificate deleted successfully.",
        })
    }

    async updateCertificateByCertificateId(req: Request, res: Response) {
        const userId = req.user._id;

        const certificateId = validateObjectId(req.params.certificateId);

        const payload = req.body;


        await companyProfileMangementService.updateCertificateByCertificateId({
            certificateId,
            sellerId: userId,
            payload
        })

        return res.sendApiResponse({
            message: "Company certificate updated successfully.",
        });
    }



    async getMyCompanyProfile(req: Request, res: Response) {
        const userId = req.user._id

        const result = await companyProfileService.getMyCompanyProfile({
            sellerId: userId
        })

        return res.sendApiResponse({
            data: result.data,
            message: result.message
        })
    }




    async getAllCompaniesProfileCommon(req: Request, res: Response) {

        const result = await companyProfileService.getAllCompaniesProfileCommon({
            queryFilter: req.query,
            requestOrigin: req.sessionOptions.requestOrigin
        })

        return res.sendApiResponse({
            raw: true,
            data: result
        })

    }

    async getCompanyByIdWithFilterOptions(req: Request, res: Response) {

        const companyId = validateObjectId(req.params?.companyId);

        const result = await companyProfileService.getCompanyByIdWithFilterOptions({
            companyId
        })


        return res.sendApiResponse({
            data: result
        })

    }


    async getMachineryBySellerId(req: Request, res: Response) {


        const companyId = validateObjectId(req.params?.companyId);

        const result = await companyProfileService.getMachineryBySellerId({
            companyId,
            queryFilter: req.query
        })


        return res.sendApiResponse({
            data: result,
            raw: true
        })



    }

    async getCompanyMachineryOptions(req: Request, res: Response) {

        const companyId = validateObjectId(req.params?.companyId);

        const result = await companyProfileService.getCompanyMachineryOptions({
            companyId,
            queryFilter: req.query
        })


        return res.sendApiResponse({
            data: result,
            raw: true
        })
    }





    async processCompanyRegistrationRequest(req: Request, res: Response) {
        const requestId = validateObjectId(req.params.requestId);
        const { status, rejectReason } = req.body;
        await companyProfileRegistrationService.processCompanyRegistrationRequest({
            companyId: requestId,
            payload: { status, rejectReason }
        })

        return res.sendApiResponse({
            message: "Seller company status updated successfully."
        })

    }
}


export const companyProfileController = new CompanyProfileController();
