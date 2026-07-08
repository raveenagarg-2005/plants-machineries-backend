import { PipelineStage } from "mongoose";



export type LookupPipelineStage =
    Exclude<
        PipelineStage,
        PipelineStage.Merge | PipelineStage.Out
    >;

interface LookupPipelineOptions {
    from: string;

    localField: string;
    foreignField?: string;

    as?: string;

    unwind: boolean;
    preserveNull?: boolean;

    /**
     * Optional extra pipeline stages AFTER base match
     */
    pipeline?: PipelineStage[];

    /**
     * If true → disables automatic $expr join match
     */
    disableAutoMatch?: boolean;

    lookupProject?: Record<string, any>;
    rootProject?: Record<string, any>;

}

export function createLookupPipeline(options: LookupPipelineOptions): PipelineStage[] {
    const {
        from,
        localField,
        foreignField = "_id",
        as = localField,
        unwind = false,
        preserveNull = true,
        pipeline,
        disableAutoMatch = false,
        // project,
        lookupProject,
        rootProject,
    } = options;
    const isArrayCheck = { $isArray: "$$localValue" };

    // 1. Base match (safe default join logic)
    const baseMatch: PipelineStage.Match = {
        $match: {
            ...(disableAutoMatch
                ? {}
                : {
                    $expr: {
                        $cond: [
                            isArrayCheck,
                            { $in: [`$${foreignField}`, "$$localValue"] },
                            { $eq: [`$${foreignField}`, "$$localValue"] },
                        ],
                    },
                }),
        },
    };

    // 2. Final lookup pipeline
    let lookupPipeline: any[] = [];

    if (pipeline?.length) {
        // Hybrid mode: base match + user pipeline
        lookupPipeline = disableAutoMatch
            ? pipeline
            : [baseMatch, ...pipeline];
    } else {
        // Default mode: only base match
        lookupPipeline = disableAutoMatch ? [] : [baseMatch];
    }

    if (lookupProject) {
        lookupPipeline.push({ $project: lookupProject });
    }
    const result: PipelineStage[] = [
        {
            $lookup: {
                from,
                let: { localValue: `$${localField}` },
                pipeline: lookupPipeline,
                as,
            },
        },
    ];

    if (unwind) {
        result.push({
            $unwind: {
                path: `$${as}`,
                preserveNullAndEmptyArrays: preserveNull,
            },
        });
    }

    if (rootProject) {
        result.push({
            $project: rootProject,
        });
    }

    return result;
}


interface FileLookupPipelineOptions {
    localField: string;
    as?: string;
    unwind: boolean;
    preserveNull?: boolean;
    mode?: "url" | "full" | "raw";
}

export function createFileLookupPipeline(
    options: FileLookupPipelineOptions
): PipelineStage[] {
    const {
        localField,
        as = localField,
        unwind = true,
        preserveNull = true,
        mode = "full",
    } = options;

    const lookupPipeline: PipelineStage[] = [];

    if (mode === "url") {
        lookupPipeline.push({
            $project: {
                _id: 0,
                path: 1,
            },
        });
    } else if (mode === "full") {
        lookupPipeline.push({
            $project: {
                _id: 1,
                path: 1,
                fileMeta: 1,
            },
        });
    }

    const pipeline = createLookupPipeline({
        from: "files",
        localField,
        foreignField: "_id",
        as,
        unwind: false,
        pipeline: lookupPipeline,
    });

    if (unwind) {
        pipeline.push({
            $unwind: {
                path: `$${as}`,
                preserveNullAndEmptyArrays: preserveNull,
            },
        });
    }

    if (mode === "url") {
        pipeline.push({
            $addFields: {
                [as]: `$${as}.path`,
            },
        });
    }

    return pipeline;
}