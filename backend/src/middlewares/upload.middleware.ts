import multer from "multer";
import path from "path";
import fs from "fs";
import { v4 as uuidv4 } from "uuid";
import { Request } from "express";
import { HttpException } from "../exceptions/http-exception";

const storage = multer.diskStorage({
    destination: (
        req: Request,
        file: Express.Multer.File,
        cb: (error: Error | null, destination: string) => void
    ) => {
        const uploadPath = path.join(__dirname, "../../uploads");
        if (!fs.existsSync(uploadPath)) {
            fs.mkdirSync(uploadPath, { recursive: true });
        }
        cb(null, uploadPath);
    },
   filename: (
    req: Request,
    file: Express.Multer.File,
    cb: (error: Error | null, filename: string) => void
) => {
    const uniqueSuffix = uuidv4();
    // Sanitize the original filename: replace anything that isn't
    // alphanumeric, dot, dash, or underscore with an underscore.
    // Prevents unicode characters (like macOS screenshot's narrow
    // no-break space) from corrupting the stored filename.
    const safeName = file.originalname.replace(/[^a-zA-Z0-9.\-_]/g, "_");
    // The extension comes from the accepted image type, not from the client,
    // so an uploaded file can never be served as a web page or script.
    const extension = file.mimetype === "image/png" ? ".png" : ".jpg";
    cb(null, uniqueSuffix + "-" + path.parse(safeName).name + extension);
},
});

const fileFilter = (
    req: Request,
    file: Express.Multer.File,
    cb: multer.FileFilterCallback
) => {
    if (file.mimetype === "image/jpeg" || file.mimetype === "image/png") {
        cb(null, true);
    } else {
        cb(new HttpException(400, "Only JPEG and PNG files are allowed"));
    }
};

const upload = multer({
    storage,
    limits: { fileSize: 1024 * 1024 * 5 }, // 5MB
    fileFilter,
});

export const uploads = {
    single: (fieldName: string) => upload.single(fieldName),
    array:  (fieldName: string, maxCount: number) => upload.array(fieldName, maxCount),
    fields: (fieldsArray: { name: string; maxCount?: number }[]) => upload.fields(fieldsArray),
};
