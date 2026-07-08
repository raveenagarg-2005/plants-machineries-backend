import { PipelineStage, Schema, Model } from "mongoose";
import { paginationPluginHelper } from "../helpers/pagination.plugin.helper";
import { IPaginationPluginOptions } from "../types/pagination.types";
import { toPositiveNumber } from "@/utils/number.utils";



class PaginationModelPlugin {
    //less efficient but suitable for moderate dataset
    applyFacet = (schema: Schema) => {

        schema.statics.paginate = async function (
            pipeline: PipelineStage[],
            options: IPaginationPluginOptions
        ) {
            const page = toPositiveNumber(options.page, 1);
            const perPage = toPositiveNumber(options.perPage, 10);

            const model = this as Model<any>;

            const finalPipeline: PipelineStage[] = [
                ...pipeline,

                ...(options.sort ? [{ $sort: options.sort }] : []),

                ...paginationPluginHelper.createPaginationFacetPipeline({
                    page,
                    perPage,
                }),
            ];

            const result = await model.aggregate(finalPipeline);

            return {
                data: result[0]?.data || [],
                pagination: result[0]?.pagination || {
                    totalDocuments: 0,
                    page,
                    perPage,
                    totalPages: 0,
                    hasNext: false,
                    hasPrev: false,
                },
            };
        };
    }
    //highly efficient but suitable for large dataset need some work in here
    applyParallel = (schema: Schema) => {

        schema.statics.paginate = async function (
            pipeline: PipelineStage[],
            options: IPaginationPluginOptions
        ) {
            const page = toPositiveNumber(options.page, 1);
            const perPage = toPositiveNumber(options.perPage, 10);
            const skip = (page - 1) * perPage;
            const model = this as Model<any>;

            const countPipeline = [
                ...paginationPluginHelper.cleanPipelineForCount(pipeline),
                { $count: "totalDocuments" }
            ];
            const dataPipeline = [
                ...pipeline,
                ...(options.sort ? [{ $sort: options.sort }] : []),
                ...paginationPluginHelper.paginationDataPipeline(skip, perPage)
            ];

            const [dataResult, countResult] = await Promise.all([
                model.aggregate(dataPipeline),
                model.aggregate(countPipeline)
            ]);

            const totalDocuments = countResult[0]?.totalDocuments || 0;
            const totalPages = Math.ceil(totalDocuments / perPage);

            return {
                data: dataResult,
                pagination: {
                    totalDocuments,
                    page,
                    perPage,
                    totalPages,
                    hasNext: page < totalPages,
                    hasPrev: page > 1,
                },
            };
        };
    }
}

export const paginationModelPlugin = new PaginationModelPlugin();