import { Injectable } from '@nestjs/common';
import * as path from 'path';
import * as fs from 'fs';
import { DocBlock, DocPage, DocStudioData, ThemePairId } from './types';

const LOGO_PATH = path.join(process.cwd(), 'src', 'assets', 'logo.png');

const ORG = '#e8621a';
const TEAL = '#1a5c78';
const INK = '#0e1a24';
const INK2 = '#0d3040';
const PAPER = '#f5efe6';
const GREY = '#5a6670';
const LIGHT_ROW = '#faf9f7';

interface ThemeStyle {
  bandColor: string | [string, string]; // solid hex, or [from, to] for a gradient
  textColor: string;
  accentColor: string;
}

const THEMES: Record<ThemePairId, ThemeStyle> = {
  'dark-slash': { bandColor: INK, textColor: '#ffffff', accentColor: ORG },
  'teal-gradient': { bandColor: [TEAL, INK], textColor: '#ffffff', accentColor: ORG },
  'cream-soft': { bandColor: PAPER, textColor: INK, accentColor: ORG },
  'minimal-line': { bandColor: '#ffffff', textColor: INK, accentColor: ORG },
  'bold-stripe': { bandColor: INK, textColor: '#ffffff', accentColor: ORG },
  'radar-ring': { bandColor: '#0a1420', textColor: '#ffffff', accentColor: ORG },
  'blueprint-grid': { bandColor: '#0a1420', textColor: '#ffffff', accentColor: TEAL },
  'serif-elegance': { bandColor: INK2, textColor: '#ffffff', accentColor: ORG },
};

const MARGIN = 46;
const HEADER_H = 120;
const SIMPLE_BAR_H = 34;
const FOOTER_H = 60;

function dataUrlToBuffer(src: string): Buffer | null {
  if (!src) return null;
  const match = /^data:image\/\w+;base64,(.+)$/.exec(src);
  if (!match) return null;
  try {
    return Buffer.from(match[1], 'base64');
  } catch {
    return null;
  }
}

@Injectable()
export class DocumentRendererService {
  async renderToPdfBuffer(data: DocStudioData): Promise<Buffer> {
    const PDFDocument = require('pdfkit');
    const doc = new PDFDocument({ margin: 0, size: 'A4', bufferPages: true });
    const chunks: Buffer[] = [];
    doc.on('data', (chunk: Buffer) => chunks.push(chunk));

    const pages: DocPage[] =
      data?.pages?.length ? data.pages : [{ name: 'Page 1', pairId: 'dark-slash', blocks: [] }];
    const total = pages.length;

    pages.forEach((page, idx) => {
      if (idx > 0) doc.addPage();
      this.renderPage(doc, page, idx === 0, idx === total - 1, idx + 1, total);
    });

    doc.end();
    return new Promise<Buffer>((resolve, reject) => {
      doc.on('end', () => resolve(Buffer.concat(chunks)));
      doc.on('error', reject);
    });
  }

  private renderPage(doc: any, page: DocPage, isFirst: boolean, isLast: boolean, pageNum: number, total: number) {
    const theme = THEMES[page.pairId] || THEMES['dark-slash'];
    this.currentPairId = page.pairId || 'dark-slash';

    if (isFirst) this.drawFullHeader(doc, page, theme);
    else this.drawSimpleBar(doc, theme, pageNum, total, 'header');

    doc.x = MARGIN;
    doc.y = (isFirst ? HEADER_H : SIMPLE_BAR_H) + 26;

    const bodyBottomLimit = doc.page.height - FOOTER_H - 16;
    (page.blocks || []).forEach((block) => {
      this.ensureSpace(doc, 26, bodyBottomLimit);
      this.drawBlock(doc, block);
    });

    if (isLast) this.drawFullFooter(doc, theme);
    else this.drawSimpleBar(doc, theme, pageNum, total, 'footer');
  }

  private ensureSpace(doc: any, needed: number, limit: number) {
    if (doc.y + needed > limit) {
      doc.addPage();
      doc.x = MARGIN;
      doc.y = 40;
    }
  }

  private fillBand(doc: any, x: number, y: number, w: number, h: number, color: string | [string, string]) {
    if (Array.isArray(color)) {
      const grad = doc.linearGradient(x, y, x + w, y + h);
      grad.stop(0, color[0]).stop(1, color[1]);
      doc.rect(x, y, w, h).fill(grad);
    } else {
      doc.rect(x, y, w, h).fill(color);
    }
  }

  // ─── Header / Footer ──────────────────────────────────────────────────
  private drawFullHeader(doc: any, page: DocPage, theme: ThemeStyle) {
    const W = doc.page.width;
    this.fillBand(doc, 0, 0, W, HEADER_H, theme.bandColor);

    // diagonal accent slash (skip for the plain minimal-line / cream-soft themes)
    if (!['minimal-line', 'cream-soft'].includes(this.currentPairId)) {
      doc.save();
      doc.polygon([W * 0.72, 0], [W * 0.82, 0], [W * 0.6, HEADER_H], [W * 0.5, HEADER_H])
        .fill(theme.accentColor);
      doc.restore();
    }

    // circular logo badge — the real AbyTech Hub mark
    const badgeCx = MARGIN + 22; const badgeCy = 40;
    if (fs.existsSync(LOGO_PATH)) {
      doc.save();
      doc.circle(badgeCx, badgeCy, 22).fill('#ffffff');
      doc.circle(badgeCx, badgeCy, 20).clip();
      doc.image(LOGO_PATH, badgeCx - 20, badgeCy - 20, { width: 40, height: 40 });
      doc.restore();
    } else {
      doc.circle(badgeCx, badgeCy, 22).fillAndStroke('#ffffff', theme.textColor === '#ffffff' ? '#ffffff' : theme.accentColor);
      doc.fontSize(14).font('Helvetica-Bold').fillColor(TEAL).text('A', badgeCx - 10, badgeCy - 7, { width: 10, align: 'center' });
      doc.fillColor(ORG).text('T', badgeCx + 1, badgeCy - 7, { width: 10, align: 'center' });
    }

    // wordmark + tagline
    doc.fillColor(theme.textColor).fontSize(15).font('Helvetica-Bold')
      .text('ABYTECH HUB', badgeCx + 32, badgeCy - 14);
    doc.fontSize(8).font('Helvetica').fillColor(theme.textColor === '#ffffff' ? '#c8cdd3' : GREY)
      .text('TECHNOLOGY · INNOVATION', badgeCx + 32, badgeCy + 4);

    // contact chip (top right)
    const chipW = 160; const chipH = 46; const chipX = W - MARGIN - chipW; const chipY = 14;
    doc.roundedRect(chipX, chipY, chipW, chipH, 4)
      .fillOpacity(theme.textColor === '#ffffff' ? 0.08 : 0.04)
      .fill(theme.textColor === '#ffffff' ? '#ffffff' : INK);
    doc.fillOpacity(1);
    doc.fontSize(8).font('Helvetica').fillColor(theme.textColor)
      .text('Kigali, Rwanda', chipX + 10, chipY + 8, { width: chipW - 20, align: 'right' })
      .text('info@abytechhub.com', chipX + 10, chipY + 20, { width: chipW - 20, align: 'right' })
      .text('+250 792 888 980', chipX + 10, chipY + 32, { width: chipW - 20, align: 'right' });

    // big title
    const title = (page.title || 'DOCUMENT').toUpperCase();
    doc.fillColor(theme.textColor).fontSize(30).font('Helvetica-Bold')
      .text(title, MARGIN, HEADER_H - 38, { width: W - MARGIN * 2 });

    doc.fillColor('#000000').fillOpacity(1);
  }

  private drawFullFooter(doc: any, theme: ThemeStyle) {
    const W = doc.page.width; const H = doc.page.height;
    this.fillBand(doc, 0, H - FOOTER_H, W, FOOTER_H, theme.bandColor);
    doc.fillColor(theme.textColor).fontSize(14).font('Helvetica-Bold')
      .text('THANK YOU', MARGIN, H - FOOTER_H + 20);
    doc.fontSize(8).font('Helvetica').fillColor(theme.textColor === '#ffffff' ? '#c8cdd3' : GREY)
      .text('abytechhub.com  ·  info@abytechhub.com  ·  +250 792 888 980', MARGIN, H - FOOTER_H + 24, {
        width: W - MARGIN * 2, align: 'right',
      });
    doc.fillColor('#000000').fillOpacity(1);
  }

  private drawSimpleBar(doc: any, theme: ThemeStyle, num: number, total: number, kind: 'header' | 'footer') {
    const W = doc.page.width; const H = doc.page.height;
    const y = kind === 'header' ? 0 : H - SIMPLE_BAR_H;
    this.fillBand(doc, 0, y, W, SIMPLE_BAR_H, theme.bandColor);
    doc.fontSize(8).font('Helvetica-Bold').fillColor(theme.textColor)
      .text('ABYTECH HUB', MARGIN, y + 12);
    doc.text(`Page ${num} of ${total}`, MARGIN, y + 12, { width: W - MARGIN * 2, align: 'right' });
    doc.fillColor('#000000').fillOpacity(1);
    return SIMPLE_BAR_H;
  }

  // Tracks the current page's pairId while drawing, purely so drawFullHeader
  // can decide whether to draw the diagonal accent slash.
  private currentPairId: ThemePairId = 'dark-slash';

  // ─── Blocks ────────────────────────────────────────────────────────────
  private drawBlock(doc: any, block: DocBlock) {
    const W = doc.page.width - MARGIN * 2;
    switch (block.type) {
      case 'heading':
        doc.fontSize(20).font('Helvetica-Bold').fillColor(INK).text(block.text || '', MARGIN, doc.y, { width: W });
        doc.moveDown(0.6);
        return;
      case 'paragraph':
        doc.fontSize(11).font('Helvetica').fillColor('#222222').text(block.text || '', MARGIN, doc.y, { width: W, lineGap: 3 });
        doc.moveDown(0.8);
        return;
      case 'divider':
        doc.moveTo(MARGIN, doc.y).lineTo(MARGIN + W, doc.y).strokeColor('#e3e3e3').stroke();
        doc.moveDown(0.8);
        return;
      case 'callout': {
        const text = this.stripHtml(block.html || '');
        const boxY = doc.y;
        const h = Math.max(36, doc.heightOfString(text, { width: W - 24, fontSize: 10 }) + 20);
        doc.rect(MARGIN, boxY, 4, h).fill(ORG);
        doc.rect(MARGIN + 4, boxY, W - 4, h).fillOpacity(0.08).fill(ORG);
        doc.fillOpacity(1).fontSize(10).font('Helvetica').fillColor('#7a3a10')
          .text(text, MARGIN + 16, boxY + 10, { width: W - 32 });
        doc.y = boxY + h + 12;
        return;
      }
      case 'twocol': {
        const colW = (W - 24) / 2;
        const startY = doc.y;
        this.drawEyebrow(doc, block.leftEyebrow, MARGIN, startY, colW);
        doc.fontSize(12).font('Helvetica-Bold').fillColor(INK).text(block.leftName || '', MARGIN, startY + 16, { width: colW });
        doc.fontSize(9).font('Helvetica').fillColor(GREY).text(this.stripHtml(block.leftDetail || ''), MARGIN, doc.y + 2, { width: colW });
        const leftBottom = doc.y;

        const rightX = MARGIN + colW + 24;
        doc.y = startY;
        this.drawEyebrow(doc, block.rightEyebrow, rightX, startY, colW, true);
        doc.fontSize(12).font('Helvetica-Bold').fillColor(INK).text(block.rightName || '', rightX, startY + 16, { width: colW, align: 'right' });
        doc.fontSize(9).font('Helvetica').fillColor(GREY).text(this.stripHtml(block.rightDetail || ''), rightX, doc.y + 2, { width: colW, align: 'right' });

        doc.y = Math.max(leftBottom, doc.y) + 16;
        return;
      }
      case 'table':
        this.drawTable(doc, block.headers || [], block.rows || []);
        return;
      case 'totals': {
        const boxW = 220;
        const x = MARGIN + W - boxW;
        let y = doc.y;
        (block.lines || []).forEach((line) => {
          doc.fontSize(10).font('Helvetica').fillColor(GREY)
            .text(line.k, x, y, { width: boxW * 0.6 })
            .text(line.v, x, y, { width: boxW, align: 'right' });
          y += 16;
        });
        y += 4;
        doc.rect(x, y, boxW, 30).fill(INK);
        doc.fontSize(9).font('Helvetica-Bold').fillColor('#ffffff')
          .text((block.grandLabel || 'TOTAL').toUpperCase(), x + 12, y + 10, { width: boxW * 0.5 });
        doc.fontSize(13).font('Helvetica-Bold').fillColor(ORG)
          .text(block.grandAmount || '', x, y + 8, { width: boxW - 12, align: 'right' });
        doc.y = y + 42;
        return;
      }
      case 'image': {
        const buf = dataUrlToBuffer(block.src);
        if (buf) {
          const w = Math.min(block.widthPx || 260, W);
          const h = block.heightPx;
          try {
            if (h) {
              doc.image(buf, MARGIN, doc.y, { width: w, height: h });
              doc.y += h;
            } else {
              doc.image(buf, MARGIN, doc.y, { width: w });
              doc.y += w * 0.6; // approximate — pdfkit auto-scales height by aspect ratio internally
            }
          } catch {
            /* skip unreadable image data rather than failing the whole PDF */
          }
        }
        doc.moveDown(0.6);
        return;
      }
      case 'signoff': {
        const colW = (W - 24) / 2;
        const startY = doc.y;
        this.drawSignature(doc, block.left, MARGIN, startY, colW);
        this.drawSignature(doc, block.right, MARGIN + colW + 24, startY, colW);
        doc.y = startY + 64;
        return;
      }
      case 'certbody': {
        doc.fontSize(9).font('Helvetica-Bold').fillColor(ORG)
          .text((block.eyebrow || '').toUpperCase(), MARGIN, doc.y, { width: W, align: 'center', characterSpacing: 1.5 });
        doc.moveDown(0.4);
        doc.fontSize(26).font('Helvetica-Bold').fillColor(INK)
          .text(block.name || '', MARGIN, doc.y, { width: W, align: 'center' });
        doc.moveDown(0.4);
        doc.fontSize(11).font('Helvetica').fillColor('#444444')
          .text(block.desc || '', MARGIN + W * 0.1, doc.y, { width: W * 0.8, align: 'center' });
        doc.moveDown(0.8);
        return;
      }
      case 'list':
      case 'checklist': {
        const bullet = block.type === 'checklist' ? '☐' : (('ordered' in block && block.ordered) ? null : '•');
        (block.items || []).forEach((item, i) => {
          const prefix = bullet ?? `${i + 1}.`;
          doc.fontSize(10.5).font('Helvetica').fillColor('#222222')
            .text(`${prefix}  ${item}`, MARGIN + 6, doc.y, { width: W - 6 });
          doc.moveDown(0.15);
        });
        doc.moveDown(0.5);
        return;
      }
      case 'quote':
        doc.rect(MARGIN, doc.y, 3, doc.heightOfString(block.text || '', { width: W - 20, fontSize: 11 }) + 12).fill(ORG);
        doc.fontSize(11).font('Helvetica-Oblique').fillColor('#444444')
          .text(block.text || '', MARGIN + 16, doc.y, { width: W - 16 });
        doc.moveDown(0.8);
        return;
      case 'spacer':
        doc.moveDown(1.2);
        return;
      default:
        return;
    }
  }

  private drawEyebrow(doc: any, text: string, x: number, y: number, w: number, right = false) {
    doc.fontSize(8).font('Helvetica-Bold').fillColor(ORG)
      .text((text || '').toUpperCase(), x, y, { width: w, align: right ? 'right' : 'left', characterSpacing: 1 });
  }

  private drawSignature(doc: any, sig: { name: string; caption: string; imageSrc?: string }, x: number, y: number, w: number) {
    const buf = sig.imageSrc ? dataUrlToBuffer(sig.imageSrc) : null;
    if (buf) {
      try { doc.image(buf, x, y, { width: Math.min(140, w), height: 40, fit: [Math.min(140, w), 40] }); } catch { /* ignore */ }
      y += 46;
    } else {
      doc.fontSize(13).font('Helvetica-Oblique').fillColor(INK).text(sig.name || '', x, y, { width: w });
      y = doc.y + 4;
    }
    doc.moveTo(x, y).lineTo(x + w, y).strokeColor('#cccccc').stroke();
    doc.fontSize(8).font('Helvetica').fillColor(GREY).text(sig.caption || '', x, y + 4, { width: w });
  }

  private drawTable(doc: any, headers: string[], rows: string[][]) {
    const W = doc.page.width - MARGIN * 2;
    const colW = W / Math.max(headers.length, 1);
    let y = doc.y;
    const rowH = 20;

    doc.rect(MARGIN, y, W, rowH).fill(INK);
    headers.forEach((h, i) => {
      doc.fontSize(8).font('Helvetica-Bold').fillColor('#ffffff')
        .text(h.toUpperCase(), MARGIN + i * colW + 6, y + 6, { width: colW - 12 });
    });
    y += rowH;

    rows.forEach((row, ri) => {
      if (y + rowH > doc.page.height - FOOTER_H - 16) {
        doc.addPage();
        y = 40;
      }
      doc.rect(MARGIN, y, W, rowH).fill(ri % 2 === 0 ? '#ffffff' : LIGHT_ROW);
      row.forEach((cell, ci) => {
        doc.fontSize(9).font('Helvetica').fillColor('#222222')
          .text(String(cell ?? ''), MARGIN + ci * colW + 6, y + 6, { width: colW - 12, ellipsis: true });
      });
      y += rowH;
    });

    doc.y = y + 12;
  }

  private stripHtml(html: string): string {
    return (html || '').replace(/<[^>]*>/g, '');
  }
}
