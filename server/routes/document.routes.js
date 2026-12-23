import express from "express";
import { authMiddleware } from "../middleware/auth.middleware.js";
import upload, {handleUploadErrors} from "../middleware/upload.middleware.js";
import { uploadDocumentController } from "../controllers/document.controller.js";

const router = express.Router();

router.post(
    "/upload",
    authMiddleware,
    upload.array("document", 5),
    handleUploadErrors,
    uploadDocumentController
);

export default router;