import fs from "fs/promises";
import { extractPdfText } from "./services/documentExtractor.service.js";

const fileBuffer = await fs.readFile("./TAX27.pdf");

const extractedText = await extractPdfText(fileBuffer);

console.log(extractedText);