import * as pdfjsLib from 'pdfjs-dist';
import { PDFDocument } from 'pdf-lib';

// Set workerPort to dedicated web worker instance directly
if (typeof window !== 'undefined' && 'Worker' in window) {
  try {
    pdfjsLib.GlobalWorkerOptions.workerPort = new Worker(
      new URL('pdfjs-dist/build/pdf.worker.mjs', import.meta.url),
      { type: 'module' }
    );
  } catch (e) {
    console.warn('Worker initialization fallback', e);
  }
}

/**
 * Extracts each page of a PDF as high-resolution JPG/PNG images
 */
export async function convertPdfToImages(pdfFile, format = 'image/png', onProgress = () => {}) {
  if (!pdfFile) throw new Error('Pilih file PDF');

  onProgress(10, 'Membaca dokumen PDF...');
  const arrayBuffer = await pdfFile.arrayBuffer();
  const loadingTask = pdfjsLib.getDocument({
    data: arrayBuffer,
    useSystemFonts: true,
    isEvalSupported: false
  });
  const pdfDoc = await loadingTask.promise;
  const numPages = pdfDoc.numPages;

  const images = [];

  for (let pageNum = 1; pageNum <= numPages; pageNum++) {
    const progress = Math.round(15 + (pageNum / numPages) * 80);
    onProgress(progress, `Merender halaman ${pageNum} dari ${numPages}...`);

    const page = await pdfDoc.getPage(pageNum);
    const viewport = page.getViewport({ scale: 2.0 });

    const canvas = document.createElement('canvas');
    const context = canvas.getContext('2d');
    canvas.height = viewport.height;
    canvas.width = viewport.width;

    const renderContext = {
      canvasContext: context,
      viewport: viewport
    };

    await page.render(renderContext).promise;

    const dataUrl = canvas.toDataURL(format, 0.95);
    const ext = format === 'image/jpeg' ? 'jpg' : 'png';

    images.push({
      pageNumber: pageNum,
      dataUrl,
      fileName: `${pdfFile.name.replace(/\.[^/.]+$/, '')}_page_${pageNum}.${ext}`
    });
  }

  onProgress(100, 'Ekstraksi gambar selesai!');
  return images;
}

/**
 * Merges multiple PDF files into one
 */
export async function mergePdfFiles(pdfFiles, onProgress = () => {}) {
  if (!pdfFiles || pdfFiles.length < 2) {
    throw new Error('Pilih minimal 2 file PDF untuk digabungkan.');
  }

  onProgress(15, 'Menyiapkan berkas PDF gabungan...');
  const mergedPdf = await PDFDocument.create();

  const total = pdfFiles.length;
  for (let i = 0; i < total; i++) {
    const file = pdfFiles[i];
    const progress = Math.round(20 + ((i + 1) / total) * 70);
    onProgress(progress, `Menggabungkan PDF ${i + 1} dari ${total}: ${file.name}`);

    const arrayBuffer = await file.arrayBuffer();
    const pdf = await PDFDocument.load(arrayBuffer);
    const copiedPages = await mergedPdf.copyPages(pdf, pdf.getPageIndices());
    copiedPages.forEach((page) => mergedPdf.addPage(page));
  }

  onProgress(95, 'Menyimpan hasil gabungan...');
  const pdfBytes = await mergedPdf.save();
  onProgress(100, 'Penggabungan PDF berhasil!');

  return new Blob([pdfBytes], { type: 'application/pdf' });
}
