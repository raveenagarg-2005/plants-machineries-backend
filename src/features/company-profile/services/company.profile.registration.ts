import { CompanyProfileModel } from "../models/company.profile.model";
import { validateObjectId, withMongoTransaction } from "../../../utils/mongo.helper";
import { User } from "../../user/models/user/user.model";
import { ApiError, ForbiddenError } from "../../../helper/error-handler/ApiError";
import { ENV } from "../../../config/env.config";
import { IdentityVerificationModel } from "../../user/models/identity/identity.model";
import { MongoObjectId } from "@/types/mongo/mongo.type";
import { notifyHubService } from "@/features/notification/services/notification.notify.service";

class CompanyProfileRegistrationService {
  async initateRequestForm(options: { userId: MongoObjectId, payload: any }) {

    const { payload, userId } = options ?? {}

    const { identity, ...rest } = payload ?? {}
    const createdRequest = await withMongoTransaction(async (session) => {

      const seller = await User.findById(userId).select("email")
      if (!seller) {
        throw new ForbiddenError()
      }

      const existing = await CompanyProfileModel
        .findOne({ seller_id: userId })
        .session(session);

      if (existing) {
        throw new ApiError(
          409,
          "A seller company profile has already been submitted."
        );
      }

      const companyLogo = validateObjectId(rest.companyLogo);
      const documentUrl = validateObjectId(rest.documentUrl);



      const identityDoc = await IdentityVerificationModel
        .findOne({ unique_id_no: identity?.unique_id_no })
        .select("_id")

      if (identityDoc) {
        throw new ApiError(
          400,
          "This ID is already registered with another account. Please use a different ID or contact support if this seems incorrect."
        );
      }

      const [newRequest] = await CompanyProfileModel.insertWithFileSync(
        {
          insertPayload: [
            {
              ...rest,
              companyLogo,
              documentUrl,
              seller_id: seller._id,
              clientEmail: seller.email,
            },
          ],
          session,
          uploadedBy: seller._id

        }
      );

      const [idenityDoc] = await IdentityVerificationModel.insertWithFileSync(
        {
          insertPayload: [{ ...identity, user: seller._id }],
          uploadedBy: seller._id,
          session
        }
      );
      await User.updateOne(
        { _id: seller._id },
        { $set: { sellerVerificationStatus: "pending", company_detail: newRequest?._id, identity_doc_id: idenityDoc._id } },
        { session }
      )

      return newRequest;
    });

    if (createdRequest) {
      notifyHubService.notifyAllAdmins({
        title: "New Seller Form Submitted",
        message: `${createdRequest.fullName} submitted their seller application form.`,
        moduleType: "SellerVerification",
        moduleRefId: createdRequest._id,
        senderId: createdRequest._id,
        click_link: `${ENV.ADMIN_CLIENT_URL}/admin/seller-requests/${createdRequest._id}`,
      });
    }

  }

  async updateRequestForm(options: { userId: MongoObjectId, payload: any }) {
    const { payload, userId } = options ?? {}
    const { identity, ...companyDetails } = payload ?? {}

    const updatedRequest = await withMongoTransaction(async (session) => {
      const seller = await User.findById(userId).select("email")
      if (!seller) {
        throw new ForbiddenError()
      }
      const existingCompanyProfile = await CompanyProfileModel
        .findOne({ seller_id: seller._id })
        .session(session);

      if (!existingCompanyProfile) {
        throw new ApiError(
          404,
          "No seller application found. Please submit the company form first."
        );
      }
      if (existingCompanyProfile.status === "pending") {
        throw new ApiError(
          400,
          "Your application is currently under review. Please wait for approval before proceeding."
        );
      }

      const userIdentity = await IdentityVerificationModel.findOne({ user: seller._id }).session(session);
      if (!userIdentity) {
        throw new ApiError(
          404,
          "No identity document found for the user."
        );
      }

      await User.updateOne(
        { _id: existingCompanyProfile.seller_id },
        { $set: { sellerVerificationStatus: "pending" } },
        { session }
      );

      await IdentityVerificationModel.updateWithFileSync({
        id: userIdentity._id,
        session,
        updatePayload: identity,
        uploadedBy: seller._id
      })

      return await CompanyProfileModel.updateWithFileSync({
        id: existingCompanyProfile._id,
        updatePayload: {
          ...companyDetails,
          clientEmail: seller.email,
          status: "pending",
        },
        session,
        uploadedBy: seller._id,
      })

    });

    if (updatedRequest) {
      notifyHubService.notifyAllAdmins({
        title: "Seller Form Updated",
        message: `${updatedRequest.fullName} updated their seller application form.`,
        moduleType: "SellerVerification",
        moduleRefId: updatedRequest._id,
        senderId: updatedRequest._id,
        click_link: `${ENV.ADMIN_CLIENT_URL}/admin/seller-requests/${updatedRequest._id}`,
      });
    }
  }


  async processCompanyRegistrationRequest(options: {
    companyId: MongoObjectId,
    payload: any
  }) {
    const { companyId, payload } = options ?? {}


    // const companyId = validateObjectId(req.params.companyId);
    // const { status, rejectReason } = req.body;
    const { status, rejectReason } = payload ?? {};

    const validStatuses = ["approved", "rejected"];
    if (!validStatuses.includes(status)) {
      throw new ApiError(400, "Invalid status value.")
    }

    if (status === "rejected" && (!rejectReason || rejectReason.trim() === "")) {
      throw new ApiError(400, "rejectReason is required when status is 'rejected'.")
    }

    const sellerCompanyDetails = await withMongoTransaction(async (session) => {
      const sellerCompanyDetails = await CompanyProfileModel.findByIdAndUpdate(
        companyId,
        {
          status,
          rejectReason: status === "rejected" ? rejectReason : undefined,
        },
        { new: true, runValidators: true, session }
      );
      if (!sellerCompanyDetails) {
        throw new ApiError(404, "Seller request does not exist or has been removed.");
      }

      const userSetPayload: Record<string, any> = {
        sellerVerificationStatus: status,
      }

      if (status === "approved") {
        userSetPayload.isVerified = true;
        userSetPayload.isVerifiedSeller = true;
      }

      await User.updateOne(
        { _id: sellerCompanyDetails.seller_id },
        userSetPayload,
        { session }
      );


      const identitySetPayload: Record<string, any> = {
        status: status
      }

      if (status === "approved") {
        identitySetPayload.verifiedAt = new Date();;
      }

      await IdentityVerificationModel.updateOne({ user: sellerCompanyDetails.seller_id }, {
        $set: identitySetPayload,
      }, { session })

      return sellerCompanyDetails;
    });

    if (sellerCompanyDetails?.seller_id) {
      const title =
        status === "approved"
          ? "Your seller application has been approved"
          : status === "rejected"
            ? "Your seller application has been rejected"
            : "Seller application updated";

      const message =
        status === "approved"
          ? "Congratulations! You can now access your seller dashboard."
          : status === "rejected"
            ? `Your seller request was rejected. Reason: ${rejectReason}`
            : "Your seller request status was updated.";

      notifyHubService.notify(["in-app"], {
        inApp: {
          title,
          message,
          recipientId: sellerCompanyDetails.seller_id,
          moduleType: "SellerVerification",
          moduleRefId: sellerCompanyDetails.seller_id,
          image: undefined,
          click_link:
            status === "approved"
              ? `${ENV.CLIENT_URL}/user-panel/dashboard`
              : `${ENV.CLIENT_URL}/seller-form`,
        }
      })

    }

    // return sendApiResponseHelper(res, {
    //   message: "Seller company status updated successfully.",
    // });

  }

}

export const companyProfileRegistrationService = new CompanyProfileRegistrationService();
