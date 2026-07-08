
export interface IInternalPaginationMeta {
    startIndex: number;
    endIndex: number;
    page: number;
    limit: number;
    perPage: number;
    nextCursor?: string;
}

export interface IPaginationMeta {
    totalDocuments: number;
    page: number;
    perPage: number;
    totalPages: number;
    hasNext: boolean;
    hasPrev: boolean;
}

export interface IPaginationResult<T> {
    data: T[];
    pagination: IPaginationMeta;
}

export interface IPaginationPluginOptions {
    page: number;
    perPage: number;
    sort?: Record<string, 1 | -1>;
}

export type CursorData = string | Record<string, any>;

export type CursorPayload<T extends CursorData> = {
    v: 1;   // version
    d: T;   // cursor data (string OR object)
};