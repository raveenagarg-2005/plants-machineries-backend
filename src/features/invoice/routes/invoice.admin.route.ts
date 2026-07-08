import { Router } from "express";
import { invoiceController } from "../controllers/invoice.controller";

const router = Router();

router.post(
    "/create/:auctionId",
    invoiceController.createInvoiceForAuction
);

router.get(
    "/list",
    invoiceController.getInvoicesList
);

router.get(
    "/get-invoice/:id",
    invoiceController.getInvoiceDetail
);

router.get(
    "/get-invoice-by-auction/:auction",

    invoiceController.getInvoiceDetailByAuction
);
router.put(
    "/update/:id",
    invoiceController.updateInvoiceByAdmin
);
router.patch(
    "/cancel/:invoiceId",
    invoiceController.cancelInvoice
);

router.get(
    "/download/:id",
    invoiceController.downloadInvoice
)

export default router;
