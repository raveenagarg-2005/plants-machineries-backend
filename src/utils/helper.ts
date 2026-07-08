// import { JWT_CONFIG } from "../config/auth";
// import { generateTokens, verifyRefreshToken } from "../config/utils/token";
// import sessionModel from "../models/session.model";
// import { User } from "../models/user.model";
import { convert } from "html-to-text";

//       const decoded = verifyRefreshToken(token);

//       const session = await sessionModel.findOne({
//         userId: decoded.id,
//         refreshToken: token,
//       });

//       if (!session || session.expiresAt.getTime() < Date.now()) {
//         res.status(403).json({ message: "Invalid or expired session" });
//         return;
//       }

//       const { accessToken, refreshToken: newRefreshToken } =
//         generateTokens(decoded);

//       session.refreshToken = newRefreshToken;
//       session.expiresAt = new Date(
//         Date.now() + JWT_CONFIG.COOKIE_OPTIONS!.maxAge
//       );
//       await session.save();

//       res.cookie(
//         "refreshToken",
//         newRefreshToken,
//         JWT_CONFIG.COOKIE_OPTIONS ?? {}
//       );
//       res.json({ accessToken });
//     } catch (error) {
//       next(error);
//     }
//   }



// export const refreshTokensService = async (
//   refreshToken: string
// ): Promise<TokenResponse | null> => {
//   try {
//     console.log("refreshToken called");

//     const decodedToken = verifyRefreshToken(refreshToken) as DecodedToken;

//     const currentSession = await sessionModel.findOne({
//       userId: decodedToken.id,
//       refreshToken, // Ensuring strict match with the stored refreshToken
//     });

//     if (
//       !currentSession ||
//       new Date(currentSession.expiresAt).getTime() < Date.now()
//     ) {
//       console.error("Invalid or expired session");
//       return null;
//     }

//     const user = await User.findById(currentSession.userId);
//     if (!user) {
//       console.error("User not found for the session");
//       return null;
//     }

//     const newTokens = generateTokens({
//       id: user._id as string,
//       role: user.role as "seller" | "buyer" | "agency" | "admin",
//     });

//     // Update session with new refresh token and expiry time
//     currentSession.refreshToken = newTokens.refreshToken;
//     currentSession.expiresAt = new Date(
//       Date.now() + (JWT_CONFIG.COOKIE_OPTIONS?.maxAge ?? 86400000)
//     ); // Default to 1 day if maxAge is undefined

//     user.accessToken = newTokens.accessToken;

//     const [updatedSession, updatedUser] = await Promise.all([
//       currentSession.save(),
//       user.save(),
//     ]);

//     return {
//       newAccessToken: newTokens.accessToken,
//       newRefreshToken: newTokens.refreshToken,
//       user: {
//         id: updatedUser._id as string,
//         name: `${updatedUser.firstName} ${updatedUser.lastName}`,
//         email: updatedUser.email,
//         isVerified: updatedUser.isVerified,
//         sessionId: updatedSession.id.toString(),
//         role: updatedUser.role as "seller" | "buyer" | "agency" | "admin",
//       },
//     };
//   } catch (error) {
//     console.error("Error refreshing tokens:", (error as Error).message);
//     return null;
//   }
// };

// export const verifyAuthentication = async (req, res, next) => {
//   const accessToken = req.cookies.access_token;
//   const refreshToken = req.cookies.refresh_token;

//   req.user = null;

//   if (!accessToken && !refreshToken) {
//     return next();
//   }

//   if (accessToken) {
//     const decodedToken = verifyJWTToken(accessToken);
//     req.user = decodedToken;
//     return next();
//   }

//   if (refreshToken) {
//     try {
//       const { newAccessToken, newRefreshToken, user } = await refreshTokens(
//         refreshToken
//       );

//       req.user = user;

//       const baseConfig = { httpOnly: true, secure: true };

//       res.cookie("access_token", newAccessToken, {
//         ...baseConfig,
//         maxAge: ACCESS_TOKEN_EXPIRY,
//       });

//       res.cookie("refresh_token", newRefreshToken, {
//         ...baseConfig,
//         maxAge: REFRESH_TOKEN_EXPIRY,
//       });

//       return next();
//     } catch (error) {
//       console.log(error.message);
//     }
//   }

//   return next();
// };

const idTypes: Record<string, { value: string; label: string }[]> = {
  US: [
    { value: "drivers_license", label: "Driver's License" },
    { value: "passport", label: "Passport" },
    { value: "state_id", label: "State ID" },
    { value: "military_id", label: "Military ID" },
  ],
  CA: [
    { value: "drivers_license", label: "Driver's License" },
    { value: "passport", label: "Passport" },
    { value: "provincial_id", label: "Provincial ID" },
    { value: "health_card", label: "Health Card" },
  ],
  GB: [
    { value: "passport", label: "Passport" },
    { value: "drivers_license", label: "Driving Licence" },
    { value: "national_id", label: "National ID" },
  ],
  DE: [
    { value: "personalausweis", label: "Personalausweis" },
    { value: "passport", label: "Passport" },
    { value: "drivers_license", label: "Driver's License" },
  ],
  IN: [
    { value: "passport", label: "Passport" },
    { value: "national_id", label: "National ID" },
    { value: "drivers_license", label: "Driver's License" },
    { value: "aadhaar_card", label: "Aadhaar Card" },
  ],
  default: [
    { value: "passport", label: "Passport" },
    { value: "national_id", label: "National ID" },
    { value: "drivers_license", label: "Driver's License" },
  ],
};

export function isValidDocumentType(country: string, type: string): boolean {
  const validTypes = idTypes[country] || idTypes["default"];
  return validTypes.some((t) => t.value === type);
}

export function calculateReadTimeFromHTML(html: string): string {
  const plainText = convert(html, {
    wordwrap: false,
    selectors: [{ selector: "img", format: "skip" }],
  });
  const wordsPerMinute = 200;
  const wordCount = plainText.trim().split(/\s+/).length;
  const minutes = Math.max(1, Math.ceil(wordCount / wordsPerMinute));
  return `${minutes} min${minutes > 1 ? "s" : ""} read`;
}

export function cookiePathAndNameGenerator(baseUrl: string) {
  const sessionOptions = {
    "/api/v1/user": { sessionName: "userSession", role: "user" },
    "/api/v1/admin": { sessionName: "adminSession", role: "admin" },
  } as const;

  const path = Object.keys(sessionOptions).find((key) =>
    baseUrl?.startsWith(key)
  );
  const { sessionName, role } =
    sessionOptions[path as keyof typeof sessionOptions] || {};

  return { path, sessionName, role };
}

// export function clearCookies(
//   res: Response,
//   baseUrl: string,
//   ...sessions: string[]
// ) {
//   const { path } = cookiePathAndNameGenerator(baseUrl);
//   sessions.forEach((session: any) => {
//     res.clearCookie(session, {
//       httpOnly: true,
//       secure: ENVENVIRONMENT === "PROD" ? true : false,
//       sameSite: ENVENVIRONMENT === "PROD" ? "none" : "lax",
//       path,
//     });
//   });
// }

export const getNotifySettingKey = (moduleType: string) => {
  const map: Record<string, string> = {
    Machinery: "is_machinery_notify",
    Blog: "is_blog_notify",
    News: "is_news_notify",
  };

  return map[moduleType] || null;
};

export function escapeRegExp(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
