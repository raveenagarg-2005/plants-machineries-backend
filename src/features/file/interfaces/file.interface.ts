import { FilterQuery, Model, UpdateQuery, QueryOptions } from "mongoose";
import { MongoObjectId } from "../../../types/mongo/mongo.type";
// import { UpdateOptions } from "mongodb";


interface IBaseFileRef {
    uploadedBy: MongoObjectId;
    session: any;
}

//internal interface
interface IFileRefInternal<T> extends IBaseFileRef {
    Model: Model<T>;
    fields: string[];
}
export interface IUpdateFileRefInternal<T>
    extends IFileRefInternal<T> {
    id: any;
    updatePayload: UpdateQuery<T>;
    filter?: FilterQuery<T>;
    updateOptions?: QueryOptions;
}


export interface IInsertFileRefInternal<T>
    extends IFileRefInternal<T> {
    insertPayload: Partial<T>[];
}

export interface IDeleteFileRefInternal<T>
    extends IFileRefInternal<T> {
    id: any;
    filter?: FilterQuery<T>;
}


//public interface

interface IUpdateFileRefParams<T> extends IBaseFileRef {
    id: any;
    updatePayload: UpdateQuery<T>;
    filter?: FilterQuery<T>;
    updateOptions?: QueryOptions;

}

interface IInsertFileRefParams<T> extends IBaseFileRef {
    insertPayload: Partial<T>[];
}

interface IDeleteFileRefParams<T> extends IBaseFileRef {
    id: any;
    filter?: FilterQuery<T>;
}

export interface IFileRefStatics<T> {
    updateWithFileSync(params: IUpdateFileRefParams<T>): Promise<T>;
    insertWithFileSync(params: IInsertFileRefParams<T>): Promise<T[]>;
    deleteWithFileSync(params: IDeleteFileRefParams<T>): Promise<T>;
}