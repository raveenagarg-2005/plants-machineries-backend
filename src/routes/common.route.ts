import { Router } from "express";
import brandsRoutes from "@/features/brand/routes/brand.route"
import faqsRoutes from "@/features/cms/faq/routes/faq.route";
import exchangeRateRoutes from "@/features/currency/routes/currency.route";
import contactUsRoutes from "@features/support/routes/support.contact.route";
import privacyPolicy from "@features/cms/policy/routes/policy.public.route";
import companyDetailRoutes from "@features/company-profile/routes/company.profile.dealer.route";
import publicBlogRoutes from "../features/blog/routes/blog.public.route"
import newsRoutes from "@/features/news/routes/news.public.route"
import newsletterSubscriberRoutes from "@/features/cms/newsletter/routes/newsletter.subscriber.route"

const router = Router();



router.use("/brands", brandsRoutes);
router.use("/faqs", faqsRoutes);
router.use("/contact-us", contactUsRoutes);
router.use("/policy", privacyPolicy);
router.use("/machinery-dealers", companyDetailRoutes);
router.use("/blog", publicBlogRoutes);
router.use("/news", newsRoutes);
router.use("/subscribe", newsletterSubscriberRoutes);



router.use("/exchange-rate", exchangeRateRoutes);



export default router;
