import express from "express";
import upload from "../middleware/upload.middleware.js";
import { uploadDocumentController } from "../controllers/document.controller.js";

const router = express.Router();

router.post(
  "/upload",
  upload.array("document", 5),
  uploadDocumentController
);

export default router;