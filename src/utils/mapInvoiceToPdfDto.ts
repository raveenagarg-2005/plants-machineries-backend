import { IInvoiceDetails } from "./invoicePdf";

export const mapInvoiceToPdfDto = (invoice: any): IInvoiceDetails => ({
    invoiceNumber: invoice.invoiceNumber,
    date: invoice.date,
    due_date: invoice.due_date,
    paymentStatus: invoice.paymentStatus,
    winningBid: invoice.winningBid,
    buyersFee: invoice.buyersFee,
    totalAmount: invoice.totalAmount,

    buyer: {
        firstName: invoice.buyer?.firstName,
        lastName: invoice.buyer?.lastName,
        email: invoice.buyer?.email,
        phone: invoice.buyer?.phone,
        address: invoice.buyer?.address,
    },

    seller: {
        firstName: invoice.seller?.firstName,
        lastName: invoice.seller?.lastName,
        email: invoice.seller?.email,
        phone: invoice.seller?.phone,
        address: invoice.seller?.address,
    },

    machinery: {
        title: invoice.machinery?.title,
        modelNo: invoice.machinery?.modelNo,
        modelYear: invoice.machinery?.modelYear,
        condition: invoice.machinery?.condition,
        hours: invoice.machinery?.hours,
        location: invoice.machinery?.location,
    },
});
