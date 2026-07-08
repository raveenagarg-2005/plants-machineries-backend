import PDFDocument from "pdfkit";
import fs from "fs";
import { ENV } from "../config/env.config";
// TypeScript interfaces
interface IAddress {
    street?: string;
    city?: string;
    state?: string;
    zipCode?: string;
    country?: string;
}

interface IPerson {
    firstName?: string;
    lastName?: string;
    email?: string;
    phone?: string;
    address?: IAddress;
}

interface IMachinery {
    title?: string;
    modelNo?: string;
    modelYear?: number;
    condition?: string;
    hours?: number;
    location?: string;
    serialNumber?: string;
    description?: string;
}

interface IDeliveryDetails {
    status?: string;
    estimatedDate?: string;
    instructions?: string;
}

export interface IInvoiceDetails {
    invoiceNumber: string;
    date: string | Date;
    due_date: string | Date;
    buyer: IPerson;
    seller: IPerson;
    machinery: IMachinery;
    winningBid: number;
    buyersFee: number;
    totalAmount: number;
    paymentStatus: string;
    deliveryDetails?: IDeliveryDetails;
    auctionDate?: string;
    lotNumber?: string;
    notes?: string;
}

// Company configuration
const COMPANY_CONFIG = {
    name: "SPM Auctions",
    address: "53, Shrinathji Industrial Estate",
    cityStateZip: "Indore Road, 382430, Ahmedabad, Gujarat, India",
    phone: "+91 6369 365 1154",
    email: "support@mexxiss.com",
    website: ENV.CLIENT_URL,
    colors: {
        primary: "#D3952D",
        secondary: "#BB7806",
        accent: "#BFA64A",
        dark: "#212121",
        gray: "#424242",
        lightGray: "#757575",
        white: "#FFFFFF",
        background: "#FAFAFA",
        tableHeader: "#F0E6CC",
        tableBody: "#FFF9E6",
        tableBorder: "#E0D5B7",
        success: "#22C55E",
        warning: "#EAB308",
        danger: "#EF4444",
    },
};

// Utility: Format address
function formatAddress(address?: IAddress): string {
    if (!address) return "N/A";

    const parts = [
        address.street,
        address.city,
        address.state,
        address.zipCode,
        address.country
    ].filter(Boolean);

    return parts.length > 0 ? parts.join(", ") : "N/A";
}

// Utility: Format party information
function formatPartyInfo(party?: IPerson): string[] {
    if (!party) return ["No information available"];

    const lines: string[] = [];

    const fullName = [party.firstName, party.lastName]
        .filter(Boolean)
        .join(" ")
        .trim();

    if (fullName) lines.push(fullName);

    const address = formatAddress(party.address);
    if (address !== "N/A") lines.push(address);

    if (party.email) lines.push(party.email);
    if (party.phone) lines.push(party.phone);

    return lines.length > 0 ? lines : ["No information available"];
}

// Utility: Smart text wrapper
function wrapText(
    doc: PDFKit.PDFDocument,
    text: string,
    maxWidth: number
): string[] {
    if (!text || text === "N/A") return ["N/A"];

    const lines: string[] = [];
    let currentLine = "";

    for (const char of text) {
        const testLine = currentLine + char;
        if (doc.widthOfString(testLine) > maxWidth) {
            lines.push(currentLine);
            currentLine = char;
        } else {
            currentLine = testLine;
        }
    }

    if (currentLine) lines.push(currentLine);
    return lines;
}


// Main PDF generation function
export const generateInvoicePdfWithUi = (
    invoice: IInvoiceDetails,
    outputPath: string
): Promise<void> => {
    return new Promise((resolve, reject) => {
        try {
            // Create PDF document
            const doc = new PDFDocument({
                size: "A4",
                margins: { top: 50, bottom: 50, left: 50, right: 50 },
                bufferPages: true,
            });

            const stream = fs.createWriteStream(outputPath);
            doc.pipe(stream);

            // Page dimensions
            const pageWidth = doc.page.width;
            const pageHeight = doc.page.height;
            const margin = 50;
            const contentWidth = pageWidth - margin * 2;

            // Utility functions
            const formatDate = (value: string | Date): string => {
                if (!value) return "N/A";
                const d = value instanceof Date ? value : new Date(value);
                return d.toLocaleDateString("en-US", {
                    year: "numeric",
                    month: "long",
                    day: "numeric",
                });
            };
            const formatCurrency = (amount: number): string => {
                return new Intl.NumberFormat("en-US", {
                    style: "currency",
                    currency: "USD",
                }).format(amount);
            };

            const addNewPageIfNeeded = (requiredHeight: number) => {
                if (currentY + requiredHeight > pageHeight - margin - 50) {
                    doc.addPage();
                    currentY = margin;
                }
            };

            let currentY = 0;

            // ====================================
            // HEADER SECTION
            // ====================================
            const headerHeight = 110;
            doc.rect(0, 0, pageWidth, headerHeight).fill(COMPANY_CONFIG.colors.primary);

            // Company name
            doc.fontSize(32)
                .font("Helvetica-Bold")
                .fillColor(COMPANY_CONFIG.colors.white)
                .text(COMPANY_CONFIG.name, margin, 30, {
                    width: contentWidth,
                    align: "center",
                });

            // Company address
            doc.fontSize(10)
                .font("Helvetica")
                .text(COMPANY_CONFIG.address, margin, 68, {
                    width: contentWidth,
                    align: "center",
                });

            doc.text(COMPANY_CONFIG.cityStateZip, margin, 82, {
                width: contentWidth,
                align: "center",
            });

            // Contact info
            doc.fontSize(9)
                .text(
                    `${COMPANY_CONFIG.email} | ${COMPANY_CONFIG.phone}`,
                    margin,
                    96,
                    {
                        width: contentWidth,
                        align: "center",
                    }
                );

            currentY = headerHeight + 20;

            // ====================================
            // INVOICE TITLE & INFO BOX
            // ====================================
            doc.fontSize(24)
                .font("Helvetica-Bold")
                .fillColor(COMPANY_CONFIG.colors.secondary)
                .text("INVOICE", margin, currentY);

            currentY += 35;

            // Invoice info box
            const infoBoxWidth = 220;
            const infoBoxX = margin;
            const infoBoxY = currentY;

            doc.fontSize(10).font("Helvetica");
            const invoiceNumLines = wrapText(doc, invoice.invoiceNumber, infoBoxWidth - 90);
            const infoBoxHeight = 70 + Math.max(0, (invoiceNumLines.length - 1) * 14);

            // Draw info box
            doc.roundedRect(infoBoxX, infoBoxY, infoBoxWidth, infoBoxHeight, 5)
                .strokeColor(COMPANY_CONFIG.colors.secondary)
                .lineWidth(1.5)
                .stroke();

            let infoY = infoBoxY + 15;

            // Invoice number
            doc.font("Helvetica-Bold")
                .fillColor(COMPANY_CONFIG.colors.dark)
                .text("Invoice #:", infoBoxX + 15, infoY, { continued: false });

            doc.font("Helvetica")
                .text(invoiceNumLines.join("\n"), infoBoxX + 85, infoY, {
                    width: infoBoxWidth - 100,
                });

            infoY += invoiceNumLines.length * 14 + 8;

            // Date
            doc.font("Helvetica-Bold")
                .text("Date:", infoBoxX + 15, infoY);
            doc.font("Helvetica")
                .text(formatDate(invoice.date), infoBoxX + 85, infoY);

            infoY += 16;

            // Due date
            doc.font("Helvetica-Bold")
                .text("Due Date:", infoBoxX + 15, infoY);
            doc.font("Helvetica")
                .text(formatDate(invoice.due_date), infoBoxX + 85, infoY);

            // Status badge
            const statusText = invoice.paymentStatus.toUpperCase();
            const statusLabel = `Status: ${statusText}`;
            doc.fontSize(10).font("Helvetica-Bold");

            let statusColor = COMPANY_CONFIG.colors.danger;
            if (statusText === "PAID") statusColor = COMPANY_CONFIG.colors.success;
            else if (statusText === "PENDING") statusColor = COMPANY_CONFIG.colors.warning;

            const statusWidth = doc.widthOfString(statusLabel) + 24;
            const statusX = pageWidth - statusWidth - margin;

            doc.roundedRect(statusX, infoBoxY, statusWidth, 28, 5)
                .strokeColor(statusColor)
                .lineWidth(2)
                .fillAndStroke(COMPANY_CONFIG.colors.white, statusColor);

            doc.fillColor(statusColor)
                .text(statusLabel, statusX, infoBoxY + 8, {
                    width: statusWidth,
                    align: "center",
                });

            currentY = infoBoxY + infoBoxHeight + 35;

            // ====================================
            // BILLING INFORMATION
            // ====================================
            addNewPageIfNeeded(150);

            doc.fontSize(16)
                .font("Helvetica-Bold")
                .fillColor(COMPANY_CONFIG.colors.secondary)
                .text("Billing Information", margin, currentY);

            doc.moveTo(margin, currentY + 18)
                .lineTo(margin + 160, currentY + 18)
                .strokeColor(COMPANY_CONFIG.colors.secondary)
                .lineWidth(2)
                .stroke();

            currentY += 30;

            // Prepare party information
            const buyerInfo = formatPartyInfo(invoice.buyer);
            const sellerInfo = formatPartyInfo(invoice.seller);

            const boxWidth = 245;
            const boxGap = 15;
            const boxPadding = 15;
            const textWidth = boxWidth - boxPadding * 2;

            doc.fontSize(9).font("Helvetica");

            // Wrap buyer info
            const wrappedBuyerInfo: string[] = [];
            buyerInfo.forEach((line) => {
                wrappedBuyerInfo.push(...wrapText(doc, line, textWidth));
            });

            // Wrap seller info
            const wrappedSellerInfo: string[] = [];
            sellerInfo.forEach((line) => {
                wrappedSellerInfo.push(...wrapText(doc, line, textWidth));
            });

            const billingLineHeight = 14;
            const minBoxHeight = 110;

            const buyerBoxHeight =
                Math.max(wrappedBuyerInfo.length * billingLineHeight + 45, minBoxHeight);

            const sellerBoxHeight =
                Math.max(wrappedSellerInfo.length * billingLineHeight + 45, minBoxHeight);

            const billingBoxHeight = Math.max(buyerBoxHeight, sellerBoxHeight);

            // Buyer box
            doc.roundedRect(margin, currentY, boxWidth, billingBoxHeight, 5)
                .fillAndStroke(COMPANY_CONFIG.colors.background, COMPANY_CONFIG.colors.tableBorder);

            doc.fontSize(12)
                .font("Helvetica-Bold")
                .fillColor(COMPANY_CONFIG.colors.secondary)
                .text("BILL TO", margin + boxPadding, currentY + boxPadding);

            doc.fontSize(9)
                .font("Helvetica")
                .fillColor(COMPANY_CONFIG.colors.dark)
                .text(
                    wrappedBuyerInfo.join("\n"),
                    margin + boxPadding,
                    currentY + boxPadding + 22,
                    { width: textWidth, lineGap: 3 }
                );

            // Seller box
            const sellerBoxX = margin + boxWidth + boxGap;

            doc.roundedRect(sellerBoxX, currentY, boxWidth, billingBoxHeight, 5)
                .fillAndStroke(COMPANY_CONFIG.colors.background, COMPANY_CONFIG.colors.tableBorder);

            doc.fontSize(12)
                .font("Helvetica-Bold")
                .fillColor(COMPANY_CONFIG.colors.secondary)
                .text("SELLER", sellerBoxX + boxPadding, currentY + boxPadding);

            doc.fontSize(9)
                .font("Helvetica")
                .fillColor(COMPANY_CONFIG.colors.dark)
                .text(
                    wrappedSellerInfo.join("\n"),
                    sellerBoxX + boxPadding,
                    currentY + boxPadding + 22,
                    { width: textWidth, lineGap: 3 }
                );

            currentY += billingBoxHeight + 35;

            // ====================================
            // INVOICE SUMMARY TABLE
            // ====================================
            addNewPageIfNeeded(150);

            doc.fontSize(16)
                .font("Helvetica-Bold")
                .fillColor(COMPANY_CONFIG.colors.secondary)
                .text("Invoice Summary", margin, currentY);

            doc.moveTo(margin, currentY + 18)
                .lineTo(margin + 145, currentY + 18)
                .strokeColor(COMPANY_CONFIG.colors.secondary)
                .lineWidth(2)
                .stroke();

            currentY += 30;

            // Table structure
            const tableData = [
                ["Winning Bid Amount", "1", formatCurrency(invoice.winningBid), formatCurrency(invoice.winningBid)],
                ["Buyer's Premium Fee", "1", formatCurrency(invoice.buyersFee), formatCurrency(invoice.buyersFee)],
            ];

            // const colWidths = [270, 60, 105, 105];
            const colWidths = [
                contentWidth * 0.45, // Description
                contentWidth * 0.10, // Qty
                contentWidth * 0.225, // Unit Price
                contentWidth * 0.225, // Amount
            ];
            const rowHeight = 30;

            // Table header
            doc.fillColor(COMPANY_CONFIG.colors.tableHeader)
                .rect(margin, currentY, contentWidth, rowHeight)
                .fill();

            doc.fontSize(11)
                .font("Helvetica-Bold")
                .fillColor(COMPANY_CONFIG.colors.secondary);

            const headers = ["Description", "Qty", "Unit Price", "Amount"];
            let colX = margin;

            headers.forEach((header, i) => {
                doc.text(header, colX + 10, currentY + 10, {
                    width: colWidths[i] - 20,
                    align: i === 0 ? "left" : i === 3 ? "right" : "center",
                });
                colX += colWidths[i];
            });

            currentY += rowHeight;

            // Table rows
            doc.fontSize(10).font("Helvetica");

            tableData.forEach((row, index) => {
                const bgColor = index % 2 === 0
                    ? COMPANY_CONFIG.colors.tableBody
                    : COMPANY_CONFIG.colors.white;

                doc.fillColor(bgColor)
                    .rect(margin, currentY, contentWidth, rowHeight)
                    .fill();

                colX = margin;
                doc.fillColor(COMPANY_CONFIG.colors.gray);

                row.forEach((cell, i) => {
                    doc.text(cell, colX + 10, currentY + 10, {
                        width: colWidths[i] - 20,
                        align: i === 0 ? "left" : i === 3 ? "right" : "center"
                    });
                    colX += colWidths[i];
                });

                currentY += rowHeight;
            });

            // ================= TABLE FOOTER (TOTAL) =================
            doc
                .fillColor(COMPANY_CONFIG.colors.secondary)
                .rect(margin, currentY, contentWidth, rowHeight)
                .fill();

            doc.fontSize(13)
                .font("Helvetica-Bold")
                .fillColor(COMPANY_CONFIG.colors.white);

            // TOTAL label (right-aligned, spans first 3 columns)
            doc.text(
                "TOTAL AMOUNT",
                margin,
                currentY + 9,
                {
                    width: colWidths[0] + colWidths[1] + colWidths[2] - 15,
                    align: "right",
                }
            );

            // TOTAL amount (right-aligned inside last column)
            doc.text(
                formatCurrency(invoice.totalAmount),
                margin + colWidths[0] + colWidths[1] + colWidths[2] + 5,
                currentY + 9,
                {
                    width: colWidths[3] - 10,
                    align: "right",
                }
            );

            currentY += rowHeight + 35;

            // ====================================
            // EQUIPMENT DETAILS (FIXED UI)
            // ====================================
            addNewPageIfNeeded(160);

            doc.fontSize(16)
                .font("Helvetica-Bold")
                .fillColor(COMPANY_CONFIG.colors.secondary)
                .text("Equipment Details", margin, currentY);

            doc.moveTo(margin, currentY + 18)
                .lineTo(margin + 150, currentY + 18)
                .strokeColor(COMPANY_CONFIG.colors.secondary)
                .lineWidth(2)
                .stroke();

            currentY += 30;

            const machinery = invoice.machinery || {};


            const equipmentData = [
                ["Equipment:", machinery.title || "N/A", "Condition:", machinery.condition?.toUpperCase() || "N/A"],
                ["Model:", machinery.modelNo || "N/A", "Hours:", machinery.hours?.toLocaleString() || "N/A"],
                ["Year:", machinery.modelYear?.toString() || "N/A", "Location:", machinery.location || "N/A"],
            ];

            // const labelWidth = 80;
            // const valueWidth = 180;
            // const colGap = 25;
            // const col2X = margin + labelWidth + valueWidth + colGap;
            const innerPadding = 15;
            const labelWidth = 80;
            const colGap = 25;

            // Calculate width inside rounded box
            const usableWidth = contentWidth - innerPadding * 2;

            const valueWidth =
                (usableWidth - (labelWidth * 2) - colGap) / 2;

            const col1X = margin + innerPadding;
            const col2X = col1X + labelWidth + valueWidth + colGap;

            const rowPadding = 8;
            const equipmentLineHeight = 13;

            // 🔹 Measure dynamic heights
            let totalBoxHeight = 20;
            const measuredRows: any[] = [];

            doc.fontSize(9).font("Helvetica");

            equipmentData.forEach(row => {
                const l1 = wrapText(doc, row[0], labelWidth);
                const v1 = wrapText(doc, row[1], valueWidth);
                const l2 = wrapText(doc, row[2], labelWidth);
                const v2 = wrapText(doc, row[3], valueWidth);

                const rowHeight =
                    Math.max(l1.length, v1.length, l2.length, v2.length) * equipmentLineHeight + rowPadding;

                measuredRows.push({ l1, v1, l2, v2, rowHeight });
                totalBoxHeight += rowHeight;
            });

            // 🔹 Draw container
            doc.roundedRect(margin, currentY, contentWidth, totalBoxHeight, 6)
                .fillAndStroke(COMPANY_CONFIG.colors.background, COMPANY_CONFIG.colors.tableBorder);

            // 🔹 Render content
            let y = currentY + 12;

            measuredRows.forEach(r => {
                doc.font("Helvetica-Bold")
                    .fillColor(COMPANY_CONFIG.colors.dark)
                    .text(r.l1.join("\n"), col1X, y, { width: labelWidth });

                doc.font("Helvetica")
                    .text(r.v1.join("\n"), col1X + labelWidth, y, { width: valueWidth });

                doc.font("Helvetica-Bold")
                    .text(r.l2.join("\n"), col2X, y, { width: labelWidth });

                doc.font("Helvetica")
                    .text(r.v2.join("\n"), col2X + labelWidth, y, { width: valueWidth });

                y += r.rowHeight;
            });

            currentY += totalBoxHeight + 35;


            // ====================================
            // PAYMENT INSTRUCTIONS (for >= $30k)
            // ====================================
            if (invoice.totalAmount >= 30000) {
                addNewPageIfNeeded(160);

                doc.fontSize(16)
                    .font("Helvetica-Bold")
                    .fillColor(COMPANY_CONFIG.colors.secondary)
                    .text("Payment Instructions", margin, currentY);

                doc.moveTo(margin, currentY + 18)
                    .lineTo(margin + 180, currentY + 18)
                    .strokeColor(COMPANY_CONFIG.colors.secondary)
                    .lineWidth(2)
                    .stroke();

                currentY += 30;

                const paymentBoxHeight = 125;

                doc.roundedRect(margin, currentY, contentWidth, paymentBoxHeight, 5)
                    .fillAndStroke("#FEF8E8", COMPANY_CONFIG.colors.accent);

                doc.fontSize(10)
                    .font("Helvetica")
                    .fillColor(COMPANY_CONFIG.colors.dark)
                    .text(
                        "Please remit payment via bank transfer to:",
                        margin + 15,
                        currentY + 15
                    );

                let payY = currentY + 35;

                const bankDetails = [
                    ["Bank Name:", "AuctionBank International"],
                    ["Account Name:", "SPM Auctions Ltd."],
                    ["Account Number:", "1234567890"],
                    ["SWIFT Code:", "ABCDUS33XXX"],
                    ["Reference:", `Invoice ${invoice.invoiceNumber}`],
                ];

                bankDetails.forEach(([label, value]) => {
                    doc.font("Helvetica-Bold")
                        .fillColor(COMPANY_CONFIG.colors.secondary)
                        .text(label, margin + 15, payY, { width: 110 });

                    doc.font("Helvetica")
                        .fillColor(COMPANY_CONFIG.colors.dark)
                        .text(value, margin + 130, payY);

                    payY += 13;
                });

                payY += 8;

                doc.font("Helvetica-Bold")
                    .fillColor(COMPANY_CONFIG.colors.secondary)
                    .text("Important: ", margin + 15, payY, { continued: true });

                doc.font("Helvetica")
                    .fillColor(COMPANY_CONFIG.colors.dark)
                    .text("Include invoice number in payment reference.");

                currentY += paymentBoxHeight + 35;
            }

            // ====================================
            // TERMS & CONDITIONS
            // ====================================
            addNewPageIfNeeded(130);

            doc.fontSize(16)
                .font("Helvetica-Bold")
                .fillColor(COMPANY_CONFIG.colors.secondary)
                .text("Terms & Conditions", margin, currentY);

            doc.moveTo(margin, currentY + 18)
                .lineTo(margin + 165, currentY + 18)
                .strokeColor(COMPANY_CONFIG.colors.secondary)
                .lineWidth(2)
                .stroke();

            currentY += 30;

            const terms = [
                "Payment must be completed within 7 days from the invoice date.",
                "Late payments may result in penalties or loss of the winning bid.",
                "All sales are final. Equipment sold 'as-is' without warranty.",
                "Buyer is responsible for pickup/delivery arrangements within 30 days.",
                `For questions, contact us at ${COMPANY_CONFIG.email} or ${COMPANY_CONFIG.phone}.`,
            ];

            doc.fontSize(9)
                .font("Helvetica")
                .fillColor(COMPANY_CONFIG.colors.lightGray);

            terms.forEach((term, index) => {
                doc.text(`${index + 1}. ${term}`, margin + 15, currentY, {
                    width: contentWidth - 30,
                });
                currentY += 14;
            });

            currentY += 25;

            // ====================================
            // FOOTER
            // ====================================
            doc.fontSize(14)
                .font("Helvetica-Bold")
                .fillColor(COMPANY_CONFIG.colors.secondary)
                .text(
                    "Thank you for choosing SPM Auctions!",
                    margin,
                    currentY,
                    { width: contentWidth, align: "center" }
                );

            currentY += 20;

            doc.moveTo(margin, currentY)
                .lineTo(pageWidth - margin, currentY)
                .strokeColor(COMPANY_CONFIG.colors.accent)
                .lineWidth(1)
                .stroke();

            currentY += 15;

            doc.fontSize(8)
                .font("Helvetica")
                .fillColor(COMPANY_CONFIG.colors.lightGray)
                .text(
                    `Generated on ${formatDate(new Date().toISOString())} | ${COMPANY_CONFIG.website}`,
                    margin,
                    currentY,
                    { width: contentWidth, align: "center" }
                );

            // Finalize PDF
            doc.end();

            stream.on("finish", () => {
                console.log(`✓ Invoice PDF generated: ${outputPath}`);
                resolve();
            });

            stream.on("error", (error) => {
                console.error("✗ Error writing PDF:", error);
                reject(error);
            });
        } catch (error) {
            console.error("✗ Error generating PDF:", error);
            reject(error);
        }
    });
};

// Example usage with complete data
// const sampleInvoice: IInvoiceDetails = {
//     invoiceNumber: "INV-2025-001234",
//     date: "2025-12-24",
//     due_date: "2025-12-31",
//     paymentStatus: "pending",
//     buyer: {
//         firstName: "John",
//         lastName: "Doe",
//         email: "john.doe@example.com",
//         phone: "+1 555-0123",
//         address: {
//             street: "123 Main Street",
//             city: "New York",
//             state: "NY",
//             zipCode: "10001",
//             country: "USA",
//         },
//     },
//     seller: {
//         firstName: "Jane",
//         lastName: "Smith",
//         email: "jane.smith@example.com",
//         phone: "+1 555-0456",
//         address: {
//             street: "456 Oak Avenue",
//             city: "Los Angeles",
//             state: "CA",
//             zipCode: "90001",
//             country: "USA",
//         },
//     },
//     machinery: {
//         title: "Heavy Duty Excavator CAT 320D",
//         modelNo: "CAT320D-2024",
//         modelYear: 2024,
//         condition: "excellent",
//         hours: 1250,
//         location: "Los Angeles, CA",
//         serialNumber: "CAT320D12345",
//     },
//     winningBid: 45000,
//     buyersFee: 2250,
//     totalAmount: 47250,
// };

// Generate PDF
// generateInvoicePdfWithUi(sampleInvoice, './invoice.pdf').then(() => {
//     console.log('Invoice generated successfully!');
// }).catch(console.error);