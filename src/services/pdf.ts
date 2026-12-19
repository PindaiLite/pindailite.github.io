import { PDFDocument } from 'pdf-lib';
import type { ScanPage } from '../types';

export async function createPdf(pages: ScanPage[]): Promise<Blob> {
  const pdf = await PDFDocument.create();
  for (const page of pages) {
    const bytes = await fetch(page.dataUrl).then(r => r.arrayBuffer());
    const image = await pdf.embedJpg(bytes);
    const { width, height } = image.scale(1);
    const a4 = { width: 595.28, height: 841.89 };
    const scale = Math.min(a4.width / width, a4.height / height);
    const pagePdf = pdf.addPage([a4.width, a4.height]);
    const w = width * scale;
    const h = height * scale;
    pagePdf.drawImage(image, {
      x: (a4.width - w) / 2,
      y: (a4.height - h) / 2,
      width: w,
      height: h
    });
  }
  return new Blob([await pdf.save()], { type: 'application/pdf' });
}

export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}