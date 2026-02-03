/* eslint-disable @typescript-eslint/no-require-imports */
const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB
const PARSE_TIMEOUT = 30000; // 30 seconds

export interface PDFParseResult {
  text: string;
  pageCount: number;
}

export class PDFParseError extends Error {
  constructor(
    message: string,
    public code:
      | "FILE_TOO_LARGE"
      | "INVALID_PDF"
      | "NO_TEXT_CONTENT"
      | "PARSE_TIMEOUT"
      | "PARSE_ERROR"
  ) {
    super(message);
    this.name = "PDFParseError";
  }
}

/**
 * Parse PDF file and extract text content
 * @param buffer - PDF file buffer
 * @param fileName - Original file name for error messages
 * @returns Parsed text and page count
 * @throws PDFParseError if parsing fails
 */
export async function parsePDF(
  buffer: Buffer,
  _fileName: string = "document.pdf"
): Promise<PDFParseResult> {
  // Validate file size
  if (buffer.length > MAX_FILE_SIZE) {
    throw new PDFParseError(
      `Arquivo muito grande. Tamanho máximo: 10MB`,
      "FILE_TOO_LARGE"
    );
  }

  try {
    // Use the separate JS module for PDF parsing
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const { parsePdfBuffer } = require('./parse-pdf.js');

    // Create timeout promise
    const timeoutPromise = new Promise<never>((_, reject) => {
      setTimeout(() => {
        reject(
          new PDFParseError(
            "Tempo limite excedido ao processar o PDF",
            "PARSE_TIMEOUT"
          )
        );
      }, PARSE_TIMEOUT);
    });

    // Parse PDF with timeout
    const parsePromise = parsePdfBuffer(buffer);

    const data = await Promise.race([parsePromise, timeoutPromise]);

    // Validate extracted text
    const text = data.text.trim();
    if (!text || text.length === 0) {
      throw new PDFParseError(
        "PDF não contém texto selecionável. Use um PDF com texto ou converta de imagem.",
        "NO_TEXT_CONTENT"
      );
    }

    // Clean and normalize text
    const cleanedText = cleanText(text);

    if (cleanedText.length < 50) {
      throw new PDFParseError(
        "Texto extraído muito curto. Verifique se o PDF contém conteúdo válido.",
        "NO_TEXT_CONTENT"
      );
    }

    return {
      text: cleanedText,
      pageCount: data.numpages,
    };
  } catch (error) {
    if (error instanceof PDFParseError) {
      throw error;
    }

    // Handle PDF-specific errors
    if (error instanceof Error) {
      if (error.message.includes("Invalid PDF")) {
        throw new PDFParseError(
          "Arquivo PDF inválido ou corrompido",
          "INVALID_PDF"
        );
      }
      if (error.message.includes("encrypted")) {
        throw new PDFParseError(
          "PDF protegido por senha não é suportado",
          "INVALID_PDF"
        );
      }
    }

    throw new PDFParseError(
      `Erro ao processar PDF: ${error instanceof Error ? error.message : "Erro desconhecido"}`,
      "PARSE_ERROR"
    );
  }
}

/**
 * Clean and normalize extracted text
 */
function cleanText(text: string): string {
  return (
    text
      // Normalize whitespace
      .replace(/\r\n/g, "\n")
      .replace(/\r/g, "\n")
      // Remove excessive line breaks (more than 2)
      .replace(/\n{3,}/g, "\n\n")
      // Remove excessive spaces
      .replace(/[ \t]+/g, " ")
      // Trim each line
      .split("\n")
      .map((line) => line.trim())
      .filter((line) => line.length > 0)
      .join("\n")
      // Final trim
      .trim()
  );
}
