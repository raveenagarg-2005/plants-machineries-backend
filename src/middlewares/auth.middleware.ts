import { Request, Response, NextFunction } from "express";
import { authMiddlewareService } from "../features/auth/middleware/auth.middleware";



export const authMiddleware = authMiddlewareService.secure()


export const roleMiddleware = (
  allowedRoles: Array<"seller" | "buyer" | "agency" | "admin">,
) => {
  return (req: Request, res: Response, next: NextFunction) => {
    if (!req.user) {
      res.status(401).json({
        statusCode: 401,
        error: "Authentication required",
      });
      return;
    }

    if (!allowedRoles.includes(req.user.role)) {
      res.status(403).json({
        statusCode: 403,
        error: "Insufficient permissions",
        requiredRoles: allowedRoles,
        currentRole: req.user.role,
      });
      return;
    }

    next();
  };
};

// Role-specific middlewares
export const sellerOnly = roleMiddleware(["seller"]);
export const buyerOnly = roleMiddleware(["buyer"]);
export const adminOnly = roleMiddleware(["admin"]);
export const sellerOrAdmin = roleMiddleware(["seller", "admin"]);
export const sellerOrBuyer = roleMiddleware(["seller", "buyer"]);

