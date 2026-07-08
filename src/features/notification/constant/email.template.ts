import { ENV } from "../../../config/env.config";
import path from "path"

type TemplateOptions<T extends Record<string, string>> = {
    fileName: string;
    subject: string;
    replacement: T;
};


export const emailTemplateBasePath = ENV.IS_PROD
    ? path.join(process.cwd(), "dist/public/email_templates")
    : path.join(process.cwd(), "src/public/email_templates");

function templateOptionsGenerator<T extends Record<string, string>>(
    options: TemplateOptions<T>
) {
    const { fileName, subject, replacement } = options;

    return {
        path: path.join(emailTemplateBasePath, `${fileName}.html`),
        subject,
        replacement,
    };
}
export const templates = {
    ADMIN_ACKNOWLEDGEMENT: templateOptionsGenerator({
        fileName: "adminAcknowledgment",
        subject: "New Contact Inquiry Received",
        replacement: {
            user_name: "",
            user_email: "",
            user_message: "",
            project_name: "Plants & Machinery",
            current_year: new Date().getFullYear().toString(),
            company_name: "Plants & Machinery Pvt. Ltd.",
        },

    }),

    AUCTION_INVOICE: templateOptionsGenerator({
        fileName: "auctionInvoiceEmail",
        subject: "Your Auction Invoice",
        replacement: {
            user_name: "",
            view_invoice: "",
            invoice_number: "",
            year: String(new Date().getFullYear()),
        },
    }),

    CONFIRMATION_EMAIL: templateOptionsGenerator({
        fileName: "confirmationEmail",
        subject: "Email Confirmation",
        replacement: {
            user_name: "",
            user_email: "",
            login_link: "",
            support_link: "",
        },
    }),

    CONTACT_ACKNOWLEDGEMENT: templateOptionsGenerator({
        fileName: "contactAcknowledgment",
        subject: "We Received Your Inquiry",
        replacement: {
            user_name: "",
            project_name: "Plants & Machinery",
            website_link: ENV.CLIENT_URL || "",
            support_link: `${ENV.CLIENT_URL}/contact-us`,
            faq_link: `${ENV.CLIENT_URL}/faq`,
            products_link: `${ENV.CLIENT_URL}/products`,
            blog_link: `${ENV.CLIENT_URL}/blog`,
            privacy_policy_link: `${ENV.CLIENT_URL}/policies?type=privacyPolicy`,
            company_name: "Plants & Machinery Pvt. Ltd.",
            company_address:
                "Plot 42, Industrial Area, Sector 58, Gurugram, Haryana - 122001",
            response_timeframe: "1–2 business days",
            current_year: new Date().getFullYear().toString(),
        }
    }),

    // INQUIRY_ASK_CREATE_ACCOUNT: templateOptionsGenerator({
    //     fileName: "inquiryAskCreateAccountTemplate",
    //     subject: "Create Your Account",
    //     replacement: {
    //         user_name: "",
    //         signup_link: "",
    //     },
    // }),

    OTP_TEMPLATE: templateOptionsGenerator({
        fileName: "otpTemplate",
        subject: "Verify your email",
        replacement: {
            otp: "",
            time: "2",
        },
    }),

    RESET_PASSWORD: templateOptionsGenerator({
        fileName: "resetPasswordTemplate",
        subject: "Reset Your Password",
        replacement: {
            resetUrl: "",
        },
    }),

    SELLER_FORM_APPROVE: templateOptionsGenerator({
        fileName: "sellerFormApproveTemplate",
        subject: "Seller Application Approved",
        replacement: {
            user_name: "",
        },
    }),

    SELLER_FORM_REJECT: templateOptionsGenerator({
        fileName: "sellerFormRejectTemplate",
        subject: "Seller Application Update",
        replacement: {
            user_name: "",
            reason: "",
        },
    }),

    SELLER_INVOICE: templateOptionsGenerator({
        fileName: "sellerInvoiceTemplate",
        subject: "Seller Invoice",
        replacement: {
            user_name: "",
            invoice_id: "",
            amount: "",
        },
    }),

    SUBSCRIBE_EMAIL: templateOptionsGenerator({
        fileName: "subscribeEmail",
        subject: "Subscription Confirmed",
        replacement: {
            email: "",
            company_name: "Plant & Machinery",
            login_link: `${ENV.CLIENT_URL}`,
            support_link: `${ENV.CLIENT_URL}/contact-us`,
            current_year: `${new Date().getFullYear()}`,
        },
    }),



    ACCOUNT_SUSPENDED: templateOptionsGenerator({
        fileName: "accountSuspended",

        subject: "Your account has been temporarily suspended",
        replacement: {
            userName: "",
            userEmail: "",
        }

    }),
    ACCOUNT_REACTIVATED: templateOptionsGenerator({
        fileName: "accountReactivated",

        subject: "Your account has been reactivated",
        replacement: {
            userName: "",
            userEmail: "",
        }

    })

};
