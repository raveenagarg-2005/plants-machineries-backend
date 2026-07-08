
import { Request, Response, NextFunction } from "express";
import { IInternalPaginationMeta } from "../types/pagination.types";
import { IQueryOptions, SearchOptions, SortOptions } from "@/types/express";

type QueryPaginationOptions = Pick<
    IInternalPaginationMeta,
    "limit" | "page" | "perPage" | "nextCursor"
>;

type QuerySortOptions = Partial<
    Pick<SortOptions, "sortField" | "sortOrder">
>;

type QuerySearchOptions = Partial<
    Pick<SearchOptions, "searchTerm">
>;

export interface IBaseQueryParams extends
    QueryPaginationOptions,
    QuerySearchOptions,
    QuerySortOptions { }


class PaginationMiddleware {

    parseQueryOptions(
        req: Request,
        _res: Response,
        next: NextFunction,
    ) {
        const queryOptions = req.query as Partial<IBaseQueryParams>;

        const page =
            parseInt(String(queryOptions.page ?? "1"), 10) || 1;

        const limit =
            parseInt(
                String(queryOptions.limit ?? queryOptions.perPage ?? "10"),
                10
            ) || 10;

        const nextCursor: string | undefined = queryOptions.nextCursor;

        const pagination: IInternalPaginationMeta = {
            startIndex: (page - 1) * limit,
            endIndex: page * limit,
            page,
            limit,
            perPage: limit,
            ...(nextCursor && { nextCursor }),
        };


        req.pagination = pagination;

        const searchTerm: string = queryOptions.searchTerm || "";
        const sortField: string = queryOptions.sortField || "createdAt";
        const sortOrder: "asc" | "desc" = queryOptions.sortOrder === "asc" ? "asc" : "desc";

        const queryConfig: IQueryOptions = {
            sort: {
                sortField,
                sortOrder,
                sortDirection: sortOrder === "desc" ? -1 : 1,
            },
            search: {
                searchTerm,
            },
        };
        req.queryOptions = queryConfig

        next();
    }
}

export const paginationMiddleware = new PaginationMiddleware();