import { MongoObjectId } from "@/types/mongo/mongo.type";
import { NewsModel } from "../models/news/news.model";
import { ApiError, BadRequestError, NotFoundError } from "@/helper/error-handler/ApiError";
import { validateObjectId, withMongoTransaction } from "@/utils/mongo.helper";
import { calculateReadTimeFromHTML } from "@/utils/helper";
import { isValidObjectId, PipelineStage } from "mongoose";
import { createFileLookupPipeline, createLookupPipeline } from "@/helper/pipeline/pipeline.builder.helper";


class NewsService {

    async getAll(options: { queryFilter: any }) {
        const { queryFilter } = options ?? {}
        const page = parseInt(queryFilter.page as string, 10) || 1;
        const limit = parseInt(queryFilter.limit as string, 10) || 10;

        const { tags, news_category, search, is_sponsored } = queryFilter;

        const query: any = {};

        if (tags) {
            const tagsArray: string[] = Array.isArray(tags)
                ? (tags as string[])
                : [tags as string];

            query.$or = tagsArray.map((tag) => ({
                tags: { $regex: new RegExp(`^${tag}$`, "i") },
            }));
        }

        // Sponsored Filter
        if (is_sponsored !== undefined) {
            query.is_sponsored = is_sponsored === "true";
        }
        // 📂 Filter by news_category (exact match)
        if (news_category && typeof news_category === "string") {
            query.news_category = { $regex: new RegExp(`^${news_category}$`, "i") };
        }
        // 🔍 Search by heading, content, or tags
        if (search && typeof search === "string") {
            const regex = new RegExp(search.trim(), "i");
            query.$or = [
                { heading: regex },
                { news_category: regex },
                { tags: regex },
            ];
        }
        const pipeline: PipelineStage[] = [
            {
                $match: query
            },
            ...(createLookupPipeline({
                from: "newscategories",
                localField: "news_category_id",
                lookupProject: {
                    name: 1,
                    type_of_news: 1,
                    thumbnail: 1
                },
                unwind: true,
            })),

            ...(createLookupPipeline({
                from: "users",
                localField: "created_by",
                lookupProject: {
                    firstName: 1,
                    email: 1
                },
                unwind: true,
            })),

            ...(createFileLookupPipeline({
                localField: "thumbnail",
                unwind: true
            }))
        ]
        return NewsModel.paginate(pipeline, {
            page,
            perPage: limit,
            sort: { createdAt: -1 }
        })


    }

    async getByHeading(options: { heading: any }) {
        // const { heading } = req.params;

        const { heading } = options ?? {}
        if (!heading) {
            throw new BadRequestError("Heading is required")

        }

        // Fetch the main news article
        const mainNews = await NewsModel.findOne({ heading: new RegExp(heading, "i") })
            .populate("news_category_id", "name type_of_news")
            .populate("thumbnail")
            .populate("created_by", "name email");

        if (!mainNews) {
            throw new NotFoundError("News not found")
        }

        // Fetch related news: same category or shared tags, excluding the current news
        const relatedNews = await NewsModel.find({
            _id: { $ne: mainNews._id },
            $or: [
                { news_category: mainNews.news_category },
                { tags: { $in: mainNews.tags } },
            ],
        })
            .limit(3)
            .sort({ createdAt: -1 }) // recent ones
            .populate("thumbnail")
            .select("heading thumbnail news_category tags createdAt") // project fields
            .lean();

        return {
            data: mainNews,
            related_news: relatedNews,
        }


    }

    async getHomepageNews() {
        const sponsoredNews = await NewsModel.aggregate([
            {
                $match: {
                    is_sponsored: true,
                },
            },
            {
                $lookup: {
                    from: "files",
                    localField: "thumbnail",
                    foreignField: "_id",
                    as: "thumbnail",
                },
            },
            {
                $unwind: {
                    path: "$thumbnail",
                    preserveNullAndEmptyArrays: true,
                }
            },
            {
                $sort: { createdAt: -1 },
            },
            {
                $limit: 6,
            },
            {
                $lookup: {
                    from: "newscategories",
                    localField: "news_category_id",
                    foreignField: "_id",
                    as: "category",
                },
            },
            {
                $unwind: { path: "$category", preserveNullAndEmptyArrays: true },
            },
        ]);

        const latestNews = await NewsModel
            .find()
            .populate("thumbnail")
            .sort({ createdAt: -1 })
            .limit(5);

        const categorizedNews = await NewsModel.aggregate([
            {
                $match: {
                    news_category_id: { $ne: null },
                },
            },
            {
                $sort: { createdAt: -1 }, // So latest news comes first
            },
            {
                $lookup: {
                    from: "newscategories",
                    localField: "news_category_id",
                    foreignField: "_id",
                    as: "category",
                },
            },
            {
                $unwind: "$category",
            },
            {
                $lookup: {
                    from: "files",
                    localField: "thumbnail",
                    foreignField: "_id",
                    as: "thumbnail",
                },
            },
            {
                $unwind: {
                    path: "$thumbnail",
                    preserveNullAndEmptyArrays: true,
                }
            },
            {
                $group: {
                    _id: "$news_category_id", // Group by category ID
                    category: { $first: "$category" }, // Full category details
                    news: {
                        $first: {
                            _id: "$_id",
                            heading: "$heading",
                            thumbnail: "$thumbnail",
                            content: "$content",
                            tags: "$tags",
                            is_sponsored: "$is_sponsored",
                            sponsored_by: "$sponsored_by",
                            estimatedReadTime: "$estimatedReadTime",
                            media: "$media",
                            createdAt: "$createdAt",
                        },
                    },
                },
            },
            {
                $replaceRoot: {
                    newRoot: {
                        $mergeObjects: ["$category", { news: "$news" }],
                    },
                },
            },
            {
                $sort: { createdAt: -1 }, // Sort by category's createdAt
            },
            {
                $limit: 4, // Optional: limit how many category-news combos to return
            },
        ]);

        const [mostUsedCategory] = await NewsModel.aggregate([
            {
                $match: {
                    news_category_id: { $ne: null },
                },
            },

            {
                $group: {
                    _id: "$news_category_id",
                    count: { $sum: 1 },
                },
            },
            {
                $lookup: {
                    from: "files",
                    localField: "thumbnail",
                    foreignField: "_id",
                    as: "thumbnail",
                },
            },
            {
                $unwind: {
                    path: "$thumbnail",
                    preserveNullAndEmptyArrays: true,
                }
            },
            {
                $sort: { count: -1 },
            },
            {
                $limit: 1,
            },
            {
                $lookup: {
                    from: "newscategories",
                    localField: "_id",
                    foreignField: "_id",
                    as: "category",
                },
            },
            {
                $unwind: "$category",
            },
            {
                $project: {
                    _id: 0,
                    categoryId: "$_id",
                    categoryName: "$category.name",
                    slug: "$category.slug",
                },
            },
        ]);

        const newsForTopCategory = await NewsModel.find({
            news_category_id: mostUsedCategory?.categoryId,
        })
            .sort({ createdAt: -1 })
            .populate("thumbnail")
            .select(
                "_id heading thumbnail content tags is_sponsored sponsored_by estimatedReadTime media createdAt"
            );

        return {
            categorizedNews,
            sponsoredNews,
            latestNews,
            popularCategoryNews: {
                mostUsedCategory: mostUsedCategory?.categoryName,
                news: newsForTopCategory,
            },
        }


        // res.json({
        //     status: "success",
        //     data: {
        //         categorizedNews,
        //         sponsoredNews,
        //         latestNews,
        //         popularCategoryNews: {
        //             mostUsedCategory: mostUsedCategory?.categoryName,
        //             news: newsForTopCategory,
        //         },
        //     },
        // });


    }




    // async getAll(req: Request, res: Response, next: NextFunction) {
    //     try {
    //         const page = parseInt(req.query.page as string, 10) || 1;
    //         const limit = parseInt(req.query.limit as string, 10) || 10;
    //         const skip = (page - 1) * limit;
    //         const query: any = {};
    //         const [news, total] = await Promise.all([
    //             News.find(query)
    //                 .sort({ createdAt: -1 })
    //                 .populate("thumbnail")
    //                 .populate("news_category_id", "name type_of_news",) // optional
    //                 .populate("created_by", "name email")

    //                 .skip(skip)
    //                 .limit(limit),

    //             News.countDocuments(query),
    //         ]);

    //         res.json({
    //             status: "success",
    //             data: news,
    //             totalCount: total,
    //             page,
    //             totalPages: Math.ceil(total / limit),
    //         });
    //     } catch (error) {
    //         logger.error("Get all news error:", error);
    //         next(error);
    //     }
    // }
    async createNews(options: { userId: MongoObjectId, payload: any }) {
        const { userId, payload } = options ?? {}
        const {
            heading,
            content,
            tags,
            news_category,
            is_sponsored = false,
            sponsored_by,
            media,
        } = payload ?? {};

        if (
            !heading ||
            !content ||
            !tags?.length ||
            !news_category
        ) {
            throw new BadRequestError("Missing or invalid required fields")

        }
        const thumbnail = validateObjectId(payload.thumbnail)

        const news_category_id = validateObjectId(payload?.news_category_id)

        const estimatedReadTime = calculateReadTimeFromHTML(content);

        const news = await withMongoTransaction(async (session) => {
            const existing = await NewsModel.findOne({
                heading: { $regex: `^${heading}$`, $options: "i" },
            }).select("_id").session(session);

            if (existing) {
                throw new ApiError(409, "A news article with this heading already exists")
            }

            const news = await NewsModel.insertWithFileSync({
                insertPayload: [{
                    heading,
                    thumbnail,
                    content,
                    tags,
                    news_category,
                    news_category_id,
                    created_by: userId,
                    is_sponsored,
                    sponsored_by: sponsored_by?.trim() || null,
                    estimatedReadTime,
                    media,
                }],
                session,
                uploadedBy: userId
            })
            return news
        })


        return news
        // return res.sendApiResponse({
        //     data: { news },
        //     statusCode: 201,
        //     message: "News created successfully.",
        //     raw: true
        // })
    }

    async getById(options: { newsId: MongoObjectId }) {
        const { newsId } = options ?? {}
        // const { id } = req.params;

        // if (!isValidObjectId(id)) {
        //     res.status(400).json({ message: "Invalid news ID" });
        //     return;
        // }

        const news = await NewsModel.findById(newsId)
            .populate("news_category_id", "name type_of_news")
            .populate("created_by", "name email")
            .populate("thumbnail");


        if (!news) {
            throw new NotFoundError("News not found")
            // res.status(404).json({ message: "News not found" });
            // return;
        }

        return news;
        // res.json({ data: news });

    }

    async delete(options: { newsId: MongoObjectId, userId: MongoObjectId }) {
        const { newsId, userId } = options ?? {}
        // const id = validateObjectId(req.params.id, true, "Invalid news ID");
        // const user = req.user;

        await withMongoTransaction(async (session) => {
            const deleted = await NewsModel.deleteWithFileSync({ id: newsId, session, uploadedBy: userId });
            if (!deleted) {
                throw new ApiError(404, "News not found.")
            }
        })
        // return res.sendApiResponse({ message: "News deleted successfully" });

    }

    async update(options: { newsId: MongoObjectId, userId: MongoObjectId, payload: any }) {
        const { newsId, userId, payload } = options ?? {}

        // const userId = req.user._id
        // const id = validateObjectId(req.params.id);
        const {
            heading,
            content,
            tags,
            news_category,
            news_category_id,
            is_sponsored,
            sponsored_by,
            media,
        } = payload ?? {}

        const thumbnail = validateObjectId(payload.thumbnail);

        if (news_category_id && !isValidObjectId(news_category_id)) {
            throw new BadRequestError("Invalid category ID");
        }

        const estimatedReadTime = content
            ? calculateReadTimeFromHTML(content)
            : undefined;


        const updatedNews = await withMongoTransaction(async (session) => {
            const existingNews = await NewsModel.updateWithFileSync({
                id: newsId,
                session,
                updatePayload: {
                    heading,
                    thumbnail,
                    content,
                    tags,
                    news_category,
                    news_category_id,
                    is_sponsored,
                    sponsored_by: sponsored_by?.trim() || null,
                    ...(estimatedReadTime && { estimatedReadTime }),
                    media,
                },
                uploadedBy: userId
            })
            if (!existingNews) {
                throw new ApiError(404, "News not found");
            }

            return existingNews
        })
        return updatedNews
        // res.sendApiResponse({ message: "News updated", data: updatedNews });

    }
}

export const newsService = new NewsService();
