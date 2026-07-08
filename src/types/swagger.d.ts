// import { Request } from 'express';

declare global {
  namespace Express {
    interface Request {
      subscription?: any; // Add proper type definition based on your subscription model
    }
  }
}
