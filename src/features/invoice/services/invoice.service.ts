import fs from "fs";
import path from "path";
import { MongoObjectId } from "@/types/mongo/mongo.type";
import { AuctionDetailsModel } from "@/features/auction/models/auction/auction.model";
import { BadRequestError, ConflictError, ForbiddenError, NotFoundError } from "@/helper/error-handler/ApiError";
import { InvoiceModel } from "../models/invoice.model";
import { BidModel } from "@/features/auction/models/bid/bid.model";
import { notifyHubService } from "@/features/notification/services/notification.notify.service";
import { ENV } from "@/config/env.config";
import { PipelineStage } from "mongoose";
import { generateInvoicePdfWithUi, mapInvoiceToPdfDto } from "../utils/invoice.pdf.util";
import { withMongoTransaction } from "@/utils/mongo.helper";


class InvoiceService {
    async createInvoiceForAuction(options: { auctionId: MongoObjectId, bidderId: MongoObjectId }) {
        const { auctionId, bidderId } = options ?? {}
        // const auctionId = req.params.auction;
        // const { bidderId } = req.body; // Optional

        // Check auction exists
        const auction = await AuctionDetailsModel.findById(auctionId);
        if (!auction) {
            throw new NotFoundError("Auction not found");
        }

        // ---- Check Existing Invoices ----
        const existingInvoices = await InvoiceModel.find({ auction: auctionId });

        // If ANY invoice exists AND status is not cancelled → block
        const activeInvoice = existingInvoices.find(
            inv => inv.status !== "cancelled"
        );

        if (activeInvoice) {
            throw new ConflictError("Invoice already created for this auction")
        }

        // If invoice exists AND is paid, block regeneration
        const paidInvoice = existingInvoices.find(
            inv => inv.paymentStatus === "paid"
        );
        if (paidInvoice) {
            throw new ConflictError("Invoice already paid. Cannot regenerate.")
        }

        let selectedBid: any = null;

        // 📌 CASE 1: Admin passed bidderId → Validate and use that bidder
        if (bidderId) {
            selectedBid = await BidModel.findOne({
                auction: auctionId,
                bidder: bidderId,
            })
                .sort({ amount: -1 })
                .populate("bidder")
                .populate({
                    path: "auction",
                    populate: {
                        path: "machinery",
                        populate: { path: "seller" },
                    },
                });

            if (!selectedBid) {
                throw new NotFoundError("Invalid bidder. No bid found for this auction.")
            }
        }

        // 📌 CASE 2: No bidderId → Auto-pick next highest bidder
        if (!selectedBid) {
            const bids = await BidModel.find({ auction: auctionId })
                .populate("bidder")
                .populate({
                    path: "auction",
                    populate: {
                        path: "machinery",
                        populate: { path: "seller" },
                    },
                })
                .sort({ amount: -1 })
                .lean();

            if (bids.length === 0) {
                throw new NotFoundError("No bids found for this auction")
            }

            // Exclude bidders who already received an invoice
            const usedBidderIds = existingInvoices.map(i => i.buyer.toString());
            selectedBid = bids.find(
                b => !usedBidderIds.includes(b.bidder.toString())
            );
            if (!selectedBid) {
                throw new BadRequestError("All bidders already received invoices")
            }
        }

        // -----------------------------------------
        // 📌 Create NEW invoice (even if previous canceled/failed)
        // -----------------------------------------

        const buyer = selectedBid.bidder;
        const machinery = selectedBid.auction.machinery;
        const seller = machinery.seller;

        const winningBidAmount = selectedBid.amount;

        // Buyer fee calculation
        const buyersFee = Math.max(225, Math.min(7500, winningBidAmount * 0.05));
        const totalAmount = winningBidAmount + buyersFee;

        // Invoice number based on attempts
        // const invoiceNumber = `INV-${auctionId}-${existingInvoices.length + 1}-${Date.now()}`;
        // MVP-friendly invoice number
        const lastInvoice = await InvoiceModel.findOne({})
            .sort({ createdAt: -1 })
            .select("invoiceNumber")
            .lean();

        let nextNumber = 1;

        if (lastInvoice?.invoiceNumber) {
            const lastSeq = Number(lastInvoice.invoiceNumber.split("-")[1]);
            nextNumber = lastSeq + 1;
        }

        const invoiceNumber = `INV-${String(nextNumber).padStart(3, "0")}`;

        const newInvoice = new InvoiceModel({
            invoiceNumber,
            buyer: buyer._id,
            seller: seller._id,
            machinery: machinery._id,
            winningBid: winningBidAmount,
            buyersFee,
            totalAmount,
            bid: selectedBid._id,
            auction: auctionId,
            paymentStatus: "pending",
            attempt: existingInvoices.length + 1,
        });

        await newInvoice.save();

        auction.highestBidder = buyer._id; // Set highest bidder to newly generated invoice buyer
        await auction.save();


        /* ----------------------------------------------------
        | 🔔 SEND EMAIL AND APP NOTIFICATION TO BIDDER
          ---------------------------------------------------- */

        notifyHubService.notify(["in-app", "email"], {
            inApp: {
                title: "Invoice Generated",
                message: `Your invoice (${newInvoice.invoiceNumber}) for ${machinery.title ?? "this auction item"
                    } is ready.`,
                recipientId: buyer._id,
                moduleType: "Invoice",
                moduleRefId: newInvoice._id,
                senderId: seller._id,
                click_link: `${ENV.CLIENT_URL}/invoice-details/${newInvoice._id}`,
            },
            email: {
                type: "AUCTION_INVOICE",
                destination: buyer.email,
                replacements: {
                    user_name: `${buyer.firstName} ${buyer.lastName}`,
                    view_invoice: `${ENV.CLIENT_URL}/invoice-details/${newInvoice._id}`,
                    invoice_number: newInvoice.invoiceNumber,
                    year: String(new Date().getFullYear()),
                }
            }
        })

        /* ---------------------------------------------------- */

        return {
            message: "Invoice generated successfully",
            invoice: newInvoice,
            bidderUsed: buyer._id,
            invoiceAttempt: existingInvoices.length + 1,
        }
        // res.status(201).json({
        //     message: "Invoice generated successfully",
        //     invoice: newInvoice,
        //     bidderUsed: buyer._id,
        //     invoiceAttempt: existingInvoices.length + 1,
        // });
        // return;

    }

    async getInvoicesList(options: { queryFilter: any, requestOrigin: any }) {
        const { queryFilter, requestOrigin } = options ?? {}

        const {
            paymentStatus,
            invoiceNumber,
            searchTerm,
            page = 1,
            limit = 10,
            sortKey = "createdAt", // Default to createdAt
            sortOrder = "desc", // Default to descending
        } = queryFilter ?? {}

        const pageNumber = parseInt(page as string, 10);
        const limitNumber = parseInt(limit as string, 10);
        const skip = (pageNumber - 1) * limitNumber;
        // Validate sortKey
        const validSortKeys = [
            "createdAt",
            "invoiceNumber",
            "paymentStatus",
            "buyerFullName",
            "sellerFullName",
        ];
        const sanitizedSortKey =
            typeof sortKey === "string" && validSortKeys.includes(sortKey)
                ? sortKey
                : "createdAt";

        // Validate sortOrder
        const sanitizedSortOrder =
            typeof sortOrder === "string" && sortOrder === "asc" ? 1 : -1;

        const matchStage: any = {};
        const validStatuses = ["pending", "paid", "failed", "under_verification"];

        if (paymentStatus && validStatuses.includes(paymentStatus as string)) {
            matchStage.paymentStatus = paymentStatus;
        }

        if (invoiceNumber && typeof invoiceNumber === "string") {
            matchStage.invoiceNumber = new RegExp(invoiceNumber.trim(), "i");
        }

        const pipeline: PipelineStage[] = [
            { $match: matchStage },
            {
                $lookup: {
                    from: "users",
                    localField: "buyer",
                    foreignField: "_id",
                    pipeline: [
                        {
                            $project: {
                                firstName: 1,
                                lastName: 1,
                                email: 1,
                                role: 1,
                                userType: 1,
                                phone: 1,
                                profile_img: 1,
                                address: 1,
                                status: 1
                            }
                        }
                    ],
                    as: "buyer",
                },
            },
            { $unwind: { path: "$buyer", preserveNullAndEmptyArrays: true } },
            {
                $lookup: {
                    from: "users",
                    localField: "seller",
                    foreignField: "_id",
                    pipeline: [
                        {
                            $project: {
                                firstName: 1,
                                lastName: 1,
                                email: 1,
                                role: 1,
                                userType: 1,
                                phone: 1,
                                profile_img: 1,
                                address: 1,
                                status: 1
                            }
                        }
                    ],
                    as: "seller",
                },
            },
            { $unwind: { path: "$seller", preserveNullAndEmptyArrays: true } },
            {
                $lookup: {
                    from: "machinery",
                    localField: "machinery",
                    foreignField: "_id",
                    as: "machinery",
                },
            },
            { $unwind: { path: "$machinery", preserveNullAndEmptyArrays: true } },
        ];

        if (searchTerm && typeof searchTerm === "string" && searchTerm.trim()) {
            const term = searchTerm.trim();
            // Escape special regex characters to prevent errors
            const escapedTerm = term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
            const regex = new RegExp(escapedTerm, "i");

            pipeline.push({
                $addFields: {
                    buyerFullName: {
                        $trim: {
                            input: {
                                $concat: [
                                    { $ifNull: ["$buyer.firstName", ""] },
                                    " ",
                                    { $ifNull: ["$buyer.lastName", ""] },
                                ],
                            },
                            chars: " ",
                        },
                    },
                },
            });

            const searchConditions: any[] = [
                { buyerFullName: { $regex: regex } },
                { "buyer.email": { $regex: regex } },
                { "machinery.title": { $regex: regex } },
            ];

            if (!invoiceNumber) {
                searchConditions.push({ invoiceNumber: { $regex: regex } });
            }

            pipeline.push({
                $match: {
                    $or: searchConditions,
                },
            });
        }
        if (requestOrigin === "admin") {

            const result = await InvoiceModel.paginate(pipeline, {
                page,
                perPage: limit,
                sort: { updatedAt: -1, [sanitizedSortKey]: sanitizedSortOrder, }
            })
            return result
        }

        // Add sorting
        pipeline.push({
            $sort: { [sanitizedSortKey]: sanitizedSortOrder },
        });

        // // Add pagination
        pipeline.push({ $skip: skip }, { $limit: limitNumber });

        // Count pipeline
        const countPipeline: PipelineStage[] = [...pipeline];

        // Remove $sort, $skip, $limit from count pipeline
        countPipeline.splice(
            countPipeline.findIndex(stage => "$sort" in stage),
            3
        );

        countPipeline.push({ $count: "count" });

        const [invoices, totalCountArr] = await Promise.all([
            InvoiceModel.aggregate(pipeline),
            InvoiceModel.aggregate(countPipeline),
        ]);

        const totalCount = totalCountArr[0]?.count || 0;

        return {
            data: invoices,
            page: pageNumber,
            totalPages: Math.ceil(totalCount / limitNumber),
            totalCount,
        }


    }
    async getInvoiceDetail(options: { invoiceId: MongoObjectId }) {

        const { invoiceId } = options ?? {}
        // const invoiceId = req.params.id;


        const invoice = await InvoiceModel.findById(invoiceId)
            .populate({
                path: "buyer",
                select: "firstName lastName email phone address userType isVerified",
            })
            .populate({
                path: "seller",
                select: "firstName lastName email phone address userType isVerified",
            })
            .populate({
                path: "payment_proof"
            })

            .populate({
                path: "machinery",
                select:
                    "title description modelNo modelYear condition hours price thumbnail location",
                populate: {
                    path: "thumbnail",
                    select: "path fileMeta"
                },
            })
            .populate({
                path: "auction",
                select: "startPrice currentBid status",
            })
            .lean()

        return invoice
        // res.json({ invoice });
    }

    async getInvoiceDetailByAuction(options: { auctionId: MongoObjectId }) {
        const { auctionId } = options ?? {}
        // const auctionId = req.params.auction;



        const invoice = await InvoiceModel.findOne({ auction: auctionId });
        // .populate({
        //   path: "buyer",
        //   select: "firstName lastName email phone address userType isVerified",
        // })
        // .populate({
        //   path: "seller",
        //   select: "firstName lastName email phone address userType isVerified",
        // })
        // .populate({
        //   path: "machinery",
        //   select:
        //     "title description modelNo modelYear condition hours price images thumbnail location",
        // })
        // .populate({
        //   path: "auction",
        //   select: "startPrice currentBid status",
        // });

        return {
            hasActiveInvoice: invoice?.status === "active",
            invoiceId: invoice?._id,
        }
        // res.json({
        //     hasActiveInvoice: invoice?.status === "active",
        //     invoiceId: invoice?._id,
        // });

    }

    async updateInvoiceByAdmin(options: { invoiceId: MongoObjectId, payload: any }) {
        const { invoiceId, payload } = options ?? {}
        // const invoiceId = req.params.id;
        // const { action, paymentFailureReason } = req.body;
        const { action, paymentFailureReason } = payload ?? {}



        const invoice = await InvoiceModel.findById(invoiceId)
            .populate("auction") // populate auction if available
            .populate("machinery"); // populate machinery for thumbnail

        if (!invoice) {
            throw new NotFoundError("Invoice not found")

        }

        // Determine status based on action
        if (action === "paid") {
            invoice.paymentStatus = "paid";
            invoice.payment_mode = "manual";
            invoice.reason = undefined;

            // ✅ Send notification to user

            notifyHubService.notify(["in-app"], {
                inApp: {
                    title: "Payment Approved",
                    message: `Your payment for invoice #${invoice.invoiceNumber} has been approved.`,
                    recipientId: invoice.buyer,
                    moduleType: "Invoice",
                    moduleRefId: invoice._id,
                    click_link: `${ENV.CLIENT_URL}/user-panel/invoices`,
                }
            })

        } else if (action === "failed") {
            if (!paymentFailureReason) {
                throw new BadRequestError("paymentFailureReason is required for failed status")
            }
            invoice.paymentStatus = "failed";
            invoice.payment_mode = "manual";
            invoice.reason = paymentFailureReason;
            // ✅ Send rejection notification
            notifyHubService.notify(["in-app"], {
                inApp: {
                    title: "Payment Rejected",
                    message: `Your payment for invoice #${invoice.invoiceNumber} has been rejected. Reason: ${paymentFailureReason}`,
                    recipientId: invoice.buyer,
                    moduleType: "Invoice",
                    moduleRefId: invoice._id,
                    click_link: `${ENV.CLIENT_URL}/user-panel/invoices`,
                }
            })

        } else {
            // Manual upload or user verification flow
            invoice.payment_mode = "manual";
            invoice.paymentStatus = "under_verification";
        }

        await invoice.save();

        return invoice
        // res.json({ message: "Invoice updated successfully", invoice });

    }

    async updateInvoiceByUser(options: { invoiceId: MongoObjectId, userId: MongoObjectId, payload: any }) {
        const { invoiceId, payload, userId } = options ?? {}
        // const { payment_proof } = req.body;
        const { payment_proof } = payload ?? {};

        // const invoiceId = validateObjectId(req.params.id, true, "Invalid Invoice ID");
        // const userId = req.user._id

        await withMongoTransaction(async (session) => {
            const invoice = await InvoiceModel
                .findById(invoiceId)
                .session(session)

            if (!invoice) {
                throw new NotFoundError("Invoice Not Found")
            }

            if (invoice?.status === "cancelled") {
                throw new ForbiddenError(
                    "This invoice has been cancelled and can no longer be processed."
                );
            }

            if (invoice.paymentStatus === "paid") {
                throw new ForbiddenError(
                    "This invoice has already been paid."
                );
            }

            if (invoice.paymentStatus === "under_verification") {
                throw new ForbiddenError(
                    "Payment for this invoice is currently under verification."
                );
            }

            await InvoiceModel.updateWithFileSync({
                id: invoice,
                updatePayload: {
                    $set: {
                        payment_proof,
                        paymentStatus: "under_verification",
                    }
                },
                session,
                uploadedBy: userId
            })
        })

        // return res.sendApiResponse({
        //     message: "Invoice payment proof submitted successfully."
        // })
    }

    async cancelInvoice(options: { invoiceId: MongoObjectId, adminUserId: MongoObjectId, payload: any }) {
        const { invoiceId, adminUserId, payload } = options ?? {}
        // const { invoiceId } = req.params;
        // const { cancelReason } = req.body;
        const { cancelReason } = payload ?? {};

        // 4️⃣ Require cancellation reason
        if (!cancelReason || cancelReason.trim().length === 0) {
            throw new BadRequestError("Cancellation reason is required")
        }

        // 1️⃣ Fetch invoice
        const invoice = await InvoiceModel.findById(invoiceId).populate({
            path: "machinery",
            select: "title",
        });

        if (!invoice) {
            throw new NotFoundError("Invoice not found")

        }

        // 2️⃣ Prevent cancellation if already paid
        if (invoice.paymentStatus === "paid") {
            throw new NotFoundError("Paid invoice cannot be cancelled")
        }

        // 3️⃣ Prevent duplicate cancellation
        if (invoice.status === "cancelled") {
            throw new NotFoundError("Invoice is already cancelled")
        }



        // 5️⃣ Update invoice
        invoice.status = "cancelled";
        invoice.cancelReason = cancelReason;
        invoice.paymentStatus = "failed"; // mark payment failed
        invoice.reason = cancelReason; // <--- needed for schema validation
        await invoice.save();

        /* ----------------------------------------------------
          | 🔔 SEND NOTIFICATION TO BIDDER (Buyer)
          ---------------------------------------------------- */

        const buyer = invoice.buyer;
        const machinery = invoice.machinery;

        notifyHubService.notify(["in-app"], {
            inApp: {
                title: "Invoice Cancelled",
                message: `Your invoice (${invoice.invoiceNumber}) for ${machinery?.title ?? "the machinery"
                    } has been cancelled. Reason: ${invoice.cancelReason}.`,
                recipientId: buyer?._id,
                moduleType: "Invoice",
                moduleRefId: invoice._id,
                senderId: adminUserId,
                click_link: `${ENV.CLIENT_URL}/invoice-details/${invoice._id}`,
            }
        })
        /* ---------------------------------------------------- */

        return invoice
        // 6️⃣ Return updated invoice
        // res.status(200).json({
        //     message: "Invoice cancelled successfully",
        //     invoice,
        // });


    }

    async downloadInvoice(options: { invoiceId: MongoObjectId }) {
        const { invoiceId } = options ?? {}
        const invoice = await InvoiceModel.findById(invoiceId)
            .populate("buyer seller machinery")
            .lean();

        if (!invoice) {
            throw new NotFoundError("Invoice not found")

        }

        /* 2️⃣ Ensure temp directory exists */
        const tempDir = path.resolve(process.cwd(), "temp");
        fs.mkdirSync(tempDir, { recursive: true });

        const pdfPath = path.join(
            tempDir,
            `Invoice_${invoice.invoiceNumber}.pdf`
        );
        const pdfInvoice = mapInvoiceToPdfDto(invoice);
        await generateInvoicePdfWithUi(pdfInvoice, pdfPath);

        return { pdfPath, invoice }

    };
}

export const invoiceService = new InvoiceService();
