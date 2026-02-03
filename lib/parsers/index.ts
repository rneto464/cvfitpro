import { parsePDF, PDFParseError } from "./pdf";
import { parseDOCX, DOCXParseError } from "./docx";

const MIN_TEXT_LENGTH = 100;
const ALLOWED_MIME_TYPES = [
  "application/pdf",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
];

export interface ParseResumeResult {
  text: string;
  fileType: "pdf" | "docx";
  metadata?: {
    pageCount?: number;
  };
}

export class ResumeParseError extends Error {
  constructor(
    message: string,
    public code:
      | "UNSUPPORTED_FILE_TYPE"
      | "FILE_TOO_LARGE"
      | "INVALID_FILE"
      | "NO_TEXT_CONTENT"
      | "TEXT_TOO_SHORT"
      | "PARSE_TIMEOUT"
      | "PARSE_ERROR"
  ) {
    super(message);
    this.name = "ResumeParseError";
  }
}

/**
 * Parse resume file (PDF or DOCX) and extract text
 * @param file - File object from browser
 * @returns Parsed text and metadata
 * @throws ResumeParseError if parsing fails
 */
export async function parseResume(file: File): Promise<ParseResumeResult> {
  // Validate file type
  if (!ALLOWED_MIME_TYPES.includes(file.type)) {
    throw new ResumeParseError(
      `Tipo de arquivo não suportado. Use PDF ou DOCX. Tipo recebido: ${file.type}`,
      "UNSUPPORTED_FILE_TYPE"
    );
  }

  // Convert File to Buffer
  const arrayBuffer = await file.arrayBuffer();
  const buffer = Buffer.from(arrayBuffer);

  try {
    let result: ParseResumeResult;

    // Route to appropriate parser based on MIME type
    if (file.type === "application/pdf") {
      const pdfResult = await parsePDF(buffer, file.name);
      result = {
        text: pdfResult.text,
        fileType: "pdf",
        metadata: {
          pageCount: pdfResult.pageCount,
        },
      };
    } else if (
      file.type ===
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
    ) {
      const docxResult = await parseDOCX(buffer, file.name);
      result = {
        text: docxResult.text,
        fileType: "docx",
      };
    } else {
      throw new ResumeParseError(
        `Tipo de arquivo não suportado: ${file.type}`,
        "UNSUPPORTED_FILE_TYPE"
      );
    }

    // Validate minimum text length
    if (result.text.length < MIN_TEXT_LENGTH) {
      throw new ResumeParseError(
        `Texto extraído muito curto (${result.text.length} caracteres). Mínimo: ${MIN_TEXT_LENGTH} caracteres. Verifique se o currículo contém conteúdo válido.`,
        "TEXT_TOO_SHORT"
      );
    }

    return result;
  } catch (error) {
    // Re-throw known errors
    if (error instanceof ResumeParseError) {
      throw error;
    }

    // Convert parser-specific errors to ResumeParseError
    if (error instanceof PDFParseError || error instanceof DOCXParseError) {
      const codeMap: Record<string, ResumeParseError["code"]> = {
        FILE_TOO_LARGE: "FILE_TOO_LARGE",
        INVALID_PDF: "INVALID_FILE",
        INVALID_DOCX: "INVALID_FILE",
        NO_TEXT_CONTENT: "NO_TEXT_CONTENT",
        PARSE_TIMEOUT: "PARSE_TIMEOUT",
        PARSE_ERROR: "PARSE_ERROR",
      };

      throw new ResumeParseError(
        error.message,
        codeMap[error.code] || "PARSE_ERROR"
      );
    }

    // Handle unexpected errors
    throw new ResumeParseError(
      `Erro inesperado ao processar arquivo: ${error instanceof Error ? error.message : "Erro desconhecido"}`,
      "PARSE_ERROR"
    );
  }
}

/**
 * Validate file before parsing (for client-side validation)
 */
export function validateResumeFile(file: File): {
  valid: boolean;
  error?: string;
} {
  // Check file type
  if (!ALLOWED_MIME_TYPES.includes(file.type)) {
    return {
      valid: false,
      error: "Tipo de arquivo não suportado. Use PDF ou DOCX.",
    };
  }

  // Check file size (10MB)
  const maxSize = 10 * 1024 * 1024;
  if (file.size > maxSize) {
    return {
      valid: false,
      error: `Arquivo muito grande (${(file.size / 1024 / 1024).toFixed(1)}MB). Tamanho máximo: 10MB.`,
    };
  }

  return { valid: true };
}
