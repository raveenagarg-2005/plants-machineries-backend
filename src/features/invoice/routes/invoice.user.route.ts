import { Router } from "express";
import { invoiceController } from "../controllers/invoice.controller";


const router = Router();

router.get(
    "/get-invoice/:id",
    invoiceController.getInvoiceDetail
);
router.put(
    "/update-invoice/:id",
    invoiceController.updateInvoiceByUser
);
router.get(
    "/download/:id",
    invoiceController.downloadInvoice
)

export default router;
