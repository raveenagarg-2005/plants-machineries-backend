import { Router } from "express";
import userProfileRoutes from "@features/user/routes/user.profile.route"
import wishListRoutes from "../features/wishlist/routes/wishlist.route";
import makeOfferRoutes from "@features/machinery/routes/machinery.inquiry.buyer.route";

//** Seller Routes */
import machinerySellerRoutes from "@features/machinery/routes/machinery.seller.route"
import auctionsSellerRoutes from "@features/auction/https/routes/auction.seller.route";
import auctionsPublicRoutes from "@/features/auction/https/routes/auction.bid.route";
import paymentRoutes from "@features/payment/routes/payment.webhook.route";
import subscriptionRoutes from "@features/subscription/routes/subscription.route";
import identityRoutes from "@features/user/routes/user.identity.route";
import depositRoutes from "@features/deposit/routes/deposit.route";
import invoiceRoutes from "@features/invoice/routes/invoice.user.route";
import sellerDashboardRoutes from "@features/analytics/routes/analytics.dashboard.user.route";
import notificationRoute from "../features/notification/routes/notification.route";
import companyProfileRoute from "@features/company-profile/routes/company.profile.route";
import companyRegistrationRoutes from "@features/company-profile/routes/company.profile.registration.route";

import roomRoutes from "../features/chat/http/routes/room.routes";
import { authMiddleware, sellerOnly, sellerOrBuyer } from "../middlewares/auth.middleware";
import machineryRoutes from "../features/machinery/routes/machinery.public.route";
import plansRoutes from "../features/plan/routes/plan.route";
import fileUploadRoutes from "@features/file/routes/file.route"
import authRouter from "@features/auth/routes/auth.route"
import appBootstrapRoute from "@features/bootstrap/routes/bootstrap.route";
import machineryUpdateRouter from "@features/machinery/routes/machinery.update.seller.route"
const router = Router();
//public

//** User Auth */
router.use("/auth", authRouter);
router.use("/machineries", machineryRoutes);


router.use("/plans", plansRoutes);

router.use("/subscriptions", subscriptionRoutes);
router.use("/bootstrap", appBootstrapRoute);


router.use("/auctions", auctionsPublicRoutes);

router.use(authMiddleware, sellerOrBuyer);


//private
router.use(
    "/machineries/:machineryId/updates",
    machineryUpdateRouter
);

router.use("/uploads", fileUploadRoutes);

//** Use auctions routes */

router.use("/rooms", roomRoutes);

//** Use wishlists routes */
router.use("/wishlists", wishListRoutes);
//** Use profile routes */
router.use("/profile", userProfileRoutes);
//** Use company profile routes */
router.use("/company-profiles", sellerOnly, companyProfileRoute);

//** make offer */
router.use("/make-offer", makeOfferRoutes);

//** Seller machinery Routes */
router.use("/seller-machineries", machinerySellerRoutes);

router.use("/auctions", auctionsSellerRoutes);




router.use("/company-profiles", companyProfileRoute);
router.use("/company-registration-requests", companyRegistrationRoutes);


router.use("/payment", paymentRoutes);

router.use("/identity", identityRoutes);
router.use("/deposits", depositRoutes);
router.use("/invoices", invoiceRoutes);

router.use("/seller-dashboard", sellerDashboardRoutes);
router.use("/notifications", sellerOrBuyer, notificationRoute);

export default router;
