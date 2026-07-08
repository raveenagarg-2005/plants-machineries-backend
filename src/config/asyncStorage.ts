import { AsyncLocalStorage } from "node:async_hooks";

type ContextType = {
    userId?: string;
    requestId?: string;
};

export const asyncRequestStorageContext = new AsyncLocalStorage<ContextType>();

export const getAsyncStorageContext = () => {
    return asyncRequestStorageContext.getStore();
};