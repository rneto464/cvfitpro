import mammoth from "mammoth";

const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB
const PARSE_TIMEOUT = 30000; // 30 seconds

export interface DOCXParseResult {
  text: string;
}

export class DOCXParseError extends Error {
  constructor(
    message: string,
    public code:
      | "FILE_TOO_LARGE"
      | "INVALID_DOCX"
      | "NO_TEXT_CONTENT"
      | "PARSE_TIMEOUT"
      | "PARSE_ERROR"
  ) {
    super(message);
    this.name = "DOCXParseError";
  }
}

/**
 * Parse DOCX file and extract text content
 * @param buffer - DOCX file buffer
 * @param fileName - Original file name for error messages
 * @returns Parsed text
 * @throws DOCXParseError if parsing fails
 */
export async function parseDOCX(
  buffer: Buffer,
  _fileName: string = "document.docx"
): Promise<DOCXParseResult> {
  // Validate file size
  if (buffer.length > MAX_FILE_SIZE) {
    throw new DOCXParseError(
      `Arquivo muito grande. Tamanho máximo: 10MB`,
      "FILE_TOO_LARGE"
    );
  }

  try {
    // Create timeout promise
    const timeoutPromise = new Promise<never>((_, reject) => {
      setTimeout(() => {
        reject(
          new DOCXParseError(
            "Tempo limite excedido ao processar o DOCX",
            "PARSE_TIMEOUT"
          )
        );
      }, PARSE_TIMEOUT);
    });

    // Parse DOCX with timeout
    const parsePromise = mammoth.extractRawText({ buffer });

    const result = await Promise.race([parsePromise, timeoutPromise]);

    // Validate extracted text
    const text = result.value.trim();
    if (!text || text.length === 0) {
      throw new DOCXParseError(
        "DOCX não contém texto. Verifique se o documento tem conteúdo.",
        "NO_TEXT_CONTENT"
      );
    }

    // Clean and normalize text
    const cleanedText = cleanText(text);

    if (cleanedText.length < 50) {
      throw new DOCXParseError(
        "Texto extraído muito curto. Verifique se o DOCX contém conteúdo válido.",
        "NO_TEXT_CONTENT"
      );
    }

    return {
      text: cleanedText,
    };
  } catch (error) {
    if (error instanceof DOCXParseError) {
      throw error;
    }

    // Handle DOCX-specific errors
    if (error instanceof Error) {
      if (
        error.message.includes("valid zip file") ||
        error.message.includes("End of Central Directory")
      ) {
        throw new DOCXParseError(
          "Arquivo DOCX inválido ou corrompido",
          "INVALID_DOCX"
        );
      }
      if (error.message.includes("encrypted") || error.message.includes("password")) {
        throw new DOCXParseError(
          "DOCX protegido por senha não é suportado",
          "INVALID_DOCX"
        );
      }
    }

    throw new DOCXParseError(
      `Erro ao processar DOCX: ${error instanceof Error ? error.message : "Erro desconhecido"}`,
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
