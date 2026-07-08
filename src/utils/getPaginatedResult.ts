import { Document, Query } from "mongoose";

interface PaginationOptions<T> {
  page?: any; // 👈 allows more flexible input like from req.query
  limit?: any;
  queryBuilder: Query<T[], T>;
}

export const getPaginatedResult = async <T extends Document>({
  page = 1,
  limit = 10,
  queryBuilder,
}: PaginationOptions<T>) => {
  const parsedPage = Math.max(parseInt(page as string) || 1, 1);
  const parsedLimit = Math.max(parseInt(limit as string) || 10, 1);
  const skip = (parsedPage - 1) * parsedLimit;

  const [totalDocuments, data] = await Promise.all([
    queryBuilder.model.countDocuments(queryBuilder.getQuery()),
    queryBuilder.clone().skip(skip).limit(parsedLimit),
  ]);
  const totalPages = Math.ceil(totalDocuments / parsedLimit)
  return {
    page: parsedPage,
    totalPages,
    hasMore: totalPages > page,
    totalCount: totalDocuments,
    limit: parsedLimit,
    data,
  };
};


