import { ENV } from "@/config/env.config";
import { notifyHubService } from "@/features/notification/services/notification.notify.service";
import { NotFoundError } from "@/helper/error-handler/ApiError";
import { ContactSupportModel } from "../models/support.contact.model";
import { MongoObjectId } from "@/types/mongo/mongo.type";

class ContactSupportService {
    async createContactUs(options: { payload: any }) {
        const { payload } = options ?? {}
        const contactUs = await ContactSupportModel.create(payload);

        notifyHubService.notify(["email"], {
            email: {
                destination: contactUs.email,
                type: "CONTACT_ACKNOWLEDGEMENT",
                replacements: {
                    user_name: `${contactUs.firstName} ${contactUs.lastName}`,
                    project_name: "Plants & Machinery",
                    website_link: ENV.CLIENT_URL || "",
                    support_link: `${ENV.CLIENT_URL}/contact-us`,
                    faq_link: `${ENV.CLIENT_URL}/faq`,
                    products_link: `${ENV.CLIENT_URL}/products`,
                    blog_link: `${ENV.CLIENT_URL}/blog`,
                    privacy_policy_link: `${ENV.CLIENT_URL}/policies?type=privacyPolicy`,
                    company_name: "Plants & Machinery Pvt. Ltd.",
                    company_address:
                        "Plot 42, Industrial Area, Sector 58, Gurugram, Haryana - 122001",
                    response_timeframe: "1–2 business days",
                    current_year: new Date().getFullYear().toString(),
                }
            }
        })


        notifyHubService.notify(["email"], {
            email: {
                destination: contactUs.email,
                type: "ADMIN_ACKNOWLEDGEMENT",
                subject: "New Contact Inquiry Received",
                replacements: {
                    user_name: `${contactUs.firstName || ""} ${contactUs.lastName || ""
                        }`,
                    user_email: contactUs.email || "",
                    user_message: contactUs.message || "",
                    project_name: "Plants & Machinery",
                    current_year: new Date().getFullYear().toString(),
                    company_name: "Plants & Machinery Pvt. Ltd.",
                },
            }
        })


        notifyHubService.notifyAllAdmins({
            title: "New Contact Inquiry",
            message: `New inquiry from ${contactUs.firstName} ${contactUs.lastName || ""
                }.`,
            moduleType: "ContactUs",
            moduleRefId: contactUs._id as MongoObjectId,
            senderId: undefined, // Anonymous public user
            click_link: `${ENV.ADMIN_CLIENT_URL}/contact-us/${contactUs._id}`,
        });

        // res.status(201).json({ status: "success", data: contactUs });

    }

    async getContactUs(options: { queryFilter: any, }) {
        const { queryFilter } = options ?? {}
        const { limit = "10", page = "1" } = queryFilter ?? {}

        const searchTerm = ((queryFilter.searchTerm as string) || "").trim();
        const sortKey = (queryFilter.sortKey as string) || "createdAt";
        const sortOrder = (queryFilter.sortOrder as string) === "asc" ? 1 : -1;

        // Base query
        let query: any = {};

        // Apply search if searchTerm exists
        if (searchTerm) {
            query = {
                $or: [
                    { email: { $regex: searchTerm, $options: "i" } },
                    {
                        $expr: {
                            $regexMatch: {
                                input: { $concat: ["$firstName", " ", "$lastName"] },
                                regex: searchTerm,
                                options: "i",
                            }
                        }
                    }
                ]
            }
        }

        return await ContactSupportModel.paginate([
            {
                $match: query
            }
        ], {
            page,
            perPage: limit,
            sort: { [sortKey]: sortOrder }
        })
    }


    async getContactUsById(options: { supportId: MongoObjectId }) {
        const { supportId } = options ?? {}
        // const contactUs = await ContactUs.findById(req.params.id);
        const contactUs = await ContactSupportModel.findById(supportId);

        if (!contactUs) {
            throw new NotFoundError("Contact Us not found")

        }
        return contactUs
        // res.status(200).json({ status: "success", data: contactUs });

    }

    async updateContactUs(options: { supportId: MongoObjectId, payload: any }) {
        const { supportId, payload } = options ?? {}
        // const contactUs = await ContactUs.findByIdAndUpdate(
        //     req.params.id,
        //     req.body,
        //     {
        //         new: true,
        //     }
        // );
        const contactUs = await ContactSupportModel.findByIdAndUpdate(
            supportId,
            payload,
            {
                new: true,
            }
        );
        if (!contactUs) {
            throw new NotFoundError("Contact Us not found")
        }
        return contactUs
        // res.status(200).json({ status: "success", data: contactUs });

    }

    async deleteContactUsById(options: { supportId: MongoObjectId }) {
        const { supportId } = options ?? {}

        // const contactUs = await ContactUs.findByIdAndDelete(req.params.id);
        const contactUs = await ContactSupportModel.findByIdAndDelete(supportId);

        if (!contactUs) {
            throw new NotFoundError("Contact Us not found")
        }

        // res.status(200).json({
        //     status: "success",
        //     message: "Contact Us deleted successfully",
        // });

    }
}

export const contactSupportService = new ContactSupportService();
