import { jsPDF } from 'jspdf';
import { saveAs } from 'file-saver';

/**
 * Converts an array of image files to a single PDF document
 * @param {Array<File>} imageFiles - Array of image files
 * @param {Object} options - { pageSize: 'a4'|'letter', orientation: 'p'|'l', margin: number }
 * @param {Function} onProgress - Progress callback (percent, text)
 */
export async function convertImagesToPdf(imageFiles, options = {}, onProgress = () => {}) {
  const {
    pageSize = 'a4',
    orientation = 'portrait', // 'portrait' | 'landscape' | 'auto'
    margin = 10 // in mm
  } = options;

  if (!imageFiles || imageFiles.length === 0) {
    throw new Error('Pilih minimal satu file gambar');
  }

  onProgress(10, 'Menyiapkan canvas PDF...');

  // Initialize jsPDF (default mm units)
  const defaultOrientation = orientation === 'landscape' ? 'l' : 'p';
  const pdf = new jsPDF({
    orientation: defaultOrientation,
    unit: 'mm',
    format: pageSize
  });

  const total = imageFiles.length;

  for (let i = 0; i < total; i++) {
    const file = imageFiles[i];
    const progressPercent = Math.round(15 + ((i + 1) / total) * 75);
    onProgress(progressPercent, `Memproses gambar ${i + 1} dari ${total}: ${file.name}`);

    const imgDataUrl = await readFileAsDataURL(file);
    const dimensions = await getImageDimensions(imgDataUrl);

    // Determine page orientation
    let pageOrientation = defaultOrientation;
    if (orientation === 'auto') {
      pageOrientation = dimensions.width >= dimensions.height ? 'l' : 'p';
    }

    if (i > 0) {
      pdf.addPage(pageSize, pageOrientation);
    } else {
      // Configure first page orientation if auto
      if (orientation === 'auto') {
        pdf.deletePage(1);
        pdf.addPage(pageSize, pageOrientation);
      }
    }

    // Get current page size in mm
    const pageWidth = pdf.internal.pageSize.getWidth();
    const pageHeight = pdf.internal.pageSize.getHeight();

    const printableWidth = pageWidth - (margin * 2);
    const printableHeight = pageHeight - (margin * 2);

    // Calculate aspect ratio fit
    const imgRatio = dimensions.width / dimensions.height;
    const pageRatio = printableWidth / printableHeight;

    let renderWidth, renderHeight;
    if (imgRatio > pageRatio) {
      renderWidth = printableWidth;
      renderHeight = printableWidth / imgRatio;
    } else {
      renderHeight = printableHeight;
      renderWidth = printableHeight * imgRatio;
    }

    // Center image on page
    const posX = margin + (printableWidth - renderWidth) / 2;
    const posY = margin + (printableHeight - renderHeight) / 2;

    // Detect format
    let imgFormat = 'JPEG';
    if (file.type.includes('png')) imgFormat = 'PNG';
    if (file.type.includes('webp')) imgFormat = 'WEBP';

    pdf.addImage(imgDataUrl, imgFormat, posX, posY, renderWidth, renderHeight, undefined, 'FAST');
  }

  onProgress(95, 'Menyusun berkas PDF final...');
  const pdfBlob = pdf.output('blob');
  onProgress(100, 'Selesai!');

  return pdfBlob;
}

function readFileAsDataURL(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => resolve(e.target.result);
    reader.onerror = (err) => reject(err);
    reader.readAsDataURL(file);
  });
}

function getImageDimensions(dataUrl) {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      resolve({ width: img.width, height: img.height });
    };
    img.src = dataUrl;
  });
}
