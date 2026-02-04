import fs from 'fs/promises';
import path from 'path';
import handlebars from 'handlebars';

export class TemplateService {
  private templatesDir: string;

  constructor() {
    this.templatesDir = path.join(__dirname, '../templates');
    this.registerHelpers();
  }

  private registerHelpers() {
    handlebars.registerHelper('uppercase', (str) => {
      return str ? str.toUpperCase() : '';
    });
    
    handlebars.registerHelper('formatDate', (dateString) => {
        if (!dateString) return '';
        // Basic date formatting if needed
        return dateString; 
    });
  }

  async render(templateName: string, data: any): Promise<string> {
    try {
      const templatePath = path.join(this.templatesDir, `${templateName}.hbs`);
      const templateContent = await fs.readFile(templatePath, 'utf-8');
      const compiledTemplate = handlebars.compile(templateContent);
      return compiledTemplate(data);
    } catch (error) {
      console.error(`Error loading template ${templateName}:`, error);
      throw new Error(`Failed to render template ${templateName}`);
    }
  }
}
