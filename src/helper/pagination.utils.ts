import { paginationHelper } from "@/features/pagination/helpers/pagination.helper";

import { IInternalPaginationMeta } from "@/features/pagination/types/pagination.types";
export function formatPaginationResponse<T>(
  result: T,
  totalDocuments: number,
  pagination: IInternalPaginationMeta,
  meta?: any
) {
  const { page, limit, startIndex, endIndex } = pagination;

  const totalPages = Math.ceil(totalDocuments / limit);
  const paginationResult: any = {
    totalPages,
    totalDocuments,
    hasNext: totalPages > page,
    current: { page, limit },
  };

  if (startIndex >= totalDocuments) {
    return {
      pagination: paginationResult,
      result: [],
      meta
    };
  }

  if (startIndex > 0) {
    paginationResult.prev = { page: page - 1, limit };
  }
  if (endIndex < totalDocuments) {
    paginationResult.next = { page: page + 1, limit };
  }
  paginationResult.totalPages = totalPages;
  paginationResult.totalDocuments = totalDocuments;
  return {
    pagination: paginationResult,
    result: result,
    meta
  };
}

export interface INextCursor<T> {
  pagination: {
    limit: number;
    hasMore: boolean;
    nextCursor: unknown | null;
    totalCount?: number;
    page?: number
  };
  result: T[];
  meta?: T;
}

export function formatCursorPaginationResponse<T>(options: {
  result: T[];
  hasMore: boolean;
  incomingCursor: unknown | null;
  pageAttribute: IInternalPaginationMeta;
  totalCount?: number;
  meta?: any;
}): INextCursor<T> {
  const { result, hasMore, pageAttribute, incomingCursor, totalCount, meta } =
    options;

  const { limit } = pageAttribute;

  let nextCursor = incomingCursor ? incomingCursor : null;

  if (nextCursor && typeof incomingCursor === "object") {
    nextCursor = paginationHelper.encodeCursor(nextCursor);
  }
  return {
    pagination: {
      limit,
      hasMore,
      ...(totalCount !== undefined && { totalCount }),
      nextCursor,
    },
    result,
    meta,
  };
}



