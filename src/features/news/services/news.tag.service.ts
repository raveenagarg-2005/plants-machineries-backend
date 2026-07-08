
import { NewsTagModel } from "../models/news-tags/newsTags.model";
import { ApiError, BadRequestError, NotFoundError } from "@/helper/error-handler/ApiError";
import { MongoObjectId } from "@/types/mongo/mongo.type";

class NewsTagService {
    async create(options: { payload: any }) {
        const { payload = {} } = options ?? {}
        const { name } = payload;

        if (!name || typeof name !== "string" || !name.trim()) {
            throw new BadRequestError("Tag name is required and must be a non-empty string")
        }

        const existingTag = await NewsTagModel.findOne({ name });
        if (existingTag) {
            throw new ApiError(409, "Tag already exists")
        }

        await NewsTagModel.create({ name: name.trim() });

        // res.status(201).json({ message: "Tag created", data: newTag });

    }

    async getAll(options: { queryFilter: any }) {
        const { queryFilter = {} } = options ?? {}
        const page = parseInt(queryFilter.page as string, 10) || 1;
        const limit = parseInt(queryFilter.limit as string, 10) || 10;

        return await NewsTagModel.paginate([], {
            page,
            perPage: limit,
            sort: { createdAt: -1 }
        })



    }

    async delete(options: { newsTagId: MongoObjectId }) {
        const { newsTagId } = options ?? {}

        const deleted = await NewsTagModel.findByIdAndDelete(newsTagId);
        if (!deleted) {
            throw new NotFoundError("News Tag not found.")

        }

        // res.json({ message: "Tag deleted" });

    }
}

export const newsTagService = new NewsTagService();
