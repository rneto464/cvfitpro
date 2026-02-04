import { Request, Response, NextFunction } from 'express';
import { PdfService } from '../services/pdf.service';
import { PdfExtractorService } from '../services/pdf-extractor.service';
import { AnalysisService } from '../services/analysis.service';
import { ResumeData } from '../interfaces/resume.interface';

export class PdfController {
  private pdfService: PdfService;
  private pdfExtractorService: PdfExtractorService;
  private analysisService: AnalysisService;

  constructor() {
    this.pdfService = new PdfService();
    this.pdfExtractorService = new PdfExtractorService();
    this.analysisService = new AnalysisService();
  }

  generatePdf = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const data = req.body as ResumeData;
      
      if (!data) {
        return res.status(400).json({ error: 'Missing data' });
      }

      // Generate PDF
      const pdfBuffer = await this.pdfService.generateResumePdf(data);

      // Set headers for PDF download
      res.set({
        'Content-Type': 'application/pdf',
        'Content-Disposition': 'attachment; filename="resume.pdf"',
        'Content-Length': pdfBuffer.length,
      });

      // Send PDF
      res.end(pdfBuffer);
    } catch (error) {
      next(error);
    }
  };

  processPdf = async (req: Request, res: Response, next: NextFunction) => {
    try {
      if (!req.file) {
        return res.status(400).json({ error: 'No PDF file uploaded' });
      }

      const jobDescription = req.body.jobDescription as string | undefined;

      // 1. Extract text from uploaded PDF
      const text = await this.pdfExtractorService.extractText(req.file.buffer);

      // 2. Analyze text (using Python API if available)
      const data = await this.analysisService.analyze(text, jobDescription);

      // 3. Generate new PDF based on analysis
      const pdfBuffer = await this.pdfService.generateResumePdf(data);

      // 4. Return the new PDF
      res.set({
        'Content-Type': 'application/pdf',
        'Content-Disposition': 'attachment; filename="processed_resume.pdf"',
        'Content-Length': pdfBuffer.length,
      });

      res.end(pdfBuffer);
    } catch (error) {
      next(error);
    }
  };
}
