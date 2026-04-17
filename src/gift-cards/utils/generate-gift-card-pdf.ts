import puppeteer from 'puppeteer-core';
import QRCode from 'qrcode';

interface GiftCardRenderOptions {
  templateImage: string;
  code: string;
  amount: string;
  currencySymbol: string;
  codePosition: {
    x: number;
    y: number;
    width: number;
    height: number;
    fontSize?: number;
    fontColor?: string;
    alignment?: string;
  };
  recipientName?: string;
  notes?: string;
  expirationLabel: string;
  qrUrl?: string;
  qrPosition?: { x: number; y: number; size: number };
  disclaimer?: {
    website?: string;
    email?: string;
    phone?: string;
    noCashValue?: boolean;
  };
  adminFeeLabel?: string;
  expirationMonths?: number;
}

async function getQrDataUrl(url: string): Promise<string> {
  return QRCode.toDataURL(url, { width: 200, margin: 1 });
}

function qrOverlayHtml(
  qrDataUrl: string,
  qr: { x: number; y: number; size: number },
): string {
  return `<div style="position:absolute;left:${qr.x}%;top:${qr.y}%;width:${qr.size}%;"><img src="${qrDataUrl}" style="width:100%;display:block" /></div>`;
}

function buildHtml(opts: GiftCardRenderOptions, qrDataUrl?: string): string {
  const cp = opts.codePosition;
  const qrHtml =
    qrDataUrl && opts.qrPosition
      ? qrOverlayHtml(qrDataUrl, opts.qrPosition)
      : '';
  return `<!DOCTYPE html><html><head><meta charset="UTF-8"><style>
*{margin:0;padding:0;box-sizing:border-box}
html,body{width:800px;height:1131px;overflow:hidden;font-family:Arial,sans-serif;background:#fff}
.page{display:flex;flex-direction:column;width:800px;height:1131px}
.card-wrap{flex:1;min-height:0;display:flex;align-items:center;justify-content:center;overflow:hidden;padding:0}
.card{position:relative;max-width:100%;max-height:100%}
.card>img{display:block;max-width:800px;max-height:100%;width:auto;height:auto}
.code-overlay{position:absolute;left:${cp.x}%;top:${cp.y}%;width:${cp.width}%;height:${cp.height}%;display:flex;flex-direction:row;align-items:center;justify-content:${cp.alignment === 'left' ? 'flex-start' : cp.alignment === 'right' ? 'flex-end' : 'center'};overflow:hidden}
.code-overlay .code{font-size:${cp.fontSize || 16}px;color:${cp.fontColor || '#000'};font-weight:bold;white-space:nowrap;line-height:1.2}
.code-overlay .exp{font-size:${(cp.fontSize || 16) * 0.6}px;color:${cp.fontColor || '#000'};white-space:nowrap;line-height:1;margin-left:8px}
.details{text-align:center;padding:16px 24px;flex-shrink:0}
.details h2{font-family:monospace;font-size:24px;margin-bottom:4px;letter-spacing:2px;color:#00838f}
.details h3{font-size:20px;color:#333;margin-bottom:4px}
.details p{font-size:13px;color:#555;margin-top:4px}
.disclaimer{text-align:left;padding:12px 24px;font-size:10px;color:#666;border-top:1px solid #ddd;line-height:1.5;flex-shrink:0}
.disclaimer strong{color:#333}
.disclaimer a{color:#00838f}
.disclaimer p{margin-bottom:2px}
</style></head><body>
<div class="page">
<div class="card-wrap">
<div class="card">
<img src="${opts.templateImage}" />
<div class="code-overlay"><span class="code">${opts.code}</span><span class="exp">${opts.expirationLabel}</span></div>
${qrHtml}
</div>
</div>
<div class="details">
<h2>${opts.code}</h2>
<h3>${opts.currencySymbol}${opts.amount}</h3>
${opts.recipientName ? `<p>For: ${opts.recipientName}</p>` : ''}
${opts.notes ? `<p style="font-style:italic">&ldquo;${opts.notes}&rdquo;</p>` : ''}
</div>
<div class="disclaimer">
${opts.expirationMonths ? `<p>All vouchers are valid for ${opts.expirationMonths} months from the date of purchase.</p>` : ''}
${opts.adminFeeLabel ? `<p>Vouchers purchased online are subject to a ${opts.adminFeeLabel} Transaction Fee.</p>` : ''}
${
  opts.disclaimer?.website || opts.disclaimer?.email || opts.disclaimer?.phone
    ? `<p>To redeem a voucher, please contact us:<br/>
${opts.disclaimer?.website ? `Website: <a href="https://${opts.disclaimer.website}">${opts.disclaimer.website}</a><br/>` : ''}
${opts.disclaimer?.email ? `Email: <a href="mailto:${opts.disclaimer.email}">${opts.disclaimer.email}</a><br/>` : ''}
${opts.disclaimer?.phone ? `Phone: <a href="tel:${opts.disclaimer.phone}">${opts.disclaimer.phone}</a>` : ''}
</p>`
    : ''
}
${opts.disclaimer?.noCashValue ? '<p><strong>THIS VOUCHER DOES NOT HAVE A CASH VALUE.</strong></p>' : ''}
</div>
</div>
</body></html>`;
}

export async function generateGiftCardPdf(
  opts: GiftCardRenderOptions,
): Promise<Buffer> {
  const qrDataUrl = opts.qrUrl ? await getQrDataUrl(opts.qrUrl) : undefined;
  const browser = await puppeteer.launch({
    executablePath: '/usr/bin/google-chrome',
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-gpu'],
    headless: true,
  });
  try {
    const page = await browser.newPage();
    await page.setViewport({ width: 800, height: 600 });
    await page.setContent(buildHtml(opts, qrDataUrl), {
      waitUntil: 'networkidle0',
    });
    const pdf = await page.pdf({
      width: '800px',
      height: '1131px',
      printBackground: true,
      margin: { top: '0', right: '0', bottom: '0', left: '0' },
    });
    return Buffer.from(pdf);
  } finally {
    await browser.close();
  }
}

export async function generateGiftCardImage(
  opts: GiftCardRenderOptions,
): Promise<Buffer> {
  const qrDataUrl = opts.qrUrl ? await getQrDataUrl(opts.qrUrl) : undefined;
  const browser = await puppeteer.launch({
    executablePath: '/usr/bin/google-chrome',
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-gpu'],
    headless: true,
  });
  try {
    const page = await browser.newPage();
    await page.setViewport({ width: 800, height: 600 });
    const cp = opts.codePosition;
    const qrHtml =
      qrDataUrl && opts.qrPosition
        ? qrOverlayHtml(qrDataUrl, opts.qrPosition)
        : '';
    const cardHtml = `<!DOCTYPE html><html><head><meta charset="UTF-8"><style>
*{margin:0;padding:0;box-sizing:border-box}body{width:800px;background:#fff}
.card{position:relative;width:800px}
.card>img{width:100%;display:block}
.overlay{position:absolute;left:${cp.x}%;top:${cp.y}%;width:${cp.width}%;height:${cp.height}%;display:flex;flex-direction:row;align-items:center;justify-content:${cp.alignment === 'left' ? 'flex-start' : cp.alignment === 'right' ? 'flex-end' : 'center'};overflow:hidden}
.overlay .code{font-size:${cp.fontSize || 16}px;color:${cp.fontColor || '#000'};font-weight:bold;white-space:nowrap;line-height:1.2}
.overlay .exp{font-size:${(cp.fontSize || 16) * 0.6}px;color:${cp.fontColor || '#000'};white-space:nowrap;line-height:1;margin-left:8px}
</style></head><body><div class="card"><img src="${opts.templateImage}" /><div class="overlay"><span class="code">${opts.code}</span><span class="exp">${opts.expirationLabel}</span></div>${qrHtml}</div></body></html>`;
    await page.setContent(cardHtml, { waitUntil: 'networkidle0' });
    const card = await page.$('.card');
    const screenshot = await card!.screenshot({ type: 'png' });
    return Buffer.from(screenshot);
  } finally {
    await browser.close();
  }
}
