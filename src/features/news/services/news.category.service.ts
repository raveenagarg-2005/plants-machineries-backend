
import { NewsModel } from "../models/news/news.model";
import { NewsCategoryModel } from "../models/news-category/newsCategory.model";
import { ApiError, BadRequestError, NotFoundError } from "@/helper/error-handler/ApiError";
import { MongoObjectId } from "@/types/mongo/mongo.type";

class NewsCategoryService {
    async createNewsCategory(options: { payload: any }) {
        const { payload = {} } = options ?? {}
        const { name, type_of_news } = payload;

        if (!name || typeof name !== "string") {
            throw new BadRequestError("News category name is required and must be a non-empty string")

        }
        if (!type_of_news || typeof type_of_news !== "string") {
            throw new BadRequestError("Type of news is required and must be a non-empty string")
        }

        const existingTag = await NewsCategoryModel.findOne({ name, type_of_news });
        if (existingTag) {
            throw new ApiError(409, "News Category exists")
        }

        await NewsCategoryModel.create({ name, type_of_news });

        // return 
        // res
        //   .status(201)
        //   .json({ message: "News Category created", data: newsCategory });

    }

    async getAllNewsCategories(options: { queryFilter: any }) {

        const { queryFilter = {} } = options ?? {}

        const page = parseInt(queryFilter.page as string) || 1;
        const limit = parseInt(queryFilter.limit as string) || 10;
        const searchTerm = queryFilter.searchTerm as string;
        const sortKey = (queryFilter.sortKey as string) || "createdAt";
        const sortOrder = queryFilter.sortOrder === "asc" ? 1 : -1;

        const filter: any = {};
        if (searchTerm) {
            filter.name = { $regex: searchTerm, $options: "i" };
        }


        return await NewsCategoryModel.paginate([
            {
                $match: filter
            }
        ], {
            page,
            perPage: limit,
            sort: { [sortKey]: sortOrder }
        })


    }

    async deleteNewsCategory(options: { newCategoryId: MongoObjectId }) {
        const { newCategoryId } = options ?? {}
        // const { id } = req.params;
        // Check if this category is being used in any News
        const isUsed = await NewsModel.exists({ news_category_id: newCategoryId });

        if (isUsed) {
            throw new BadRequestError("This category is used in News, it can't be deleted.")
        }

        const deleted = await NewsCategoryModel.findByIdAndDelete(newCategoryId);

        if (!deleted) {
            throw new NotFoundError("News Category not found");
        }

        // res.status(200).json({ message: "News Category deleted" });

    }

    async getNewsCategoryById(options: { newsCategoryId: MongoObjectId }) {
        const { newsCategoryId } = options ?? {}
        // const { id } = req.params;


        const category = await NewsCategoryModel.findById(newsCategoryId);
        if (!category) {
            throw new NotFoundError("News Category not found")
        }
        return category;
        // res.status(200).json({ data: category });

    }
}

export const newsCategoryService = new NewsCategoryService();
