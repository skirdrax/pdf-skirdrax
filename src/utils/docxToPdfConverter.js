import { renderAsync } from 'docx-preview';
import html2canvas from 'html2canvas';
import { jsPDF } from 'jspdf';

/**
 * Ultra-High-Fidelity Word (.docx) to PDF converter
 * Preserves exact fonts, crisp images, header tables, bullet lists, borders, and margins.
 * 
 * @param {File} docxFile - The DOCX file object
 * @param {Function} onProgress - Progress callback (percent, text)
 */
export async function convertDocxToPdf(docxFile, onProgress = () => {}) {
  if (!docxFile) throw new Error('Pilih file Word (.docx)');

  onProgress(10, 'Membaca struktur XML & media dokumen Word...');
  const arrayBuffer = await docxFile.arrayBuffer();

  onProgress(25, 'Merender dokumen dan gambar berpresisi tinggi...');

  // Create isolated rendering container without forcing width so landscape/letter/A4 all render naturally
  const container = document.createElement('div');
  container.className = 'docx-render-offscreen';
  container.style.position = 'absolute';
  container.style.top = '0';
  container.style.left = '-99999px';
  container.style.background = '#ffffff';
  container.style.color = '#000000';
  container.style.boxSizing = 'border-box';
  container.style.width = 'auto';
  container.style.padding = '0';
  container.style.margin = '0';

  document.body.appendChild(container);

  try {
    // Render the exact docx layout into container without gray wrapper padding
    await renderAsync(arrayBuffer, container, undefined, {
      className: 'docx',
      inWrapper: false,
      ignoreWidth: false,
      ignoreHeight: false,
      ignoreFonts: false,
      breakPages: true,
      useBase64URL: true,
      renderChanges: false,
      renderHeaders: true,
      renderFooters: true,
      renderFootnotes: true,
      renderEndnotes: true
    });

    onProgress(40, 'Memuat semua gambar & aset visual dokumen...');

    // Wait for all embedded images to load completely before capturing canvas
    const images = Array.from(container.querySelectorAll('img'));
    await Promise.all(
      images.map(
        (img) =>
          new Promise((resolve) => {
            if (img.complete) {
              resolve();
            } else {
              img.onload = () => resolve();
              img.onerror = () => resolve();
            }
          })
      )
    );

    // Wait for fonts and DOM to settle text layout and borders
    if (document.fonts && document.fonts.ready) {
      await document.fonts.ready;
    }
    await new Promise((r) => setTimeout(r, 200));

    // Target individual sections (pages) rendered by docx-preview
    const renderedPages = container.querySelectorAll('section.docx');
    const renderScale = 2; // Crisp 2x retina rendering

    let pdf = null;

    if (renderedPages && renderedPages.length > 0) {
      const totalPages = renderedPages.length;

      for (let i = 0; i < totalPages; i++) {
        const pageElem = renderedPages[i];
        const currentProgress = Math.round(45 + ((i + 1) / totalPages) * 50);
        onProgress(currentProgress, `Merender presisi halaman ${i + 1} dari ${totalPages}...`);

        pageElem.style.boxSizing = 'border-box';
        pageElem.style.margin = '0';
        pageElem.style.boxShadow = 'none';

        const canvas = await html2canvas(pageElem, {
          scale: renderScale,
          useCORS: true,
          logging: false,
          backgroundColor: '#ffffff',
          scrollX: 0,
          scrollY: 0
        });

        // Convert CSS pixels to PDF points (72 pt / 96 px = 0.75) preserving exact aspect ratio
        const pageWidthPt = (canvas.width / renderScale) * 0.75;
        const pageHeightPt = (canvas.height / renderScale) * 0.75;
        const orientation = pageWidthPt > pageHeightPt ? 'landscape' : 'portrait';

        const imgData = canvas.toDataURL('image/jpeg', 0.96);

        if (!pdf) {
          pdf = new jsPDF({
            orientation,
            unit: 'pt',
            format: [pageWidthPt, pageHeightPt],
            compress: true
          });
        } else {
          pdf.addPage([pageWidthPt, pageHeightPt], orientation);
        }

        pdf.addImage(imgData, 'JPEG', 0, 0, pageWidthPt, pageHeightPt, undefined, 'FAST');
      }
    } else {
      // Continuous slice fallback: capture full container without cutting off content
      onProgress(50, 'Merender visual penuh dokumen...');

      const a4WidthPt = 595.28;
      const a4HeightPt = 841.89;
      pdf = new jsPDF({
        orientation: 'portrait',
        unit: 'pt',
        format: 'a4',
        compress: true
      });

      const canvas = await html2canvas(container, {
        scale: renderScale,
        useCORS: true,
        logging: false,
        backgroundColor: '#ffffff'
      });

      const totalCanvasHeight = canvas.height;
      const canvasWidth = canvas.width;

      const a4PageHeightInCanvas = (canvasWidth * a4HeightPt) / a4WidthPt;
      const totalPages = Math.ceil(totalCanvasHeight / a4PageHeightInCanvas);

      for (let p = 0; p < totalPages; p++) {
        onProgress(Math.round(50 + ((p + 1) / totalPages) * 45), `Menyusun halaman ${p + 1} dari ${totalPages}...`);

        const sourceY = p * a4PageHeightInCanvas;
        const sourceHeight = Math.min(a4PageHeightInCanvas, totalCanvasHeight - sourceY);

        const pageCanvas = document.createElement('canvas');
        pageCanvas.width = canvasWidth;
        pageCanvas.height = a4PageHeightInCanvas;
        const pageCtx = pageCanvas.getContext('2d');

        pageCtx.fillStyle = '#ffffff';
        pageCtx.fillRect(0, 0, canvasWidth, a4PageHeightInCanvas);
        pageCtx.drawImage(
          canvas,
          0,
          sourceY,
          canvasWidth,
          sourceHeight,
          0,
          0,
          canvasWidth,
          sourceHeight
        );

        const pageImgData = pageCanvas.toDataURL('image/jpeg', 0.98);

        if (p > 0) {
          pdf.addPage('a4', 'portrait');
        }

        pdf.addImage(pageImgData, 'JPEG', 0, 0, a4WidthPt, a4HeightPt, undefined, 'FAST');
      }
    }

    onProgress(100, 'Konversi Word ke PDF berhasil!');
    const pdfBlob = pdf.output('blob');
    return { pdfBlob, previewText: `${docxFile.name} berhasil dikonversi utuh dan presisi.` };
  } finally {
    document.body.removeChild(container);
  }
}
