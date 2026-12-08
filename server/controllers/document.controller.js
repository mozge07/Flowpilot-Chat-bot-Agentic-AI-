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

        const uploadedDocuments = [];

        for (const file of req.files) {

            const fileBuffer = await fs.readFile(file.path);

            let extractedText = "";

            if (file.mimetype === "application/pdf") {
                extractedText = await extractPdfText(fileBuffer);
            } else if (
                file.mimetype === "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
            ) {
                extractedText = await extractDocxText(fileBuffer);
            } else if (file.mimetype === "text/plain") {
                extractedText = await extractTxtText(fileBuffer);
            } else {
                throw new Error("Unsupported file type");
            }

            const fileExtension = path.extname(file.originalname);

            storagePath = `${randomUUID()}${fileExtension}`;

            const { data, error } = await supabase.storage
                .from(process.env.SUPABASE_BUCKET)
                .upload(storagePath, fileBuffer, {
                    contentType: file.mimetype,
                    upsert: false,
                });
        
            if (error) {
                throw error;
            }

            supabaseUploadCompleted = true;

            const newDocument = await Document.create({
                originalName: file.originalname,
                storedName: storagePath,
                mimeType: file.mimetype,
                size: file.size,
                storagePath: data.path, 
                extractedText: extractedText,
                status: "completed",
            });

            uploadedDocuments.push(newDocument);

        }

        res.status(201).json({
            success: true,
            message: "Document uploaded successfully!",
            document: uploadedDocuments,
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