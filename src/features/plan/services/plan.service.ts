import { NotFoundError } from "../../../helper/error-handler/ApiError";
import { MongoObjectId } from "../../../types/mongo/mongo.type";
import { PlanDetailsModel } from "../models/plans.model";
import { UserSubscriptionModel } from "../../subscription/models/userSubscription.model";



interface IGetAllPlans {
    userId: MongoObjectId

}

interface IGetPlanById {
    planId: MongoObjectId,
}


class PlanServiceClass {
    private get currentDate() {
        return new Date();
    }

    async getAllPlans(options: IGetAllPlans) {
        const { userId } = options

        const plans = await PlanDetailsModel
            .find({ isActive: true })
            .sort({ price: 1 })
            .lean();

        const subscription = userId
            ? await UserSubscriptionModel
                .findOne({ userId })
                .sort({ createdAt: -1 })
                .lean()
            : null;

        const activePlanId = subscription?.planId?.toString() ?? null;

        const existingSubscribedPlan = activePlanId
            ? plans.find(p => p._id.toString() === activePlanId)
            : null;

        const transformedPlans = plans.map(plan => {
            const planId = plan._id.toString();

            const isSubscribed =
                userId && activePlanId ? planId === activePlanId : null;

            let isAllowedToPurchase: boolean | null = null;

            // No active subscription or expired → can purchase any plan
            if (!subscription || subscription?.status === "expired") {
                isAllowedToPurchase = true;
            }
            // Already subscribed to this plan → no action
            else if (isSubscribed) {
                isAllowedToPurchase = null;
            }
            // Downgrade prevention hit condition for other remaining plans when subscription is there other then expired
            else {
                isAllowedToPurchase =
                    (existingSubscribedPlan?.price ?? 0) <= (plan.price ?? 0);
            }

            return {
                ...plan,
                isSubscribed,
                isAllowedToPurchase,
            };
        });

        return transformedPlans

    }
    async getAllPlansForAdmin() {
        const plans = await PlanDetailsModel
            .find()
            .sort({ createdAt: -1 })
            .lean();
        return plans;
    }

    async getPlansById(options: IGetPlanById) {
        const { planId } = options

        const planDetails = await PlanDetailsModel.findById(planId);
        if (!planDetails) {
            throw new NotFoundError("Plan details not found")
        }
        return planDetails
    }
}



export const planService = new PlanServiceClass()