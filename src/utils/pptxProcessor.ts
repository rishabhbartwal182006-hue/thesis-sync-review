import JSZip from 'jszip';
import type { PageContent } from '../types';

function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function wrapText(text: string, maxChars: number): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let current = '';
  for (const w of words) {
    if ((current + ' ' + w).trim().length > maxChars) {
      if (current) lines.push(current.trim());
      current = w;
    } else {
      current = (current + ' ' + w).trim();
    }
  }
  if (current) lines.push(current.trim());
  return lines;
}

export function renderSlideSvgDataUrl(
  slideNumber: number,
  totalSlides: number,
  title: string,
  bullets: string[],
  theme: 'original' | 'polished' = 'polished'
): string {
  const isPolished = theme === 'polished';
  const bg = isPolished ? '#0f172a' : '#f8fafc';
  const cardBg = isPolished ? '#1e293b' : '#ffffff';
  const titleColor = isPolished ? '#38bdf8' : '#1e293b';
  const textColor = isPolished ? '#e2e8f0' : '#334155';
  const accentColor = isPolished ? '#10b981' : '#94a3b8';
  const badgeText = isPolished ? 'AI POLISHED SLIDE' : 'ORIGINAL DRAFT';

  const renderedLines: string[] = [];
  let yOffset = 185;

  for (const b of bullets.slice(0, 8)) {
    const wrapped = wrapText(b, 72);
    for (let idx = 0; idx < wrapped.length; idx++) {
      if (yOffset > 485) break;
      const prefix = idx === 0 ? '• ' : '  ';
      renderedLines.push(
        `<text x="90" y="${yOffset}" font-family="Segoe UI, Inter, Arial, sans-serif" font-size="18" fill="${textColor}">${escapeXml(prefix + wrapped[idx])}</text>`
      );
      yOffset += 26;
    }
    yOffset += 8;
  }

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="960" height="540" viewBox="0 0 960 540">
    <rect width="960" height="540" fill="${bg}"/>
    <rect x="36" y="32" width="888" height="476" rx="16" fill="${cardBg}" stroke="${accentColor}" stroke-width="2" stroke-opacity="0.35"/>
    <rect x="36" y="32" width="888" height="8" rx="4" fill="${accentColor}"/>
    <text x="72" y="82" font-family="Segoe UI, Inter, Arial, sans-serif" font-size="12" font-weight="700" letter-spacing="1.5" fill="${accentColor}">${badgeText} • SLIDE ${slideNumber} OF ${totalSlides}</text>
    <text x="72" y="128" font-family="Segoe UI, Inter, Arial, sans-serif" font-size="28" font-weight="700" fill="${titleColor}">${escapeXml(title.slice(0, 56))}</text>
    <line x1="72" y1="148" x2="888" y2="148" stroke="${accentColor}" stroke-opacity="0.25" stroke-width="1.5"/>
    ${renderedLines.join('\n    ')}
    <text x="72" y="492" font-family="Segoe UI, Inter, Arial, sans-serif" font-size="12" fill="${textColor}" opacity="0.5">SGRR University • RAWE &amp; AIA Defense Deck</text>
  </svg>`;

  return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
}

export async function processPptxArrayBuffer(
  arrayBuffer: ArrayBuffer,
  theme: 'original' | 'polished' = 'polished',
  onProgress?: (current: number, total: number) => void
): Promise<PageContent[]> {
  const zip = await JSZip.loadAsync(arrayBuffer);

  const slideFiles = Object.keys(zip.files)
    .filter((name) => /^ppt\/slides\/slide\d+\.xml$/.test(name))
    .sort((a, b) => {
      const numA = parseInt(a.match(/slide(\d+)\.xml/)?.[1] || '0', 10);
      const numB = parseInt(b.match(/slide(\d+)\.xml/)?.[1] || '0', 10);
      return numA - numB;
    });

  if (slideFiles.length === 0) {
    throw new Error('No slides found in this PPTX file. Please upload a valid .pptx presentation.');
  }

  const parser = new DOMParser();
  const pages: PageContent[] = [];

  for (let idx = 0; idx < slideFiles.length; idx++) {
    const slidePath = slideFiles[idx];
    const slideNum = idx + 1;
    onProgress?.(slideNum, slideFiles.length);

    const xmlText = await zip.files[slidePath].async('text');
    const xmlDoc = parser.parseFromString(xmlText, 'application/xml');

    const paragraphs: string[] = [];
    const pNodes = xmlDoc.getElementsByTagName('a:p');
    for (let i = 0; i < pNodes.length; i++) {
      const tNodes = pNodes[i].getElementsByTagName('a:t');
      let line = '';
      for (let j = 0; j < tNodes.length; j++) {
        line += tNodes[j].textContent || '';
      }
      const trimmed = line.trim();
      if (trimmed) paragraphs.push(trimmed);
    }

    const title = paragraphs[0] || `Slide ${slideNum}`;
    const body = paragraphs.slice(1);
    const fullText = paragraphs.join('\n');

    const imageUrl = renderSlideSvgDataUrl(
      slideNum,
      slideFiles.length,
      title,
      body.length > 0 ? body : ['(Visual / Media slide)'],
      theme
    );

    pages.push({
      pageNumber: slideNum,
      title,
      imageUrl,
      text: fullText || `(Slide ${slideNum} contains visual elements only)`,
    });
  }

  return pages;
}

export async function processPptxFile(
  file: File,
  onProgress?: (current: number, total: number) => void
): Promise<PageContent[]> {
  const arrayBuffer = await file.arrayBuffer();
  return processPptxArrayBuffer(arrayBuffer, 'polished', onProgress);
}
