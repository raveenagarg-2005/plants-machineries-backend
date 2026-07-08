import { validateObjectId } from "../../../utils/mongo.helper";
import { IBaseFile } from "../model/file.model";
import _, { get } from "lodash"
// interface TransformOptions {
//     returnType?: "url" | "full" | "raw";
// }

// type FileValue = IBaseFile | IBaseFile[] | null;

// type FileTransformInput =
//     | Record<string, FileValue>
//     | Record<string, FileValue>[];

class FileTransformServiceClass {

    // init() { }
    // private buildUrl(path: string): string {
    //     return path;
    // }

    // private transformSingle(
    //     file: IBaseFile,
    //     returnType: "url" | "full" | "raw"
    // ) {
    //     if (returnType === "raw") return file;

    //     const url = this.buildUrl(file.path);

    //     if (returnType === "url") return url;

    //     return {
    //         ...file,
    //         // tempId: Math.random().toString(36).slice(2, 9),
    //         url
    //     };
    // }

    // private transformObject(
    //     obj: Record<string, FileValue>,
    //     returnType: "url" | "full" | "raw"
    // ) {
    //     const result: Record<string, any> = {};

    //     for (const key of Object.keys(obj)) {
    //         const value = obj[key];

    //         if (!value) {
    //             result[key] = null;
    //             continue;
    //         }

    //         if (Array.isArray(value)) {
    //             if (value.length === 0) {
    //                 result[key] = null;
    //                 continue;
    //             }

    //             const transformed = value.map(file =>
    //                 this.transformSingle(file, returnType)
    //             );

    //             result[key] =
    //                 transformed.length === 1 ? transformed[0] : transformed;

    //             continue;
    //         }

    //         result[key] = this.transformSingle(value, returnType);
    //     }

    //     return result;
    // }
    // transform(
    //     input: FileTransformInput,
    //     options: TransformOptions = {}
    // ) {
    //     const { returnType = "url" } = options;

    //     if (Array.isArray(input)) {
    //         return input.map(obj =>
    //             this.transformObject(obj, returnType)
    //         );
    //     }

    //     return this.transformObject(input, returnType);
    // }
    // extractFileIds<T extends Record<string, any>>(
    //     doc: T | T[] = {} as T,
    //     fields: string[] = []
    // ): string[] {
    //     const ids: string[] = [];

    //     const docs = Array.isArray(doc) ? doc : [doc];

    //     for (const item of docs) {
    //         for (const field of fields) {
    //             const val = get(item, field);

    //             if (Array.isArray(val)) {
    //                 ids.push(...val.map(String));
    //             } else if (val != null) {
    //                 ids.push(String(val));
    //             }
    //         }
    //     }

    //     return Array.from(new Set(ids));
    // }

    extractFileIds<T extends Record<string, any>>(
        doc: T | T[] = {} as T,
        fields: string[] = []
    ): string[] {
        const docs = Array.isArray(doc) ? doc : [doc];

        const extractDeep = (item: any, parts: string[]): any[] => {
            if (!parts.length || item == null) return [];

            const [top, ...rest] = parts;
            const val = get(item, top);

            if (!rest.length) return _.castArray(val).filter(Boolean);

            // If array, recurse into each entry
            if (Array.isArray(val)) {
                return _.flatMap(val, entry => extractDeep(entry, rest));
            }

            return extractDeep(val, rest);
        };

        return _.uniq(
            fields.flatMap(field =>
                _.flatMap(docs, item =>
                    extractDeep(item, field.split('.')).map(String)
                )
            )
        );
    }
}

const fileTransformService = new FileTransformServiceClass();
export { fileTransformService };


