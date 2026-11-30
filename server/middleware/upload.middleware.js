import multer from "multer";
import path from "path";
import fs from "fs";
import { randomUUID } from "crypto";

// Define where uploaded documents will be stored
const uploadDir = path.resolve("uploads/documents");

// Create the folder if it doesn't exist
fs.mkdirSync(uploadDir, { recursive: true });

// Configure disk storage
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadDir);
  },

  filename: (req, file, cb) => {
    const extension = path.extname(file.originalname);
    const uniqueName = `${randomUUID()}${extension}`;

    cb(null, uniqueName);
  },
});

// Create Multer upload middleware
const upload = multer({ storage });

export default upload;