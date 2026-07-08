import { PipelineStage } from "mongoose";


class PaginationPluginHelper {
    paginationDataPipeline = (
        skip: number,
        perPage: number
    ): PipelineStage.FacetPipelineStage[] => {
        return [
            { $skip: skip },
            { $limit: perPage },
        ];
    };

    paginationMetaPipeline = (
        page: number,
        perPage: number
    ): PipelineStage.FacetPipelineStage[] => {
        return [
            { $count: "totalDocuments" },
            {
                $project: {
                    totalDocuments: 1,

                    page: { $literal: page },
                    perPage: { $literal: perPage },

                    totalPages: {
                        $ceil: {
                            $divide: ["$totalDocuments", perPage],
                        },
                    },

                    hasNext: {
                        $lt: [
                            page,
                            {
                                $ceil: {
                                    $divide: ["$totalDocuments", perPage],
                                },
                            },
                        ],
                    },

                    hasPrev: {
                        $gt: [page, 1],
                    },
                },
            },
        ];
    };

    createPaginationFacetPipeline = (options: {
        page: number;
        perPage: number;
    }): PipelineStage[] => {
        const { page, perPage } = options;
        const skip = (page - 1) * perPage;

        return [
            {
                $facet: {
                    data: this.paginationDataPipeline(skip, perPage),
                    meta: this.paginationMetaPipeline(page, perPage),
                },
            } as PipelineStage.Facet,

            {
                $project: {
                    data: 1,
                    pagination: {
                        $ifNull: [
                            { $arrayElemAt: ["$meta", 0] },
                            {
                                totalDocuments: 0,
                                page,
                                perPage,
                                totalPages: 0,
                                hasNext: false,
                                hasPrev: false,
                            },
                        ],
                    },
                },
            },
        ];
    };
    cleanPipelineForCount = (pipeline: PipelineStage[]): PipelineStage[] => {
        const matchStages = pipeline.filter(stage => '$match' in stage) as PipelineStage.Match[];
        const matchString = JSON.stringify(matchStages);

        return pipeline.filter((stage) => {
            const stageType = Object.keys(stage)[0];

            if (stageType === "$unwind") {
                const unwindField = (stage as any).$unwind?.path || (stage as any).$unwind;
                const fieldName = unwindField?.replace("$", "");
                //we will only keep if match uses nested field e.g. "seller.name"
                if (matchString.includes(`"${fieldName}.`)) return true;
                return false;
            }

            if (stageType === "$lookup") {
                const lookupAsField = (stage as any).$lookup.as;
                //we will only keep if match uses nested field e.g. "seller.name" not just "seller"
                if (matchString.includes(`"${lookupAsField}.`)) return true;
                return false;
            }

            const nonCountStages = ["$project", "$unset"];
            if (nonCountStages.includes(stageType)) return false;

            return true;
        });
    };
}

export const paginationPluginHelper = new PaginationPluginHelper();