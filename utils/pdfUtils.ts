// This assumes pdf-lib is loaded from a CDN and available on the window object.
// We declare it here to satisfy TypeScript.
declare const PDFLib: any;

// --- JSZip Dynamic Loading ---
// We need JSZip for the split functionality, but we'll load it dynamically
// to avoid slowing down the initial page load.

// This promise will resolve once JSZip is loaded and ready.
let jszipPromise: Promise<void> | null = null;

function ensureJszipIsLoaded(): Promise<void> {
  // If it's already loaded or loading, return the existing promise
  if (jszipPromise) {
    return jszipPromise;
  }
  // If the script is already on the page (e.g. from a previous tool use)
  if (typeof (window as any).JSZip !== 'undefined') {
    return Promise.resolve();
  }

  // Create a new promise to manage the script loading
  jszipPromise = new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = 'https://cdnjs.cloudflare.com/jszip/3.10.1/jszip.min.js';
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () => {
      // If the script fails to load, we reject the promise.
      reject(new Error("Failed to load the JSZip library for splitting PDFs."));
    };
    document.head.appendChild(script);
  });

  return jszipPromise;
}


/**
 * Merges an array of PDF files into a single PDF.
 * @param files An array of File objects, which must be PDFs.
 * @returns A promise that resolves to a Uint8Array of the merged PDF.
 */
export async function mergePdfs(files: File[]): Promise<Uint8Array> {
  const { PDFDocument } = PDFLib;
  const mergedPdf = await PDFDocument.create();

  for (const file of files) {
    const arrayBuffer = await file.arrayBuffer();
    const pdf = await PDFDocument.load(arrayBuffer);
    const copiedPages = await mergedPdf.copyPages(pdf, pdf.getPageIndices());
    copiedPages.forEach((page) => {
      mergedPdf.addPage(page);
    });
  }

  return mergedPdf.save();
}

/**
 * Splits a single PDF file into individual pages and returns them as a zip file.
 * @param file The PDF File object to split.
 * @returns A promise that resolves to a Blob of the created zip file.
 */
export async function splitPdf(file: File): Promise<Blob> {
  // First, ensure the JSZip library is loaded and ready.
  await ensureJszipIsLoaded();
  
  const { PDFDocument } = PDFLib;
  const JSZip = (window as any).JSZip;
  
  // This check is a safeguard in case the script loading failed silently.
  if (typeof JSZip === 'undefined') {
      throw new Error("JSZip is not available. Cannot split PDF.");
  }

  const zip = new JSZip();
  const arrayBuffer = await file.arrayBuffer();
  const pdf = await PDFDocument.load(arrayBuffer);
  const pageCount = pdf.getPageCount();

  for (let i = 0; i < pageCount; i++) {
    const newPdf = await PDFDocument.create();
    const [copiedPage] = await newPdf.copyPages(pdf, [i]);
    newPdf.addPage(copiedPage);
    const pdfBytes = await newPdf.save();
    zip.file(`page_${i + 1}.pdf`, pdfBytes);
  }

  return zip.generateAsync({ type: 'blob' });
}
