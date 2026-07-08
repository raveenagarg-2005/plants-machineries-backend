import { CompanyProfileModel } from "../../../features/company-profile/models/company.profile.model";
import { BadRequestError, NotFoundError } from "../../../helper/error-handler/ApiError";
import { SellerCompanyUpdateTypeValue } from "../../../utils/validations/updateSellerCompanyProfileSchema";
import { withMongoTransaction } from "../../../utils/mongo.helper";
import { MongoObjectId } from "@/types/mongo/mongo.type";
class CompanyProfileMangementService {


    async updateCompanyProfile(options: {
        sellerId: MongoObjectId, type: SellerCompanyUpdateTypeValue, payload: any
    }) {
        const { sellerId, payload, type } = options ?? {}

        // const { type, payload } = req.body as {
        //     type: SellerCompanyUpdateTypeValue;
        //     payload: any;
        // };

        const companyProfile = await CompanyProfileModel
            .findOne({ seller_id: sellerId })
            .select("_id");

        if (!companyProfile) {
            throw new NotFoundError("Company Profile not found.");
        }

        let updateQuery: Record<string, any> = {};

        switch (type) {
            case "certifications": {
                if (!Array.isArray(payload) || payload.length === 0) {
                    throw new BadRequestError("Certifications payload must be a non-empty array.");
                }

                updateQuery = {
                    $push: {
                        certifications: { $each: payload },
                    },
                };

                break;
            }

            case "factory":
                updateQuery = {
                    $set: { factoryDetails: payload },
                };
                break;

            case "quality_control":
                updateQuery = {
                    $set: {
                        qualityControlProcessDescription:
                            payload?.qualityControlProcessDescription,
                    },
                };
                break;

            case "trading":
                updateQuery = {
                    $set: { tradingDetails: payload },
                };
                break;

            default:
                throw new BadRequestError("Invalid update type.");
        }

        await withMongoTransaction(async (session) => {

            await CompanyProfileModel.updateWithFileSync({
                id: companyProfile._id,
                updatePayload: updateQuery,
                session,
                uploadedBy: sellerId
            })


        });


        // return sendApiResponseHelper(res, {
        //     message: "Company profile updated successfully.",
        // });
    }

    async deleteCertificateByCertificateId(options: { sellerId: MongoObjectId, certificateId: MongoObjectId }) {
        const { certificateId, sellerId } = options ?? {}

        // const seller = req.user;

        // const certificateId = validateObjectId(req.params.certificateId);

        const companyProfile = await CompanyProfileModel
            .findOne({ seller_id: sellerId })
            .select("_id certifications");

        if (!companyProfile) {
            throw new NotFoundError("Company profile not found. Deletion not allowed.");
        }

        const certificate = companyProfile.certifications?.find(
            (cert: any) => cert._id.toString() === certificateId.toString()
        );

        if (!certificate) {
            throw new NotFoundError("Certificate not found.")
        }

        await withMongoTransaction(async (session) => {

            await CompanyProfileModel.updateWithFileSync({
                id: companyProfile._id,
                session,
                updatePayload: {
                    $pull: {
                        certifications: { _id: certificateId },
                    },
                },
                uploadedBy: sellerId,

            })

        });

        // return sendApiResponseHelper(res, {
        //     message: "Company certificate deleted successfully.",
        // });
    }

    async updateCertificateByCertificateId(options: {
        sellerId: MongoObjectId,
        certificateId: MongoObjectId,
        payload: any
    }) {
        const { certificateId, sellerId, payload } = options ?? {}

        const companyProfile = await CompanyProfileModel
            .findOne({ seller_id: sellerId })
            .select("_id certifications");

        if (!companyProfile) {
            throw new NotFoundError("Company profile not found.");
        }

        await withMongoTransaction(async (session) => {

            await CompanyProfileModel.updateWithFileSync({
                id: null,

                filter: {
                    _id: companyProfile._id
                },

                session,

                updatePayload: {
                    $set: {
                        "certifications.$[cond]": {
                            ...payload,
                            _id: certificateId
                        },
                    },
                },

                updateOptions: {
                    arrayFilters: [
                        {
                            "cond._id": certificateId
                        }
                    ]
                },

                uploadedBy: sellerId
            })
        });

    }



}

export const companyProfileMangementService = new CompanyProfileMangementService();
