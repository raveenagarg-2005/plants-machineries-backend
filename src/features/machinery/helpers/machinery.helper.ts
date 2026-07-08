import { UserRole } from "@/features/user/models/user/user.model.enum";
import { IPopulatedMachinery } from "../models/machinery/machinery.model";

export interface IAction {
    visible: boolean | null;
    enabled: boolean | null;
    reason?: string;
}


interface ISellerMachineryActions {
    edit: IAction;
    markAsSold: IAction;
    applyForAuction: IAction;
    viewMakeOffers: IAction;
    viewAvailabilityEnquiries: IAction;
    viewUpdateLogs: IAction;
    bidListing: IAction;
}

interface IBuyerMachineryActions {
    bidListing: IAction;
    makeOffer: IAction;
    makeAvailabilityEnquiry: IAction;
}

type IMachineryActions =
    | ISellerMachineryActions
    | IBuyerMachineryActions;

export const createAction = ({
    visible = true,
    enabled = true,
    reason,
}: Partial<IAction> = {}): IAction => ({
    visible,
    enabled: visible && enabled,
    ...(visible && !enabled && reason ? { reason } : {}),
});

export type IMachineryActionPayload = Pick<
    IPopulatedMachinery,
    | "status"
    | "availability"
    | "allowForListingStatus"
    | "isMakeOfferable"
    | "isAuctionAllow"
    | "isPremium"
    | "auction"
    | "auctionApprovalStatus"
    | "auctionRunningStatus"
>;

export function createMachineryActions({
    hasUpdateLogs = null,
    machinery,
    role,
}: {
    role: UserRole;
    machinery: IMachineryActionPayload;
    hasUpdateLogs?: boolean | null;
}): IMachineryActions {

    const hasAuction = Boolean(machinery?.auction)
    if (role === "seller") {

        return {
            edit: createAction({
                visible:
                    machinery?.availability == "available"
                    && machinery?.allowForListingStatus !== "pending",

                enabled:
                    machinery?.status === "active" &&
                    (!machinery?.auction ||
                        machinery?.auctionApprovalStatus === "rejected"),
                reason: "Listing cannot be edited",
            }),

            markAsSold: createAction({
                visible:
                    machinery.status === "active"
                    && machinery.allowForListingStatus === "approved"
                    && machinery.availability === "available"
                    && !hasAuction
                ,
                reason: "Machinery is already sold",
            }),

            applyForAuction: createAction({
                visible:
                    machinery.availability === "available"
                    && machinery?.status === "active"
                    && machinery.allowForListingStatus === "approved"
                    && machinery.isMakeOfferable
                    && !hasAuction,
            }),

            viewMakeOffers: createAction({
                visible:
                    machinery.status === "active"
                    && machinery?.allowForListingStatus === "approved"
                    && machinery?.auctionRunningStatus != "active"
                    && (machinery?.isMakeOfferable ||
                        machinery?.isAuctionAllow)
            }),

            viewAvailabilityEnquiries: createAction({
                visible:
                    machinery.status === "active"
                    && machinery.allowForListingStatus === "approved"
                    && machinery.isPremium,
            }),

            viewUpdateLogs: createAction({
                visible: hasUpdateLogs !== null ?
                    (machinery.status === "active"
                        && machinery.allowForListingStatus === "approved") : null,
                enabled: Boolean(hasUpdateLogs),
                reason: "No update logs available",
            }),
            bidListing: createAction({
                visible:
                    machinery.status === "active" &&
                    machinery?.isAuctionAllow &&
                    (machinery?.auctionRunningStatus === "active" || machinery?.auctionRunningStatus === "closed")
            }),
        };
    }

    return {
        bidListing: createAction({
            visible:
                machinery.status === "active" &&
                machinery?.isAuctionAllow &&
                (machinery?.auctionRunningStatus === "active" || machinery?.auctionRunningStatus === "closed"),
        }),

        makeOffer: createAction({
            visible:
                machinery.availability === "available"
                && machinery.status === "active"
                && machinery.allowForListingStatus === "approved"
                && machinery.isMakeOfferable,

        }),

        makeAvailabilityEnquiry: createAction({
            visible:
                machinery.availability === "available"
                && machinery.status === "active"
                && machinery.allowForListingStatus === "approved"
                && machinery.isPremium
                && machinery.availability === "available",
        }),
    };
}




