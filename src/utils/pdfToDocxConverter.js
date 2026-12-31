import * as pdfjsLib from 'pdfjs-dist';
import {
  Document,
  Packer,
  Paragraph,
  TextRun,
  AlignmentType,
  Table,
  TableRow,
  TableCell,
  WidthType,
  BorderStyle,
  ImageRun,
  TabStopType
} from 'docx';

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

const NO_BORDER = { style: BorderStyle.NONE, size: 0, color: 'auto' };
const NO_BORDERS = {
  top: NO_BORDER,
  bottom: NO_BORDER,
  left: NO_BORDER,
  right: NO_BORDER
};

/**
 * Editable High-Precision PDF to Word (.docx) Converter
 * Extracts real editable text, font sizes, bold/italic weights, alignments,
 * multi-column splits, and paragraph spacing into native Word elements.
 *
 * @param {File} pdfFile - PDF file object
 * @param {Function} onProgress - Progress callback (percent, text)
 */
export async function convertPdfToDocx(pdfFile, onProgress = () => {}) {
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

  onProgress(20, `Mengekstrak teks & tata letak ${numPages} halaman PDF...`);

  const sections = [];

  for (let pageNum = 1; pageNum <= numPages; pageNum++) {
    const progress = Math.round(20 + (pageNum / numPages) * 65);
    onProgress(progress, `Memproses halaman ${pageNum} dari ${numPages}...`);

    const page = await pdfDoc.getPage(pageNum);
    const viewport = page.getViewport({ scale: 1.0 });
    const pageWidth = viewport.width;
    const pageHeight = viewport.height;

    const textContent = await page.getTextContent();
    const lineBuckets = [];

    textContent.items.forEach((item) => {
      if (!item.str || item.str.length === 0) return;
      // Skip pure whitespace-only items that have zero width
      if (item.str.trim() === '' && (item.width || 0) === 0) return;

      const x = item.transform[4];
      const y = item.transform[5];
      const fontSize = Math.max(8, Math.round(Math.hypot(item.transform[0], item.transform[1])));
      const styleObj = textContent.styles?.[item.fontName];
      let fontObj = null;
      try {
        fontObj = page.commonObjs.get(item.fontName);
      } catch {
        fontObj = null;
      }
      const fontName = `${item.fontName || ''} ${fontObj?.name || ''} ${styleObj?.fontFamily || ''}`.toLowerCase();
      const isBold =
        Boolean(fontObj?.bold) ||
        /bold|black|heavy|700|800|900|semibold|demi|medi|\bbd\b/.test(fontName);
      const isItalic =
        Boolean(fontObj?.italic) ||
        /italic|oblique|slant|\bit\b/.test(fontName);

      let bucket = lineBuckets.find((b) => Math.abs(b.y - y) <= 3);
      if (!bucket) {
        bucket = { y, items: [] };
        lineBuckets.push(bucket);
      }

      bucket.items.push({
        text: item.str,
        x,
        y,
        fontSize,
        isBold,
        isItalic,
        width: item.width || 0
      });
    });

    // Sort lines from top of page to bottom
    lineBuckets.sort((a, b) => b.y - a.y);

    // Estimate natural left/right/top margins from content coordinates
    const allX = lineBuckets.flatMap((b) => b.items.map((it) => it.x));
    const baseLeftPt = allX.length > 0 ? Math.max(24, Math.min(...allX)) : 36;
    const marginLeftTwips = Math.round(baseLeftPt * 20);
    const topY = lineBuckets.length > 0 ? lineBuckets[0].y : pageHeight - 36;
    const marginTopTwips = Math.max(360, Math.min(720, Math.round((pageHeight - topY) * 20)));

    // Render page once to an offscreen canvas so pdf.js decodes and populates page.objs (logos, signatures, footer images)
    const dummyCanvas = document.createElement('canvas');
    dummyCanvas.width = Math.round(pageWidth);
    dummyCanvas.height = Math.round(pageHeight);
    await page.render({
      canvasContext: dummyCanvas.getContext('2d'),
      viewport
    }).promise;

    // Extract embedded images (logos, signatures/TTD, etc.) with their Y positions
    const extractedImages = await extractPageImages(page);

    // Merge text lines and images in top-to-bottom order
    const elements = [
      ...lineBuckets.map((b) => ({ type: 'line', y: b.y, data: b })),
      ...extractedImages.map((img) => ({ type: 'image', y: img.y, data: img }))
    ].sort((a, b) => b.y - a.y);

    const pageChildren = [];
    let prevY = null;

    elements.forEach((el) => {
      if (el.type === 'image') {
        const img = el.data;
        const gapY = prevY !== null ? Math.max(0, prevY - img.y) : 0;
        prevY = img.y;
        const spaceBefore = gapY > 18 ? Math.min(180, Math.round((gapY - 12) * 10)) : 20;

        let imgAlign = AlignmentType.LEFT;
        if (img.x > pageWidth * 0.55) {
          imgAlign = AlignmentType.RIGHT;
        } else if (Math.abs(img.x + img.width / 2 - pageWidth / 2) < 50) {
          imgAlign = AlignmentType.CENTER;
        }

        pageChildren.push(
          new Paragraph({
            alignment: imgAlign,
            spacing: { before: spaceBefore, after: 80 },
            children: [
              new ImageRun({
                data: img.bytes,
                transformation: {
                  width: Math.max(24, Math.round(img.width * (96 / 72))),
                  height: Math.max(24, Math.round(img.height * (96 / 72)))
                },
                type: 'png'
              })
            ]
          })
        );
        return;
      }

      const bucket = el.data;
      bucket.items.sort((a, b) => a.x - b.x);
      const items = bucket.items.filter((it) => it.text.trim() !== '' || it.width > 2);
      if (items.length === 0) return;

      const firstItem = items[0];
      const lastItem = items[items.length - 1];

      // Calculate vertical gap from previous line to detect Enter / blank lines
      const avgFontSize = items.reduce((sum, it) => sum + it.fontSize, 0) / items.length;
      const gapY = prevY !== null ? Math.max(0, prevY - bucket.y) : 0;
      const hasBlankLine = prevY !== null && gapY > avgFontSize * 1.75;
      prevY = bucket.y;

      if (hasBlankLine) {
        pageChildren.push(
          new Paragraph({
            children: [new TextRun('')],
            spacing: { before: 0, after: 0 }
          })
        );
      }
      const spaceBefore = 0;

      // Detect if there is a large horizontal gap between items (two-column split)
      let splitIndex = -1;
      let maxGap = 0;
      for (let i = 0; i < items.length - 1; i++) {
        const curEnd = items[i].x + items[i].width;
        const nextStart = items[i + 1].x;
        const gap = nextStart - curEnd;
        if (gap > maxGap) {
          maxGap = gap;
          splitIndex = i + 1;
        }
      }

      const isTwoColumnSplit = splitIndex > 0 && maxGap > pageWidth * 0.22;

      if (isTwoColumnSplit) {
        const leftRuns = buildRuns(items.slice(0, splitIndex));
        const rightRuns = buildRuns(items.slice(splitIndex));

        pageChildren.push(
          new Table({
            width: { size: 100, type: WidthType.PERCENTAGE },
            borders: NO_BORDERS,
            rows: [
              new TableRow({
                children: [
                  new TableCell({
                    width: { size: 65, type: WidthType.PERCENTAGE },
                    borders: NO_BORDERS,
                    children: [
                      new Paragraph({
                        children: leftRuns,
                        spacing: { before: spaceBefore, after: 20 }
                      })
                    ]
                  }),
                  new TableCell({
                    width: { size: 35, type: WidthType.PERCENTAGE },
                    borders: NO_BORDERS,
                    children: [
                      new Paragraph({
                        children: rightRuns,
                        alignment: AlignmentType.RIGHT,
                        spacing: { before: spaceBefore, after: 20 }
                      })
                    ]
                  })
                ]
              })
            ]
          })
        );
        return;
      }

      // Detect alignment (Center, Right, or Left)
      const minX = firstItem.x;
      const maxX = lastItem.x + lastItem.width;
      const lineWidth = maxX - minX;
      const centerPos = minX + lineWidth / 2;

      let alignment = AlignmentType.LEFT;
      if (Math.abs(centerPos - pageWidth / 2) < 15 && lineWidth < pageWidth * 0.6) {
        alignment = AlignmentType.CENTER;
      } else if (minX > pageWidth * 0.55 && maxX > pageWidth * 0.8) {
        alignment = AlignmentType.RIGHT;
      }

      const { runs, tabStops } = buildRunsWithTabs(items, baseLeftPt);
      const indentLeftTwips =
        alignment === AlignmentType.LEFT && minX - baseLeftPt > 10
          ? Math.round((minX - baseLeftPt) * 20)
          : 0;

      pageChildren.push(
        new Paragraph({
          children: runs,
          alignment,
          tabStops: alignment === AlignmentType.LEFT && tabStops.length > 0 ? tabStops : undefined,
          indent: indentLeftTwips > 0 ? { left: indentLeftTwips } : undefined,
          spacing: { before: spaceBefore, after: 20 }
        })
      );
    });

    // Fallback if page has no extractable text
    if (pageChildren.length === 0) {
      pageChildren.push(new Paragraph({ children: [new TextRun('')] }));
    }

    sections.push({
      properties: {
        page: {
          size: {
            width: Math.round(pageWidth * 20),
            height: Math.round(pageHeight * 20)
          },
          margin: {
            top: marginTopTwips,
            right: marginLeftTwips,
            bottom: 240,
            left: marginLeftTwips
          }
        }
      },
      children: pageChildren
    });
  }

  onProgress(90, 'Menyusun dokumen Word (.docx) yang dapat diedit...');

  const doc = new Document({
    sections
  });

  const docxBlob = await Packer.toBlob(doc);
  onProgress(100, 'Konversi PDF ke Word selesai!');
  return docxBlob;
}

/**
 * Build TextRun array with exact Word TabStops when there is a large horizontal gap (e.g. aligned colons ':')
 */
function buildRunsWithTabs(items, baseLeftPt) {
  const runs = [];
  const tabStops = [];

  for (let i = 0; i < items.length; i++) {
    const it = items[i];
    let text = it.text;
    let addTab = false;

    if (i < items.length - 1) {
      const next = items[i + 1];
      const gap = next.x - (it.x + it.width);
      if (gap > 12) {
        addTab = true;
        const tabPosTwips = Math.max(360, Math.round((next.x - baseLeftPt) * 20));
        tabStops.push({ type: TabStopType.LEFT, position: tabPosTwips });
      } else if (gap > 2 && !text.endsWith(' ') && !next.text.startsWith(' ')) {
        text += ' ';
      }
    }

    runs.push(
      new TextRun({
        text: addTab ? text + '\t' : text,
        bold: it.isBold,
        italics: it.isItalic,
        size: Math.max(16, it.fontSize * 2)
      })
    );
  }

  return { runs, tabStops };
}

/**
 * Build TextRun array preserving inline spacing, bold, italic, and font size
 */
function buildRuns(items) {
  const runs = [];
  for (let i = 0; i < items.length; i++) {
    const it = items[i];
    let text = it.text;

    // Add a space between adjacent items if there's a horizontal gap
    if (i < items.length - 1) {
      const next = items[i + 1];
      const gap = next.x - (it.x + it.width);
      if (gap > 2 && !text.endsWith(' ') && !next.text.startsWith(' ')) {
        text += ' ';
      }
    }

    runs.push(
      new TextRun({
        text,
        bold: it.isBold,
        italics: it.isItalic,
        size: Math.max(16, it.fontSize * 2)
      })
    );
  }
  return runs;
}

/**
 * Extract embedded images (logos, signatures, stamps) from a PDF page
 * along with their approximate (x, y, width, height) in PDF points.
 */
async function extractPageImages(page) {
  const images = [];
  try {
    const opList = await page.getOperatorList();
    const OPS = pdfjsLib.OPS;
    const ctmStack = [];
    let ctm = [1, 0, 0, 1, 0, 0];

    const multiply = (m1, m2) => [
      m1[0] * m2[0] + m1[2] * m2[1],
      m1[1] * m2[0] + m1[3] * m2[1],
      m1[0] * m2[2] + m1[2] * m2[3],
      m1[1] * m2[2] + m1[3] * m2[3],
      m1[0] * m2[4] + m1[2] * m2[5] + m1[4],
      m1[1] * m2[4] + m1[3] * m2[5] + m1[5]
    ];

    for (let i = 0; i < opList.fnArray.length; i++) {
      const fn = opList.fnArray[i];
      const args = opList.argsArray[i];

      if (fn === OPS.save) {
        ctmStack.push([...ctm]);
      } else if (fn === OPS.restore) {
        if (ctmStack.length > 0) ctm = ctmStack.pop();
      } else if (fn === OPS.transform) {
        ctm = multiply(ctm, args);
      } else if (fn === OPS.paintImageXObject || fn === OPS.paintInlineImageXObject) {
        let imgObj = null;
        if (fn === OPS.paintImageXObject) {
          const name = args[0];
          imgObj = page.objs.has(name)
            ? page.objs.get(name)
            : page.commonObjs.has(name)
              ? page.commonObjs.get(name)
              : null;
        } else {
          imgObj = args[0];
        }

        if (!imgObj || !imgObj.width || !imgObj.height) continue;

        const widthPt = Math.hypot(ctm[0], ctm[1]);
        const heightPt = Math.hypot(ctm[2], ctm[3]);
        // Skip tiny 1px spacer/artifact images
        if (widthPt < 8 || heightPt < 8) continue;

        const x = ctm[4];
        const y = ctm[5] + heightPt; // top Y in PDF coordinates

        const bytes = await imageObjToPngBytes(imgObj);
        if (bytes) {
          images.push({ x, y, width: widthPt, height: heightPt, bytes });
        }
      }
    }
  } catch (err) {
    console.warn('Image extraction warning:', err);
  }
  return images;
}

async function imageObjToPngBytes(imgObj) {
  const canvas = document.createElement('canvas');
  canvas.width = imgObj.width;
  canvas.height = imgObj.height;
  const ctx = canvas.getContext('2d');

  if (imgObj.bitmap) {
    ctx.drawImage(imgObj.bitmap, 0, 0);
  } else if (imgObj.data) {
    const imgData = ctx.createImageData(imgObj.width, imgObj.height);
    const data = imgObj.data;
    const dest = imgData.data;

    if (data.length === imgObj.width * imgObj.height * 4) {
      dest.set(data);
    } else if (data.length === imgObj.width * imgObj.height * 3) {
      for (let s = 0, d = 0; s < data.length; s += 3, d += 4) {
        dest[d] = data[s];
        dest[d + 1] = data[s + 1];
        dest[d + 2] = data[s + 2];
        dest[d + 3] = 255;
      }
    } else {
      return null;
    }
    ctx.putImageData(imgData, 0, 0);
  } else {
    return null;
  }

  const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
  if (!blob) return null;
  return new Uint8Array(await blob.arrayBuffer());
}
