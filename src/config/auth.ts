import { ENV } from "./env.config";
// import env
interface JwtConfig {
  ACCESS_SECRET: string;
  REFRESH_SECRET: string;
  ACCESS_EXPIRES_IN: number;
  REFRESH_EXPIRES_IN: number;
  COOKIE_OPTIONS?: {
    httpOnly: boolean;
    secure: boolean;
    sameSite: "strict" | "none";
    maxAge: number;
  };
}


//fill fix this feature later
export const generateJwtConfig = (): JwtConfig => {
  return {
    ACCESS_SECRET: ENV.ACCESS_TOKEN_SECRET || "defaultAccessSecret",

    REFRESH_SECRET: ENV.REFRESH_TOKEN_SECRET || "defaultRefreshSecret",

    ACCESS_EXPIRES_IN: ENV.IS_PROD ? 20 * 60 : 6 * 24 * 60 * 60,

    REFRESH_EXPIRES_IN: 7 * 24 * 60 * 60 * 1000, // 7 days

    COOKIE_OPTIONS: {
      httpOnly: true,
      secure: true,
      sameSite: "none",
      maxAge: 7 * 24 * 60 * 60 * 1000,
    },
  };
};

export const JWT_CONFIG = generateJwtConfig();

