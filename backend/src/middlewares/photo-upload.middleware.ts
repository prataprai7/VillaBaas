import { NextFunction, Request, Response } from "express";
import multer from "multer";
import { HttpException } from "../exceptions/http-exception";

// The website makes photos smaller before it sends them, so this is plenty.
const MAX_BYTES = 1.5 * 1024 * 1024;

const read = multer({ storage: multer.memoryStorage(), limits: { fileSize: MAX_BYTES, files: 1 } }).single("photo");

/** Reads one photo into memory, to be stored in the database. */
export const photoUpload = (req: Request, res: Response, next: NextFunction) =>
    read(req, res, (error: unknown) => {
        if (error instanceof multer.MulterError) {
            const message = error.code === "LIMIT_FILE_SIZE" ? "This photo is too large" : "Send one photo at a time";
            return next(new HttpException(400, message));
        }
        return next(error);
    });
