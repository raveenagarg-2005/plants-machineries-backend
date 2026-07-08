import { CursorData, CursorPayload, IPaginationResult } from "../types/pagination.types";


class PaginationHelper {
    encodeCursor<T extends CursorData>(data: T): string {
        const payload: CursorPayload<T> = {
            v: 1,
            d: data,
        };

        return Buffer.from(JSON.stringify(payload)).toString("base64url");
    }



    decodeCursor<T extends CursorData>(cursor: string): T {
        try {
            const decoded = JSON.parse(
                Buffer.from(cursor, "base64url").toString("utf-8")
            ) as CursorPayload<T>;

            if (!decoded || decoded.v !== 1 || decoded.d === undefined) {
                throw new Error("Invalid cursor format");
            }

            return decoded.d;
        } catch {
            throw new Error("Invalid or malformed cursor");
        }
    }

    transformPaginatedResponse(result: IPaginationResult<any>) {
        return {
            data: result.data,
            meta: {
                total: result.pagination.totalDocuments,
                page: result.pagination.page,
                limit: result.pagination.perPage,
                totalPages: result.pagination.totalPages
            }
        }
    }


}

export const paginationHelper = new PaginationHelper();