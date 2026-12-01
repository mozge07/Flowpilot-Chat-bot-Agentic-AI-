import express from "express";
import upload from "../middleware/upload.middleware.js";

const router = express.Router();

router.post("/upload", upload.single("document"), (req, res) => {
  res.status(200).json({
    success: true,
    message: "Document uploaded successfully!",
    file: req.file,
  });
});

export default router;