import { isValidObjectId, PipelineStage } from "mongoose";
import { FaqModel } from "../models/faq.model";
import { BadRequestError, NotFoundError } from "@/helper/error-handler/ApiError";
import { MongoObjectId } from "@/types/mongo/mongo.type";

class FaqService {
    async createFaq(options: { payload: any }) {
        const { payload } = options ?? {}
        const { selection_name, question_type, question, answer } = payload ?? {}

        const existingFaq = await FaqModel.findOne({ question });
        if (existingFaq) {
            throw new BadRequestError("FAQ already exists")
        }

        await FaqModel.create({
            selection_name,
            question_type,
            question,
            answer,
        });
        // return 
        // res.status(201).json({ success: true, faq });

    }

    async updateFaq(options: { faqId: MongoObjectId, payload: any }) {
        const { faqId, payload } = options ?? {}
        // const faqId = req.params.id;


        const { selection_name, question_type, question, answer } = payload ?? {}
        const faq = await FaqModel.findByIdAndUpdate(
            faqId,
            { selection_name, question_type, question, answer },
            { new: true }
        );

        if (!faq) {
            throw new NotFoundError("FAQ not found")
        }

        // res.status(200).json({ success: true, faq });

    }

    async getFaqById(options: { faqId: MongoObjectId }) {
        const { faqId } = options ?? {}
        // const faqId = req.params.id;


        const faq = await FaqModel.findById(faqId);

        if (!faq) {
            throw new NotFoundError("FAQ not found")
        }

        return faq
        // res.status(200).json({ success: true, faq });

    }

    async deleteFaq(options: { faqId: MongoObjectId }) {
        const { faqId } = options ?? {}

        // const faqId = req.params.id;
        if (!isValidObjectId(faqId)) {
            throw new BadRequestError("Invalid FAQ ID")

        }

        const deleted = await FaqModel.findByIdAndDelete(faqId);
        if (!deleted) {
            throw new NotFoundError("FAQ not found")
        }

        // res
        //     .status(200)
        //     .json({ success: true, message: "FAQ deleted successfully" });

    }

    async getFaqs(options: { queryFilter: any, requestOrigin?: any }) {
        const { queryFilter = {}, requestOrigin } = options ?? {}
        const page = parseInt(queryFilter.page as string, 10) || 1;
        const limit = parseInt(queryFilter.limit as string, 10) || 10;
        const searchTerm = (queryFilter.searchTerm as string) || "";
        const selection_name = queryFilter.selection_name as string;
        const question_type = queryFilter.question_type as string;
        const sortKey = (queryFilter.sortKey as string) || "createdAt";
        const sortOrder = queryFilter.sortOrder === "asc" ? 1 : -1;

        const matchStage: any = {};

        if (selection_name) matchStage.selection_name = selection_name;
        if (question_type && question_type != "all") matchStage.question_type = question_type;
        if (searchTerm) {
            matchStage.$or = [
                { question: { $regex: searchTerm, $options: "i" } },
                { answer: { $regex: searchTerm, $options: "i" } },
            ];
        }

        if (requestOrigin === "admin") {
            return await FaqModel.paginate([
                {
                    $match: matchStage
                }
            ], {
                page,
                perPage: limit,
                sort: { [sortKey]: sortOrder }
            })
        }

        const pipeline: PipelineStage[] = [
            { $match: matchStage },
            {
                $sort: {
                    [sortKey]: sortOrder,
                },
            },
            {
                $facet: {
                    data: [{ $skip: (page - 1) * limit }, { $limit: limit }],
                    totalCount: [{ $count: "count" }],
                },
            },
        ];

        const result = await FaqModel.aggregate(pipeline);
        const faqs = result[0]?.data || [];
        const total = result[0]?.totalCount[0]?.count || 0;

        return {
            success: true,
            data: faqs,
            totalCount: total,
            page,
            totalPages: Math.ceil(total / limit),
        }
        // res.status(200).json({
        //     success: true,
        //     data: faqs,
        //     totalCount: total,
        //     page,
        //     totalPages: Math.ceil(total / limit),
        // });

    }
}

export const faqService = new FaqService();
