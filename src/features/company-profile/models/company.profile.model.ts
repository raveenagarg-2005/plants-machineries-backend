import { Model, Types } from "mongoose";
import { Schema, model } from "mongoose";
import { MongoObjectId } from "../../../types/mongo/mongo.type";
import { IBaseFile } from "../../file/model/file.model";
import { IFileRefStatics } from "../../file/interfaces/file.interface";
import { fileHelper } from "../../file/helper/file.helper";
import { COMPANY_PROFILE_MODEL_ENUMS, CompanyDealsIn, CompanyStatus } from "./company.profile.model.enum";

export interface ICompanyProfile {
    _id: MongoObjectId,
    fullName: string;
    companyName: string;
    companyEmail: string;
    companyPhone: string;
    companyAddress: string;
    about?: string;
    website?: string; // Assuming a string URL to the website
    companyLogo: MongoObjectId; // Assuming a string URL to the companyLogo

    //Company Location
    country?: string;
    state?: string;

    designation?: string;
    // Legal & Registration
    tradeLicenseNumber: string;
    documentUrl: MongoObjectId; // Assuming a string URL to the uploaded document
    establishedDate?: Date; // Assuming a Date object for the date when the seller request was established



    // Specialization & Business Scope
    specialization: string[];
    // dealsIn?: string[];
    deals_in?: CompanyDealsIn[];



    // Status
    status: CompanyStatus;
    rejectReason?: string;


    // Contact
    clientEmail?: string;


    //business type 
    businessType: string[];

    // Relations
    // sellerId?: Schema.Types.ObjectId;
    // queryId: Schema.Types.ObjectId;
    seller_id?: MongoObjectId;
    // query_id: MongoObjectId;


    //factory
    factoryDetails: {
        location: string;
        size: string;
        qcStaffCount: number;
        rndStaffCount: number;
        productionLines: number;
        annualCapacity: number;
        leadTimeDays: number;
    };

    //trading details
    tradingDetails: {
        totalAnnualRevenue: string;
        exportPercentage: number;
        nearestPort: string;
        overseasOfficeLocation?: string;
    }

    // Certifications
    certifications: {
        _id: Types.ObjectId,
        title: string;
        authority: string;
        description: string;
        issuedDate: Date;
        expiryDate: Date;
        documentUrl: MongoObjectId;
    }[]
    //quality control process
    qualityControlProcessDescription: string;

}


export interface IPopulatedCompanyProfile extends Omit<ICompanyProfile, "companyLogo" | "documentUrl"> {
    companyLogo: IBaseFile,
    documentUrl: IBaseFile
}

const certificationSchema = new Schema(
    {
        title: { type: String, required: true, trim: true },
        authority: { type: String, required: true, trim: true },
        description: { type: String, trim: true },
        issuedDate: { type: Date, required: true },
        expiryDate: { type: Date },
        documentUrl: {
            ref: "File",
            type: Schema.Types.ObjectId,
            required: true
        },
    },
    { _id: true }
);


const companyProfileSchema = new Schema<ICompanyProfile>(
    {
        fullName: {
            type: String,
            required: true,
            trim: true,
            minlength: 2,
        },
        companyName: {
            type: String,
            required: true,
            trim: true,
            minlength: 2,
        },
        companyEmail: {
            type: String,
            required: true,
            trim: true,
            lowercase: true,
            match: [/^\S+@\S+\.\S+$/, "Please enter a valid email address"],
        },
        companyPhone: {
            type: String,
            required: true,
            trim: true,
            match: [/^\+?[1-9]\d{1,14}$/, "Please enter a valid phone number"],
        },
        companyAddress: {
            type: String,
            required: true,
            trim: true,
        },

        about: {
            type: String,
            trim: true,
            maxlength: 1000,
        },

        companyLogo: {
            ref: "File",
            type: Schema.Types.ObjectId,
            required: true
        },
        website: {
            type: String,
            trim: true,
        },


        //Company Location
        state: {
            type: String,
            required: true,
            trim: true,
        },
        country: {
            type: String,
            required: true,
            trim: true,
        },


        // Specialization & Business Scope

        deals_in: {
            type: [String],
            enum: Object.values(COMPANY_PROFILE_MODEL_ENUMS.DEALS_IN),
            default: [COMPANY_PROFILE_MODEL_ENUMS.DEALS_IN.NEW],
        },

        specialization: {
            type: [String],
            required: true,
            trim: true,
        },

        // Legal & Registration
        tradeLicenseNumber: {
            type: String,
            required: true,
            trim: true,
        },
        documentUrl: {
            ref: "File",
            type: Schema.Types.ObjectId,
            required: true
        },
        establishedDate: {
            type: Date,
            default: Date.now,
        },

        designation: {
            type: String,
            trim: true
        },
        // // relations
        // query_id: {
        //     type: Schema.Types.ObjectId,
        //     ref: "SellByInquiryRequest",
        //     required: true,
        // },

        seller_id: {
            type: Schema.Types.ObjectId,
            ref: "User",
        },


        // Contact
        clientEmail: {
            type: String,
            required: true,
            trim: true,
            lowercase: true,
            match: [/^\S+@\S+\.\S+$/, "Please enter a valid email address"],
        },


        //business type

        businessType: {
            type: [String],

        },

        //factory details
        factoryDetails: {
            type: {
                location: { type: String, required: true, trim: true },
                size: { type: String, required: true },
                qcStaffCount: { type: Number, required: true, min: 0 },
                rndStaffCount: { type: Number, required: true, min: 0 },
                productionLines: { type: Number, required: true, min: 0 },
                annualCapacity: { type: Number, required: true, min: 0 },
                leadTimeDays: { type: Number, required: true, min: 0 },
            },
            required: false,
        },

        //trading 
        tradingDetails: {
            type: {
                totalAnnualRevenue: { type: String, required: true, trim: true },
                exportPercentage: {
                    type: Number,
                    required: true,
                    min: 0,
                    max: 100,
                },
                nearestPort: { type: String, required: true, trim: true },
                overseasOfficeLocation: { type: String, trim: true },
            },
            required: false
        },

        //certification
        certifications: {
            type: [certificationSchema],
            required: false
        },

        //qc process description
        qualityControlProcessDescription: {
            type: String,
            required: false,
            trim: true,
        },


        // Status
        status: {
            type: String,
            enum: Object.values(COMPANY_PROFILE_MODEL_ENUMS.STATUS),
            default: COMPANY_PROFILE_MODEL_ENUMS.STATUS.PENDING,
        },

        rejectReason: {
            type: String,
            validate: {
                validator: function (this: any, value: string) {
                    if (this.status === "rejected") {
                        return value && value.trim().length > 0;
                    }
                    return true;
                },
                message: "rejectReason is required when status is 'rejected'.",
            },
        },

        //// factory information


    },
    {
        timestamps: true,
    }
);

companyProfileSchema.plugin(fileHelper.fileRefPlugin, {
    fields: ["companyLogo", "documentUrl", "certifications.documentUrl"]
});

interface ICompanyProfileModel extends Model<ICompanyProfile>, IFileRefStatics<ICompanyProfile> { }

export const CompanyProfileModel = model<ICompanyProfile, ICompanyProfileModel>(
    "CompanyProfile",
    companyProfileSchema
);
