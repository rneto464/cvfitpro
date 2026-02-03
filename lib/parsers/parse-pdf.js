// Polyfill DOMMatrix for Node.js environment (required by pdfjs-dist)
if (typeof globalThis.DOMMatrix === 'undefined') {
  globalThis.DOMMatrix = class DOMMatrix {
    constructor() {
      this.a = 1; this.b = 0; this.c = 0; this.d = 1; this.e = 0; this.f = 0;
      this.m11 = 1; this.m12 = 0; this.m13 = 0; this.m14 = 0;
      this.m21 = 0; this.m22 = 1; this.m23 = 0; this.m24 = 0;
      this.m31 = 0; this.m32 = 0; this.m33 = 1; this.m34 = 0;
      this.m41 = 0; this.m42 = 0; this.m43 = 0; this.m44 = 1;
      this.is2D = true; this.isIdentity = true;
    }
    multiply() { return new DOMMatrix(); }
    inverse() { return new DOMMatrix(); }
    translate() { return new DOMMatrix(); }
    scale() { return new DOMMatrix(); }
    rotate() { return new DOMMatrix(); }
    transformPoint(point) { return point || { x: 0, y: 0 }; }
  };
}

if (typeof globalThis.Path2D === 'undefined') {
  globalThis.Path2D = class Path2D {
    addPath() {} closePath() {} moveTo() {} lineTo() {}
    bezierCurveTo() {} quadraticCurveTo() {} arc() {} arcTo() {} ellipse() {} rect() {}
  };
}

// Import pdf-parse v2.x - it exports PDFParse class
const { PDFParse } = require('pdf-parse');
const path = require('path');
const { pathToFileURL } = require('url');

// Configure PDFParse worker for Node.js environment
if (typeof PDFParse.setWorker === 'function') {
  try {
    // Get the absolute path to the worker file
    const workerPath = path.join(
      path.dirname(require.resolve('pdfjs-dist/package.json')),
      'legacy/build/pdf.worker.min.mjs'
    );

    // Convert Windows path to file:// URL (required for ES modules)
    const workerUrl = pathToFileURL(workerPath).href;

    PDFParse.setWorker(workerUrl);
    console.log('PDF.js worker configured successfully');
  } catch (error) {
    console.warn('Could not set PDFParse worker:', error.message);
  }
}

/**
 * Parse PDF buffer and extract text
 * @param {Buffer} buffer - PDF file buffer
 * @returns {Promise<{text: string, numpages: number}>}
 */
async function parsePdfBuffer(buffer) {
  // Create parser instance with the PDF data
  // useWorkerFetch: false prevents worker-related issues in Next.js
  const parser = new PDFParse({
    data: buffer,
    verbosity: 0, // Suppress console logs
    useWorkerFetch: false, // Disable worker in Node.js
    isEvalSupported: false, // Disable eval for security
    useSystemFonts: false // Don't try to load system fonts
  });

  // Extract text from all pages
  const result = await parser.getText();

  // Destroy the parser to free resources
  await parser.destroy();

  return {
    text: result.text,
    numpages: result.pages.length
  };
}

module.exports = { parsePdfBuffer };
