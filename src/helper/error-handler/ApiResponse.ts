import { IPaginationMeta } from "@/features/pagination/types/pagination.types";


export class ApiResponse<T = any, M = any> {
    success: boolean;
    statusCode: number;
    message: string;

    data?: T;
    pagination?: IPaginationMeta;
    meta?: M;

    constructor(
        statusCode: number,
        message: string,
        options?: {
            data?: T;
            pagination?: IPaginationMeta;
            meta?: M;
        }
    ) {
        this.success = true;
        this.statusCode = statusCode;
        this.message = message;

        this.data = options?.data;
        this.pagination = options?.pagination;
        this.meta = options?.meta;
    }
}