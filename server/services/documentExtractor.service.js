import { PDFParse } from "pdf-parse";
import mammoth from "mammoth";

export const extractPdfText = async (fileBuffer) => {
  const parser = new PDFParse({ data: fileBuffer });

  try {
    const result = await parser.getText();

    return result.text;
  } finally {
    await parser.destroy();
  }
};

export const extractDocxText = async (fileBuffer) => {
  const result = await mammoth.extractRawText({
    buffer: fileBuffer,
  });

  return result.value;
};    

export const extractTxtText = async (fileBuffer) => {
  return fileBuffer.toString("utf-8");
};