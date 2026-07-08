// types/express/index.d.ts
import { cookieHelper } from "../../helper/cookie/cookie.helper";
import { IUserSubscription } from "../../features/subscription/models/userSubscription.model";
import "express";
import { MongoObjectId } from "../mongo/mongo.type";
import { IInternalPaginationMeta } from "@/features/pagination/types/pagination.types";
import { ISendResponse } from "../../helper/response/response.helper";
// import { Request } from "express";
import { Role } from "../../features/user/models/user/user.model";
export type SessionUserOptions = ReturnType<
  typeof cookieHelper.buildSessionOptions
>;
export interface IRealTimeSessionOptions {
  hasSession: boolean;
  requestOrigin: SessionUserOptions["requestOrigin"];
  deviceType: "mobile" | "web" | "unknown";
  devicePlatform?: "android" | "ios" | null;
}

declare global {
  namespace Express {
    interface Request {
      subscription?: IUserSubscription;
    }
  }
}
export interface SortOptions {
  sortField: string;
  sortOrder: "asc" | "desc";
  sortDirection: 1 | -1;
}

export interface SearchOptions {
  searchTerm: string;
}

export interface IQueryOptions {
  sort: SortOptions;
  search: SearchOptions;
};

declare module "express-serve-static-core" {
  interface Response {
    sendApiResponse: (result: ISendResponse) => void;
  }

  export interface ISessionUser {
    _id: MongoObjectId;
    id: string;
    role: Role;
    firstName?: string;
    lastName?: string;
    email?: string;
    company_detail?: MongoObjectId;
  }
  interface Request {
    user: ISessionUser;
    validated?: {
      body?: TValidated;
      query?: TValidated;
      params?: TValidated;
    };
    sessionOptions: SessionUserOptions & IRealTimeSessionOptions;
    pagination: IInternalPaginationMeta;
    queryOptions: IQueryOptions
  }
}

// export interface AuthRequest<TValidated = any> extends Request {
//   user: ISessionUser;
//   validated: {
//     body?: TValidated;
//     query?: TValidated;
//     params?: TValidated;
//   };
// }
