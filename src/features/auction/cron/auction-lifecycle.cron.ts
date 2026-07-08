import cron from "node-cron";
import { auctionLifecycleService } from "../https/services/auction.cron.service";

export function startAuctionLifecycleScheduler() {
    void auctionLifecycleService.processAuctionLifecycle();

    cron.schedule("* * * * *", () => {
        void auctionLifecycleService.processAuctionLifecycle();
    });
}