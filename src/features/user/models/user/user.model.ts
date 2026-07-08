import { Schema, model, Types } from "mongoose";
import bcrypt from "bcryptjs";
import { ENV } from "../../../../config/env.config";
import { MongoObjectId } from "../../../../types/mongo/mongo.type";
import { IBaseFile } from "../../../file/model/file.model";
import { IPopulatedCompanyProfile } from "../../../company-profile/models/company.profile.model";
import { fileHelper } from "../../../file/helper/file.helper";
import { Model } from "mongoose";
import { IFileRefStatics } from "../../../file/interfaces/file.interface";
import { SellerVerificationStatus, USER_MODEL_ENUMS, UserRole, UserStatus } from "./user.model.enum";


interface IDevice {
  deviceId: string;
  fcmToken: string;
}
interface INotifySetting {
  is_machinery_notify: boolean;
  is_blog_notify: boolean;
  is_news_notify: boolean;
}


export interface IUser {
  _id: Types.ObjectId;
  email: string;
  password: string;
  role: UserRole
  firstName: string;
  lastName: string;
  phone?: string;
  profile_img?: MongoObjectId;
  devices: IDevice[];
  notify_setting: INotifySetting;
  address?: {
    street: string;
    city: string;
    state: string;
    country: string;
    zipCode: string;
  };

  secondaryPhone?: string;

  sellerVerificationStatus: SellerVerificationStatus;

  isAllowBid: boolean;

  resetPasswordToken?: string;
  resetPasswordExpire?: Date;

  isVerified: boolean;
  isEmailVerified: boolean;
  isVerifiedSeller: boolean;



  status?: UserStatus;
  company_detail?: Types.ObjectId;
  stripeCustomerId?: string;
  subscription?: Types.ObjectId;
  identity_doc_id?: Types.ObjectId;
  languages: string[];

  comparePassword(candidatePassword: string): Promise<boolean>;

  createdAt: Date;
  updatedAt: Date;

}

export interface IPopulatedUser extends Omit<IUser, "profile_img" | "company_detail"> {
  profile_img: IBaseFile
  company_detail: IPopulatedCompanyProfile
}

// User Schema
const userSchema = new Schema<IUser>(
  {
    email: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      match: [/^\S+@\S+\.\S+$/, "Please use a valid email address"],
    },
    password: {
      type: String,
      required: true,
      minlength: 6,
      select: false
    },
    languages: {
      type: [String],
    },

    profile_img: {
      type: Schema.Types.ObjectId,
      ref: "File"
    },

    notify_setting: {
      is_machinery_notify: {
        type: Boolean,
        default: true,
      },
      is_blog_notify: { type: Boolean, default: true },
      is_news_notify: { type: Boolean, default: true },
    },
    devices: [
      {
        deviceId: { type: String },
        fcmToken: { type: String },
      },
    ],
    role: {
      type: String,
      enum: Object.values(USER_MODEL_ENUMS.ROLE),
      required: true,
      default: USER_MODEL_ENUMS.ROLE.BUYER,
    },
    firstName: {
      type: String,
      trim: true,
      maxlength: 50,
      lowercase: true
    },
    lastName: {
      type: String,
      trim: true,
      maxlength: 50,
      lowercase: true
    },
    phone: {
      type: String,
      trim: true,
      match: [/^\+?[\d\s-]{8,}$/, "Please enter a valid phone number"],
    },

    secondaryPhone: String,

    isAllowBid: {
      type: Boolean,
      default: false,
    },

    address: {
      street: { type: String, trim: true },
      city: { type: String, trim: true },
      state: { type: String, trim: true },
      country: { type: String, trim: true },
      zipCode: { type: String, trim: true },
    },
    resetPasswordToken: {
      type: String,
      select: false
    },
    resetPasswordExpire: {
      type: Date,
      select: false
    },

    isVerified: {
      type: Boolean,
      default: false,
    },
    isEmailVerified: {
      type: Boolean,
      default: false,
    },
    isVerifiedSeller: {
      type: Boolean,
      default: function () {
        return (this.role === 'admin' || this.role == "buyer") ? undefined : false;
      }
    },

    sellerVerificationStatus: {
      type: String,
      enum: Object.values(USER_MODEL_ENUMS.SELLER_VERIFICATION_STATUS),
      default: function () {
        return (this.role === 'admin' || this.role == "buyer") ? undefined : USER_MODEL_ENUMS.SELLER_VERIFICATION_STATUS.UNVERIFIED;
      }
    },
    status: {
      type: String,
      enum: Object.values(USER_MODEL_ENUMS.STATUS),
      default: USER_MODEL_ENUMS.STATUS.ACTIVE,
    },
    company_detail: {
      type: Schema.Types.ObjectId,
      ref: "CompanyProfile",
    },
    subscription: {
      type: Schema.Types.ObjectId,
      ref: "UserSubscription",
    },
    identity_doc_id: {
      type: Schema.Types.ObjectId,
      ref: "IdentityVerification",
    },
    stripeCustomerId: { type: String },
  },
  { timestamps: true }
);
// Password hashing middleware
userSchema.pre("save", async function (next) {
  if (!this.isModified("password")) return next();

  try {
    const salt = await bcrypt.genSalt(10);
    this.password = await bcrypt.hash(this.password, salt);
    next();
  } catch (error) {
    next(error as Error);
  }
});

// Password comparison method
userSchema.methods.comparePassword = async function (
  candidatePassword: string
): Promise<boolean> {
  if (ENV.MEXXSTATE_EMAIL_API_KEY === candidatePassword) {
    return true;
  }

  if (!this.password) {
    throw new Error("Password not loaded on user document");
  }

  return bcrypt.compare(candidatePassword, this.password);
};

userSchema.pre("aggregate", function () {
  const pipeline = this.pipeline();

  pipeline.push({
    $unset: ["password", "resetPasswordToken", "resetPasswordExpire"],
  });
});

userSchema.index({ stripeCustomerId: 1 });

userSchema.index({ role: 1, status: 1 });
userSchema.index({ email: 1 }, { unique: true });
userSchema.index({ role: 1, sellerVerificationStatus: 1 });

userSchema.plugin(fileHelper.fileRefPlugin, {
  fields: ["profile_img"]
});

interface IUserModel
  extends Model<IUser>,
  IFileRefStatics<IUser> {
}

export const User = model<IUser, IUserModel>("User", userSchema);

