import fs from "fs";
import { BadRequestError } from "@/helper/error-handler/ApiError";
import { NextFunction, Request, Response } from "express";
import { invoiceService } from "../services/invoice.service";
import { validateObjectId } from "@/utils/mongo.helper";

class InvoiceController {
    async createInvoiceForAuction(req: Request, res: Response) {
        const auctionId = validateObjectId(req.params.auctionId);
        const { bidderId } = req.body; // Optional
        const result = await invoiceService.createInvoiceForAuction({
            auctionId,
            bidderId

        })
        res.status(201).json(result);

    }

    async getInvoicesList(req: Request, res: Response) {
        const {
            paymentStatus,
            invoiceNumber,
            searchTerm,
            page = 1,
            limit = 10,
            sortKey = "createdAt", // Default to createdAt
            sortOrder = "desc", // Default to descending
        } = req.query;

        const result = await invoiceService.getInvoicesList({
            requestOrigin: req.sessionOptions.requestOrigin,
            queryFilter: {
                paymentStatus,
                invoiceNumber,
                searchTerm,
                page,
                limit,
                sortKey,
                sortOrder
            }

        })
        return res.sendApiResponse({
            raw: true,
            data: result
        })


    }
    async getInvoiceDetail(req: Request, res: Response) {
        const invoiceId = validateObjectId(req.params.id);

        const invoice = await invoiceService.getInvoiceDetail({
            invoiceId
        })

        res.json({ invoice });
    }

    async getInvoiceDetailByAuction(req: Request, res: Response) {
        const auctionId = validateObjectId(req.params.auction);
        const result = await invoiceService.getInvoiceDetailByAuction({
            auctionId
        })

        res.json(result);

    }


    async updateInvoiceByAdmin(req: Request, res: Response) {
        const invoiceId = validateObjectId(req.params.id);

        const { action, paymentFailureReason } = req.body;



        const result = await invoiceService.updateInvoiceByAdmin({
            invoiceId,
            payload: {
                action,
                paymentFailureReason
            }
        })

        res.json({ message: "Invoice updated successfully", invoice: result });

    }


    async updateInvoiceByUser(req: Request, res: Response) {
        const invoiceId = validateObjectId(req.params.id);
        const userId = req.user._id
        const { payment_proof } = req.body;
        await invoiceService.updateInvoiceByUser({
            userId,
            invoiceId,
            payload: {
                payment_proof
            }
        })

        return res.sendApiResponse({
            message: "Invoice payment proof submitted successfully."
        })
    }


    async cancelInvoice(req: Request, res: Response) {
        const userId = req.user._id
        const invoiceId = validateObjectId(req.params.invoiceId);

        const { cancelReason } = req.body;


        const invoice = await invoiceService.cancelInvoice({
            adminUserId: userId,
            invoiceId,
            payload: {
                cancelReason
            }
        })


        res.status(200).json({
            message: "Invoice cancelled successfully",
            invoice,
        });


    }

    async downloadInvoice(req: Request, res: Response, next: NextFunction) {

        const invoiceId = validateObjectId(req.params.id);

        const result = await invoiceService.downloadInvoice({
            invoiceId
        })
        if (!result) {
            throw new BadRequestError()
        }
        const { invoice, pdfPath } = result

        try {
            /* 4️⃣ Download PDF */
            res.setHeader("Content-Type", "application/pdf");
            res.setHeader(
                "Content-Disposition",
                `attachment; filename="Invoice_${invoice.invoiceNumber}.pdf"`
            );

            return res.download(pdfPath, (err) => {
                /* 5️⃣ Cleanup temp file */
                if (pdfPath && fs.existsSync(pdfPath)) {
                    fs.unlinkSync(pdfPath);
                }

                if (err && !res.headersSent) {
                    console.error("Invoice PDF download error:", err);
                    next(err);
                    return
                }
            });
        } catch (error) {
            /* 🔥 Cleanup on crash */
            if (pdfPath && fs.existsSync(pdfPath)) {
                fs.unlinkSync(pdfPath);
            }
            console.error("Download invoice failed:", error);
            next(error);
            return
        }
    };
}

export const invoiceController = new InvoiceController();
