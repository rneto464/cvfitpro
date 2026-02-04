import { Router } from 'express';
import multer from 'multer';
import { PdfController } from '../controllers/pdf.controller';

const router = Router();
const pdfController = new PdfController();

// Configure multer for memory storage
const upload = multer({ storage: multer.memoryStorage() });

router.post('/generate', pdfController.generatePdf);
router.post('/process', upload.single('pdf'), pdfController.processPdf);

export const pdfRoutes = router;
