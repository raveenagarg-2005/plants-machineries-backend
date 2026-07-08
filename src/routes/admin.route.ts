import { Router } from "express";
import categoryRoutes from "@features/machinery/routes/machinery.category.route"
import subCategoryRoutes from "@features/machinery/routes/machinery.subcategory.route"

import userProfileRoute from "@/features/user/routes/user.profile.route";
import adminUserRoutes from "../features/user/routes/user.route";
import invoiceRoutes from "@features/invoice/routes/invoice.admin.route";
import brandsRoutes from "@/features/brand/routes/brand.route"
import machineryManagementRoutes from "@/features/machinery/routes/machinery.admin.route";
import faqsRoutes from "@/features/cms/faq/routes/faq.route"
import companyRegistrationRoutes from "@features/company-profile/routes/company.profile.registration.route"
import auctionRoutes from "@features/auction/https/routes/auction.route";
import plansRoutes from "@features/plan/routes/plan.admin.route";
import identityRoutes from "@features/user/routes/user.identity.route";
import privacyPolicy from "@features/cms/policy/routes/policy.route";
import dashBoard from "@features/analytics/routes/analytics.dashboard.admin.route";
import blogRoutes from "../features/blog/routes/blog.admin.route";
import blogCategoryRoutes from "../features/blog/routes/blog.category.admin.route";
import newsRoutes from "@/features/news/routes/news.route";
import notificationRoute from "../features/notification/routes/notification.route";
import newsletterSubscriberRoutes from "@/features/cms/newsletter/routes/newsletter.subscriber.route"
import paymentsRoutes from "@features/payment/routes/payment.admin.route";
import contactUsRoutes from "@features/support/routes/support.contact.admin.route";
import companyProfileRoutes from "@features/company-profile/routes/company.profile.admin.route";
import fileUploadRoutes from "@/features/file/routes/file.route";

import {
    adminOnly,
    authMiddleware
} from "../middlewares/auth.middleware";


import authRouter from "../features/auth/routes/auth.route";

const router = Router();

/* -------------------------------------------------------------------------- */
/*                                   AUTH                                     */
/* -------------------------------------------------------------------------- */

router.use("/auth", authRouter);

/* -------------------------------------------------------------------------- */
/*                             ADMIN PROTECTION                               */
/* -------------------------------------------------------------------------- */

router.use(authMiddleware, adminOnly);

/* -------------------------------------------------------------------------- */
/*                              FILE UPLOADS                                  */
/* -------------------------------------------------------------------------- */

router.use("/uploads", fileUploadRoutes);


/* -------------------------------------------------------------------------- */
/*                              MACHINERIES                                   */
/* -------------------------------------------------------------------------- */

router.use("/machineries", machineryManagementRoutes);

/* -------------------------------------------------------------------------- */
/*                                RESOURCES                                   */
/* -------------------------------------------------------------------------- */

router.use("/categories", categoryRoutes);
router.use("/sub-categories", subCategoryRoutes);
router.use("/profile", userProfileRoute);
router.use("/user", adminUserRoutes);
router.use("/invoices", invoiceRoutes);
router.use("/brands", brandsRoutes);
router.use("/faqs", faqsRoutes);
router.use("/auctions", auctionRoutes);
router.use("/plans", plansRoutes);
router.use("/identity", identityRoutes);
router.use("/privacy-policy", privacyPolicy);
router.use("/dashboard", dashBoard);
router.use("/company-profiles", companyProfileRoutes);
router.use("/company-registration-requests", companyRegistrationRoutes);
/* -------------------------------------------------------------------------- */
/*                                   BLOG                                     */
/* -------------------------------------------------------------------------- */

router.use("/blog", blogRoutes);
router.use("/blog-category", blogCategoryRoutes);

/* -------------------------------------------------------------------------- */
/*                                   OTHER                                    */
/* -------------------------------------------------------------------------- */

router.use("/news", newsRoutes);
router.use("/notifications", notificationRoute);
router.use("/subscribers", newsletterSubscriberRoutes);
router.use("/payments", paymentsRoutes);
router.use("/contact-us", contactUsRoutes);


export default router;