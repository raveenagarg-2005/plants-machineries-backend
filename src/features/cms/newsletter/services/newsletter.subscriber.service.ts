// controllers/subscribe.controller.ts
import { NewsletterSubscriberModel } from "../models/newsletterSubscriber.model";
import { NewsLetterSource } from "../models/newsletterSubscriber.enum";
import { MongoObjectId } from "@/types/mongo/mongo.type";
import { notifyHubService } from "@/features/notification/services/notification.notify.service";
import { ENV } from "@/config/env.config";

class NewsletterSubscribeService {


    async create(options: {
        payload: {
            email: string;
            source: NewsLetterSource;
        };
    }) {

        const { payload } = options ?? {}
        const { email, source } = payload ?? {}
        const result = await NewsletterSubscriberModel.findOneAndUpdate(
            { email: email },

            {
                $setOnInsert: { email, source }
            },

            {
                upsert: true,
                new: true,
                includeResultMetadata: true,
            }
        );
        const isAlreadySubscribed =
            result.lastErrorObject?.updatedExisting;
        if (isAlreadySubscribed) {
            return {
                success: true,
                message: "You're already subscribed to our newsletter.",

            };
        }

        const newSubscription = result.value;
        notifyHubService.notify(["email"], {
            email: {
                destination: email,
                replacements: {
                    email,
                    company_name: "Plant & Machinery",
                    login_link: `${ENV.CLIENT_URL}`,
                    support_link: `${ENV.CLIENT_URL}/contact-us`,
                    current_year: `${new Date().getFullYear()}`,
                },
                type: "SUBSCRIBE_EMAIL",
            },
        });

        notifyHubService.notifyAllAdmins({
            title: "New User Subscribed",
            message: `A new newsletter subscription was received from ${email}.`,
            moduleType: "Subscribe",
            moduleRefId: newSubscription?._id as MongoObjectId,
            click_link: `${ENV.ADMIN_CLIENT_URL}/admin/subscribers-list`,
        });

        return {
            success: true,
            message: result.lastErrorObject?.updatedExisting
                ? "You are already subscribed."
                : "Subscribed successfully",
        };
    }


    async list(options: { queryFilter: any }) {

        const { queryFilter } = options ?? {}
        const {
            page = "1",
            limit = "10",
            searchTerm = "",
        } = queryFilter ?? {}

        const sortKey = queryFilter.sortKey || "createdAt"
        const sortOrder = queryFilter.sortOrder || "desc"
        const searchRegex = new RegExp((searchTerm as string).trim(), "i");

        const filter: any = {};
        if (searchTerm) {
            filter.email = { $regex: searchRegex };
        }

        return await NewsletterSubscriberModel.paginate([
            {
                $match: filter
            }
        ], {
            page,
            perPage: limit,
            sort: { [sortKey as string]: sortOrder === "asc" ? 1 : -1 }
        })



    }

    async remove(options: { subscriberId: MongoObjectId }) {
        // const { id } = req.params;
        const { subscriberId } = options ?? {}
        await NewsletterSubscriberModel.deleteOne({ _id: subscriberId });
        // res.status(200).json({
        //     status: "success",
        //     message: "Subscription removed.",
        // });

    }
};


export const newsletterSubscribeService = new NewsletterSubscribeService();