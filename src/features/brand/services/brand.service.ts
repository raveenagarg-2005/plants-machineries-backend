import { PipelineStage } from "mongoose";
import { BrandModel } from "../models/brand.model";
import { ApiError } from "@/helper/error-handler/ApiError";
import { MongoObjectId } from "@/types/mongo/mongo.type";
import { validateObjectId, withMongoTransaction } from "@/utils/mongo.helper";
import { createFileLookupPipeline } from "@/helper/pipeline/pipeline.builder.helper";
import { Machinery } from "@/features/machinery/models/machinery/machinery.model";

class BrandsService {
    async createBrands(options: { userId: MongoObjectId, payload: any }) {
        // const user = req.user;
        // const { name, details } = req.body;

        const { payload, userId } = options ?? {}
        const { name, details } = payload ?? {};

        const image = validateObjectId(payload?.image)


        const newBrand = await withMongoTransaction(async (session) => {
            const existingBrand = await BrandModel
                .findOne({ name })
                .session(session);

            if (existingBrand) {
                throw new ApiError(409, "Brand already exists")
            }
            const brand = await BrandModel.insertWithFileSync({
                insertPayload: [
                    {
                        name,
                        image,
                        details
                    }
                ],
                session,
                uploadedBy: userId
            })
            return brand;
        })


        return newBrand;
        // return res.sendApiResponse({
        //     statusCode: 201,
        //     data: { brand: newBrand },
        //     raw: true,
        // })

    }

    async getBrands(options: { query: any }) {
        const { query } = options ?? {}

        const page = parseInt(query.page as string, 10) || 1;
        const limit = Math.min(
            parseInt(query.limit as string, 10) || 10,
            100
        );
        const searchTerm = (query.searchTerm as string) || "";
        const sortKey = (query.sortKey as string) || "createdAt";
        const sortOrder = (query.sortOrder as string) === "asc" ? 1 : -1;

        const matchStage = searchTerm
            ? { name: { $regex: new RegExp(searchTerm, "i") } }
            : {};

        const pipeline: PipelineStage[] = [
            { $match: matchStage },
            ...(createFileLookupPipeline({
                localField: "image",
                unwind: true
            })),

        ];

        return await BrandModel.paginate(pipeline, {
            page,
            perPage: limit,
            sort: {
                [sortKey]: sortOrder,
            }
        })



    }

    async getBrandsAnalytics(options: { query: any }) {
        const { query } = options ?? {}
        const {
            page = "1",
            limit = "10",
            searchTerm = "",
            sortKey = "createdAt",
            sortOrder = "desc",
            ids,
        } = query
        const pageNumber = parseInt(page as string, 10);
        const pageLimit = parseInt(limit as string, 10);
        const skip = (pageNumber - 1) * pageLimit;
        const searchRegex = new RegExp((searchTerm as string).trim(), "i");

        const filter: any = {};
        if (searchTerm) {
            filter.name = { $regex: searchRegex };
        }

        let selectedBrands: any[] = [];
        let selectedIds: string[] = [];

        if (ids) {
            selectedIds = Array.isArray(ids)
                ? (ids as string[])
                : (ids as string).split(",");
            selectedIds = selectedIds.filter(Boolean);
            selectedBrands = await BrandModel.find({
                _id: { $in: selectedIds },
            });

            filter._id = { $nin: selectedIds }; // exclude already selected
        }

        const [remainingBrands, totalCount] = await Promise.all([
            BrandModel.find(filter)
                .populate("image")
                .sort({ [sortKey as string]: sortOrder === "asc" ? 1 : -1 })
                .skip(skip)
                .limit(pageLimit),
            BrandModel.countDocuments(filter),
        ]);

        const hasNextPage = skip + remainingBrands.length < totalCount;



        // -----------------------------------------
        // 🔤 BUILD ALPHABET LIST (Industry Standard)
        // -----------------------------------------
        const alphabetList = [...selectedBrands, ...remainingBrands]
            .map((b) => b.name?.trim()?.[0]?.toUpperCase())
            .filter(Boolean)
            .filter((letter) => /^[A-Z]$/.test(letter)) // only A–Z
            .filter((v, i, arr) => arr.indexOf(v) === i) // remove duplicates
            .sort(); // A → Z

        // ---------------------------
        // ⭐ POPULAR BRANDS (limit 4)
        // ---------------------------
        const popularBrands = await Machinery.aggregate([
            {
                $match: {
                    allowForListingStatus: "approved",
                },
            },
            {
                $group: {
                    _id: "$brand",
                    count: { $sum: 1 },
                },
            },
            { $sort: { count: -1 } },
            { $limit: 4 },
            {
                $lookup: {
                    from: "brands",
                    localField: "_id",
                    foreignField: "_id",
                    pipeline: [
                        {
                            $lookup: {
                                from: "files",
                                localField: "image",
                                foreignField: "_id",
                                as: "image",
                            },
                        },
                        {
                            $unwind: {
                                path: "$image",
                                preserveNullAndEmptyArrays: true
                            }
                        }
                    ],
                    as: "brandData",
                },
            },
            { $unwind: "$brandData" },
            {
                $project: {
                    _id: "$brandData._id",
                    name: "$brandData.name",
                    image: "$brandData.image",
                    count: 1,
                },
            },
        ]);


        return {
            status: "success",
            data: [...selectedBrands, ...remainingBrands],
            alphabetList, // 🔤 added alphabet list here
            popularBrands, // ⭐ added popular brands here
            totalCount: selectedBrands.length + totalCount,
            page: pageNumber,
            totalPages: Math.ceil(totalCount / pageLimit),
            hasNextPage,
        }
        // res.status(200).json({
        //     status: "success",
        //     data: [...selectedBrands, ...remainingBrands],
        //     alphabetList, // 🔤 added alphabet list here
        //     popularBrands, // ⭐ added popular brands here
        //     totalCount: selectedBrands.length + totalCount,
        //     page: pageNumber,
        //     totalPages: Math.ceil(totalCount / pageLimit),
        //     hasNextPage,
        // });


    }
    async getBrandById(options: { brandId: MongoObjectId, }) {
        const { brandId } = options ?? {}
        // const brand = await Brand.findById(req.params.id).populate("image");
        const brand = await BrandModel.findById(brandId).populate("image").lean();

        if (!brand) {
            throw new ApiError(404, "Brand not found")
        }

        return brand;


    }

    async updateBrand(options: { brandId: MongoObjectId, userId: MongoObjectId, payload: any }) {
        const { brandId, payload, userId } = options ?? {}
        // const user = req.user
        // const { name, details } = req.body;

        const { name, details } = payload ?? {};
        // const brandId = validateObjectId(req.params.id)
        const image = validateObjectId(payload.image)

        return await withMongoTransaction(async (session) => {
            const existingBrand = await BrandModel
                .findById(brandId)
                .select("_id image")
                .lean()
                .session(session)

            if (!existingBrand) {
                throw new ApiError(404, "brand not found")
            }
            const brand = await BrandModel.updateWithFileSync({
                id: brandId,
                updatePayload: { name, image, details },
                session,
                uploadedBy: userId
            })
            return brand
        })


        // return res.sendApiResponse({
        //     data: { newBrand },
        //     raw: true,
        // })

    }

    async deleteBrand(options: { brandId: MongoObjectId, userId: MongoObjectId }) {
        // const user = req.user

        const { brandId, userId } = options ?? {}
        // await withMongoTransaction(async (session) => {
        //     const deletedBrand = await Brand.deleteWithFileSync({
        //         id: req.params.id,
        //         session,
        //         uploadedBy: user._id
        //     })
        //     if (!deletedBrand) {
        //         throw new ApiError(404, "Brand not found")
        //     }
        // })

        await withMongoTransaction(async (session) => {
            const deletedBrand = await BrandModel.deleteWithFileSync({
                id: brandId,
                session,
                uploadedBy: userId
            })
            if (!deletedBrand) {
                throw new ApiError(404, "Brand not found")
            }
        })



        // return res.sendApiResponse({
        //     message: "Brand deleted successfully."
        // })

    }

    // async bulkCreateBrands(req: Request, res: Response) {

    //     const { brands } = req.body;

    //     if (!brands || !Array.isArray(brands) || brands.length === 0) {
    //         throw new ApiError(400, "Invalid brand data expecting array of objects.")
    //     }

    //     const brandNames = brands.map((brand) => brand.name);

    //     // Find existing brands
    //     const existingBrands = await Brand.find({ name: { $in: brandNames } });
    //     const existingBrandNames = new Set(
    //         existingBrands.map((brand) => brand.name)
    //     );

    //     // Filter out duplicates
    //     const newBrands = brands.filter(
    //         (brand) => !existingBrandNames.has(brand.name)
    //     );

    //     if (newBrands.length === 0) {
    //         res.status(409).json({ message: "All brands already exist" });
    //         return;
    //     }

    //     // Insert new brands
    //     const createdBrands = await Brand.insertMany(newBrands);


    //     return res.sendApiResponse({
    //         statusCode: 201,
    //         message: `${createdBrands.length} brands added successfully`,
    //         data: { brands: createdBrands },
    //         raw: true,
    //     })

    // }
}

export const brandsService = new BrandsService();
