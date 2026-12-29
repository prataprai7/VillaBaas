import dotenv from "dotenv";
dotenv.config();

export const PORT: number = Number(process.env.PORT) || 8089;
export const MONGODB_URL: string =
    process.env.MONGODB_URL || "mongodb://localhost:27017/villabaas-db";
const DEV_SECRET_KEY = "villabaas_secret_key";
export const SECRET_KEY: string = process.env.SECRET_KEY || DEV_SECRET_KEY;

// Login tokens are signed with this key. The development value is public in the
// repository, so the live server must never run with it.
if (process.env.NODE_ENV === "production" && SECRET_KEY === DEV_SECRET_KEY) {
    throw new Error("Set SECRET_KEY to a long random value before starting in production");
}
