import puppeteer from 'puppeteer';
import { TemplateService } from './template.service';
import { ResumeData } from '../interfaces/resume.interface';

export class PdfService {
  private templateService: TemplateService;

  constructor() {
    this.templateService = new TemplateService();
  }

  async generateResumePdf(data: ResumeData): Promise<Buffer> {
    const browser = await puppeteer.launch({
      headless: true,
      args: ['--no-sandbox', '--disable-setuid-sandbox'], // Required for Docker/some environments
    });

    try {
      const page = await browser.newPage();
      
      // Render HTML from template
      // Default to 'resume' template, but could be parameterizable
      const html = await this.templateService.render('resume', data);

      // Set content
      await page.setContent(html, {
        waitUntil: 'networkidle0',
      });

      // Generate PDF
      const pdfBuffer = await page.pdf({
        format: 'A4',
        printBackground: true,
        margin: {
          top: '20px',
          right: '20px',
          bottom: '20px',
          left: '20px',
        },
      });

      return Buffer.from(pdfBuffer);
    } finally {
      await browser.close();
    }
  }
}
