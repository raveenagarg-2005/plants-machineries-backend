
import { BadRequestError, NotFoundError } from "@/helper/error-handler/ApiError";
import { MongoObjectId } from "@/types/mongo/mongo.type";
import { PolicyModel } from "../models/policy.model";

class PolicyService {
    // 🟢 Create
    async create(options: { payload: any }) {
        const { payload = {} } = options ?? {}
        const isPolicyExist = await PolicyModel.findOne({
            type: payload?.type,
        });

        if (isPolicyExist) {
            throw new BadRequestError("Policy already exists for this type")
        }

        await PolicyModel.create(payload);

        // res.status(201).json({
        //     message: "Privacy policy created successfully",
        //     policy,
        // });

    }

    // 🔵 Get All
    async getAll() {
        const policies = await PolicyModel
            .find()
            .sort({ createdAt: -1 });
        return policies;
        // res.status(200).json(policies);

    }

    // 🔍 Get by ID/Type
    async getById(options: { type: any }) {
        const { type } = options ?? {}
        // const policy = await PrivacyPolicy.findOne({ type: req.query.type });
        const policy = await PolicyModel.findOne({ type });


        if (!policy) {
            return {
                message: "Policy not found",
                data: []
            }
            // res.status(200).json({ message: "Policy not found", data: null });
            // return;
        }
        return {
            data: policy
        }
        // res.status(200).json({ data: policy });

    }

    // ✏️ Update
    async update(options: { policyId: MongoObjectId, payload: any }) {
        const { payload, policyId } = options ?? {}
        // const updated = await PrivacyPolicy.findByIdAndUpdate(
        //     req.params.id,
        //     req.body,
        //     { new: true }
        // );
        const updated = await PolicyModel.findByIdAndUpdate(
            policyId,
            payload,
            { new: true }
        );
        if (!updated) {
            throw new BadRequestError("Policy already exists for this type")
        }

    }

    // ❌ Delete
    async delete(options: { policyId: MongoObjectId }) {
        const { policyId } = options ?? {}
        // const deleted = await PrivacyPolicy.findByIdAndDelete(req.params.id);
        const deleted = await PolicyModel.findByIdAndDelete(policyId);

        if (!deleted) {
            throw new NotFoundError("Policy already exists for this type")
        }

    }





    async getByType(options: { type: any }) {
        const { type } = options ?? {}
        // const { type } = req.params;
        const policy = await PolicyModel.findOne({ type, isActive: true });

        if (!policy) {
            throw new NotFoundError("Policy not found or inactive")
        }
        return policy
        // res.status(200).json(policy);

    }

    // Get all active policies (for footer/SEO/etc.)
    async getAllActive() {
        const policies = await PolicyModel.find({ isActive: true }).sort({
            createdAt: -1,
        });
        return policies;
        // res.status(200).json(policies);

    }
}

export const policyService = new PolicyService();
