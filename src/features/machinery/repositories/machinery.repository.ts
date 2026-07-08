import { MongoObjectId } from "@/types/mongo/mongo.type";
import { Machinery } from "../models/machinery/machinery.model";
import { ClientSession } from "mongoose";

import { AuctionDetailsModel } from "@/features/auction/models/auction/auction.model";
import { AUCTION_MODEL_ENUMS } from "@/features/auction/models/auction/auction.model.enum";
import { MACHINERY_MODEL_ENUMS } from "../models/machinery/machinery.model.enum";


class MachineryRepository {

    async updateMachinerySuspensionStatus({
        machineryId,
        isSuspended,
        session
    }: {
        machineryId: MongoObjectId;
        isSuspended: boolean;
        session: ClientSession;
    }) {
        const now = new Date();

        const auction = await AuctionDetailsModel.findOneAndUpdate(
            {
                machinery: machineryId,
                approvedByAdmin: AUCTION_MODEL_ENUMS.APPROVED_BY_ADMIN.PENDING
            },
            {
                $set: isSuspended
                    ? {
                        rejectReason: "Automatically rejected due to machinery suspension",
                        approvedByAdmin: AUCTION_MODEL_ENUMS.APPROVED_BY_ADMIN.REJECTED,
                    }
                    : {
                        status: AUCTION_MODEL_ENUMS.STATUS.UPCOMING,
                        approvedByAdmin: AUCTION_MODEL_ENUMS.APPROVED_BY_ADMIN.PENDING,
                    }
            },
            {
                new: true,
                session
            }
        );

        const machineryUpdate: Record<string, any> = {
            status: isSuspended
                ? MACHINERY_MODEL_ENUMS.STATUS.SUSPENDED
                : MACHINERY_MODEL_ENUMS.STATUS.ACTIVE,
            isEditable: !isSuspended
        };

        if (auction) {
            machineryUpdate.auctionRunningStatus = auction.status;
            machineryUpdate.auctionApprovalStatus = auction.approvedByAdmin;
            machineryUpdate.auctionUpdatedAt = now;
        }

        const updatedMachinery = await Machinery.findOneAndUpdate(
            { _id: machineryId },
            {
                $set: machineryUpdate
            },
            { session, new: true, runValidators: true }
        );
        return {
            updatedMachinery
        }
    }


}

export const machineryRepository = new MachineryRepository();