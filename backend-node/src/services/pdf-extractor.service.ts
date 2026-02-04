import pdfParse from 'pdf-parse';

export class PdfExtractorService {
  /**
   * Extracts text from a PDF buffer.
   * @param buffer The PDF file buffer
   * @returns The extracted text
   */
  async extractText(buffer: Buffer): Promise<string> {
    try {
      const data = await pdfParse(buffer);
      return data.text;
    } catch (error) {
      console.error('Error extracting text from PDF:', error);
      throw new Error('Failed to extract text from PDF');
    }
  }
}
