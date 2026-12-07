import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import type { PageContent } from '../types';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

export async function processPdfFile(
  file: File,
  onProgress?: (current: number, total: number) => void
): Promise<PageContent[]> {
  const arrayBuffer = await file.arrayBuffer();
  const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
  const totalPages = pdf.numPages;
  const pages: PageContent[] = [];

  for (let i = 1; i <= totalPages; i++) {
    onProgress?.(i, totalPages);
    const page = await pdf.getPage(i);
    const viewport = page.getViewport({ scale: 1.5 });

    const canvas = document.createElement('canvas');
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Could not create canvas context');

    canvas.width = viewport.width;
    canvas.height = viewport.height;

    await page.render({ canvasContext: context, viewport }).promise;
    const imageUrl = canvas.toDataURL('image/jpeg', 0.88);

    const textContent = await page.getTextContent();
    const strings = textContent.items
      .map((item) => ('str' in item ? item.str : ''))
      .filter(Boolean);
    const text = strings.join(' ').replace(/\s+/g, ' ').trim();

    const firstLine = strings.slice(0, 8).join(' ').trim();
    const title = firstLine ? firstLine.slice(0, 60) : `Page ${i}`;

    pages.push({
      pageNumber: i,
      title,
      imageUrl,
      text: text || `(No extractable text on page ${i} — scanned or image page)`,
    });
  }

  return pages;
}
