import fs from "fs/promises";
import path from "path";
import { randomUUID } from "crypto";

import supabase from "../config/supabase.js";
import Document from "../models/document.model.js";
import { extractPdfText, extractDocxText, extractTxtText } from "../services/documentExtractor.service.js";

export const uploadDocumentController = async (req, res) => {

    let storagePath;
    let uploadedFilePath;
    let supabaseUploadCompleted = false;

    try {
        // check weather multer received the file or not
        if (!req.files || req.files.length === 0) {
            return res.status(400).json({
                success: false,
                message: "Please provide a file to upload",
            });
        }

        uploadedFilePath = req.file.path;

        const fileBuffer = await fs.readFile(uploadedFilePath);

        let extractedText = "";

        if (req.file.mimetype === "application/pdf") {
            extractedText = await extractPdfText(fileBuffer);
        } else if (
            req.file.mimetype === "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
        ) {
            extractedText = await extractDocxText(fileBuffer);
        } else if (req.file.mimetype === "text/plain") {
            extractedText = await extractTxtText(fileBuffer);
        } else {
            throw new Error("Unsupported file type");
        }

        const fileExtension = path.extname(req.file.originalname);

        storagePath = `${randomUUID()}${fileExtension}`;

        const { data, error } = await supabase.storage
            .from(process.env.SUPABASE_BUCKET)
            .upload(storagePath, fileBuffer, {
                contentType: req.file.mimetype,
                upsert: false,
            });
        
        if (error) {
            throw error;
        }

        supabaseUploadCompleted = true;

        const newDocument = await Document.create({
            originalName: req.file.originalname,
            storedName: storagePath,
            mimeType: req.file.mimetype,
            size: req.file.size,
            storagePath: data.path, 
            extractedText: extractedText,
            status: "completed",
        });

        res.status(201).json({
            success: true,
            message: "Document uploaded successfully!",
            document: newDocument,
        });

    } catch (error) {
        console.error("Error uploading document:", error);

        if (supabaseUploadCompleted && storagePath) {
            try {
                const { error: cleanupError } = await supabase.storage
                    .from(process.env.SUPABASE_BUCKET)
                    .remove([storagePath]);
                
                if (cleanupError) {
                    console.error("Supabase cleanup error:", cleanupError.message);
                }
            } catch (cleanupError) {
                console.error("Supabase cleanup error:", cleanupError.message);
            }
        }
        
        res.status(500).json({
            success: false,
            message: "Failed to upload document",
        });

    } finally {
        if (uploadedFilePath) {
            await fs.unlink(uploadedFilePath).catch(() => {});
        }
    }
};