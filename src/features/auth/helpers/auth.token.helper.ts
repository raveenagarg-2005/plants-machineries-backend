import jwt, { JsonWebTokenError, NotBeforeError, TokenExpiredError } from "jsonwebtoken";
import { JWT_CONFIG } from "../../../config/auth";
import crypto, { randomUUID } from "crypto";
import { UserRole } from "@/features/user/models/user/user.model.enum";
import { ENV } from "@/config/env.config";


interface IBaseTokenOptions {
  id: string;
  role: UserRole;
  firstName: string,
  lastName: string,
  email: string;
  storeId: any;
}

interface JwtClaim {
  iss: string,
  aud: string,
  sub: string,
  bid: string,
  jti: any;
  exp: number,

  //store id
  sid: string,
  role?: UserRole
  email?: string
}

type AccessJwtClaim = Omit<JwtClaim, "jti" | "sid">;

export const generateTokens = (payload: IBaseTokenOptions) => {

  const now = Math.floor(Date.now() / 1000);

  const accessTokenExpiresAt = now + JWT_CONFIG.ACCESS_EXPIRES_IN;
  const refreshTokenExpiresAt = now + JWT_CONFIG.REFRESH_EXPIRES_IN;

  const bid = crypto.randomBytes(16).toString("hex")

  const basePayload: Omit<JwtClaim, "jti" | "exp" | "sid"> = {
    aud: payload.role === "admin" ? ENV.ADMIN_CLIENT_URL : ENV.CLIENT_URL,
    bid: bid,
    sub: payload.id,
    iss: ENV.SERVER_URL,
    role: payload.role,
    email: payload.email
  }
  const accessPayload: AccessJwtClaim = {
    ...basePayload,
    exp: accessTokenExpiresAt
  };

  const refreshPayload: JwtClaim = {
    ...basePayload,
    jti: randomUUID(),
    sid: payload.storeId,
    exp: refreshTokenExpiresAt

  }


  return {
    accessToken: jwt.sign(
      accessPayload,
      JWT_CONFIG.ACCESS_SECRET as string
    ),

    refreshToken: jwt.sign(
      refreshPayload,
      JWT_CONFIG.REFRESH_SECRET as string
    ),
    accessPayload,
    refreshPayload
  };
};



type TokenType = "access" | "refresh";


type PayloadByToken<T extends TokenType> = T extends "access"
  ? AccessJwtClaim
  : JwtClaim;


type VerifyTokenResult<T extends TokenType> =
  | {
    valid: true;
    payload: PayloadByToken<T>;
    type: TokenType;
  }
  | {
    valid: false;
    reason: "EXPIRED";
    payload: PayloadByToken<T>;
    type: TokenType;
  }
  | {
    valid: false;
    reason: "INVALID_SIGNATURE" | "MALFORMED" | "NOT_ACTIVE";
    type: TokenType;
  };


export const verifyToken = <T extends TokenType = "access">(
  token: string,
  type: T = "access" as T,
): VerifyTokenResult<T> => {
  const secret =
    type === "access"
      ? JWT_CONFIG.ACCESS_SECRET
      : JWT_CONFIG.REFRESH_SECRET;

  try {
    const payload = jwt.verify(token, secret) as JwtClaim;

    return {
      valid: true,
      payload,
      type,
    };

  } catch (error) {
    if (error instanceof TokenExpiredError) {
      const payload = jwt.decode(token) as JwtClaim;
      return { valid: false, reason: "EXPIRED", type, payload };
    }

    if (error instanceof NotBeforeError) {
      return { valid: false, reason: "NOT_ACTIVE", type };
    }

    if (error instanceof JsonWebTokenError) {
      if (error.message === "invalid signature") {
        return { valid: false, reason: "INVALID_SIGNATURE", type };
      }
      return { valid: false, reason: "MALFORMED", type };
    }

    return { valid: false, reason: "MALFORMED", type };
  }
};
