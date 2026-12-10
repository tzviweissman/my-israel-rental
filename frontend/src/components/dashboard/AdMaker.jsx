/**
 * The ad maker (Tzvi, 29 Oct 2026): a ready-to-post advert for a listing or
 * a business, in three shapes (square post, feed post, status/story) and
 * eleven designs, all shown at once as small previews, with the owner's own
 * short link and its QR code on it. The six that stand out (colour block,
 * big words, grid, side by side, sticky note, question) came from studying
 * 1 Nov 2026; the rules every design follows are in docs/static-ad-rules.md.
 *
 * The picture is drawn here, in the browser, from the owner's own photos:
 * no image is generated, so an ad never shows a place or a product that is
 * not theirs. Every photo is drawn whole at its own shape, never cropped;
 * the layout gives the text whatever room the photo leaves. The words come
 * from POST /ads/make (about a cent a call) and stay editable, because the
 * owner is the one posting them.
 *
 * The link is the target's short link (routes/short_links.py), the same one
 * as the owner's QR code, so visits from an ad show up in its scan count.
 */
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal, flushSync } from 'react-dom';
import { useTranslation } from 'react-i18next';
import { QRCodeCanvas } from 'qrcode.react';
import { sharpCanvas, bestPhoto } from '../../utils/sharpCanvas';
import { adVideo } from '../../utils/adVideo';
import BackgroundGallery from './BackgroundGallery';
import axios from 'axios';
import { toast } from 'sonner';
import { ChevronDown, Copy, Download, ExternalLink, Film, Layers, Loader2, Minus, Plus, Printer, RefreshCw, Save, Share2, Undo2, X } from 'lucide-react';
import { regularShown, holidayShown, formatShownPrice, priceSymbol } from '../../utils/listingPrice';
import { areaLabel } from '../../utils/areaNames';
// the logo reads on the ad (A4.6): its letters 30px tall, or the owner is told (utils/logoWordmark.js)
import { logoLetterShare, logoReads, LOGO_LETTER_PX } from '../../utils/logoWordmark';

const SITE = 'https://myisraelrental.com';
const FORMATS = { square: [1080, 1080], feed: [1080, 1350], story: [1080, 1920] };
// A story's words start this far down: below the account name drawn over its top in Status (220px, rule A8.4), and
// inside the rows a WhatsApp chat shows before anyone taps (250 to 1670, rule A8.10; Tzvi 26 Nov 2026: "do all 4",
// after check-ad-designs found the name and logo cut in 111 story designs at 220).
const STORY_TOP = 256;
const INK = '#111827';
const MUTED = '#666666';
const ACCENT = '#167AB8';
const NONE = []; // one empty list, so effects that depend on it do not rerun forever

const loadImage = (src) => new Promise((resolve) => {
  const img = new Image();
  img.crossOrigin = 'anonymous';
  img.onload = () => resolve(img);
  img.onerror = () => resolve(null);
  img.src = bestPhoto(src);
});

// Word-wrapped lines, the last one shortened with "…" if it does not fit. (wrapLines is the same, for drawShoot,
// where `wrap` names the wrapped word's box.)
const wrapLines = (...args) => wrap(...args);
function wrap(ctx, text, width, maxLines) {
  const words = (text || '').split(/\s+/).filter(Boolean);
  const lines = [];
  let line = '';
  for (const w of words) {
    const next = line ? `${line} ${w}` : w;
    if (ctx.measureText(next).width <= width || !line) line = next;
    else { lines.push(line); line = w; }
  }
  if (line) lines.push(line);
  if (lines.length > maxLines) {
    lines.length = maxLines;
    let last = `${lines[maxLines - 1]}…`;
    while (last.length > 2 && ctx.measureText(last).width > width) last = `${last.slice(0, -2)}…`;
    lines[maxLines - 1] = last;
  }
  return lines;
}

// A photo whole inside a box: the largest size that fits, centred.
const fitIn = (img, w, h) => {
  const s = Math.min(w / img.naturalWidth, h / img.naturalHeight);
  return [Math.round(img.naturalWidth * s), Math.round(img.naturalHeight * s)];
};

function roundedImage(ctx, img, x, y, w, h, r) {
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.clip();
  ctx.drawImage(img, x, y, w, h);
  ctx.restore();
}

function draw(canvas, { format, design, words, eyebrow, price, cta, shortUrl, rtl, imgs, qr }) {
  const [W, H] = FORMATS[format];
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  const dark = design === 'night';
  const gallery = design === 'gallery';
  const PAD = 64;
  // A story is seen full-screen on a phone: bigger words, not more space.
  const k = format === 'story' ? 1.3 : 1;
  const px = (n) => Math.round(n * k);
  const head = rtl ? '"Frank Ruhl Libre", Georgia, serif' : '"Playfair Display", Georgia, serif';
  const body = rtl ? 'Assistant, system-ui, sans-serif' : 'Manrope, system-ui, sans-serif';
  const textW = W - PAD * 2;
  ctx.fillStyle = dark ? INK : '#FFFFFF';
  paintGround(ctx, W, H);
  ctx.direction = rtl ? 'rtl' : 'ltr';
  ctx.textAlign = rtl ? 'right' : 'left';
  const start = rtl ? W - PAD : PAD;

  // Measure everything first: the text block, then the photos get what is
  // left, then whatever neither uses is shared out above and below so the
  // ad never has a hole in the middle.
  ctx.font = `600 ${px(64)}px ${head}`;
  const headLines = wrap(ctx, words.headline, textW, 2);
  const QR = format === 'square' ? 150 : px(190);
  const safe = format === 'story' ? 230 : 0; // a story's reply bar covers its bottom 230px (rules 8)
  const footH = QR + 48 + safe;
  const pointsH = 3 * px(54) + 16;
  const textH = px(44) + headLines.length * px(76) + (price ? px(64) + 20 : 0);
  const [cover, ...rest] = imgs;
  const withPoints = words.points.length > 0
    && (!cover || H - PAD * 2 - footH - textH - pointsH >= H * 0.42);
  const blockH = textH + (withPoints ? pointsH : 0);
  const gap = 16;
  const photoRoom = H - (gallery ? 0 : PAD) - blockH - footH - PAD - 40;

  let cw = 0; let ch = 0; let rowH = 0; let row = [];
  if (cover) {
    row = gallery ? rest.slice(0, 3) : [];
    if (row.length >= 2) {
      const ratios = row.map((i) => i.naturalWidth / i.naturalHeight);
      rowH = Math.min(Math.round((textW - gap * (row.length - 1)) / ratios.reduce((a, b) => a + b, 0)), Math.round(photoRoom * 0.35));
    } else row = [];
    [cw, ch] = fitIn(cover, gallery ? W : textW, photoRoom - (rowH ? rowH + gap : 0));
  }
  const photosH = cover ? ch + (rowH ? gap + rowH : 0) + 40 : 0;
  const spare = Math.max(0, H - (gallery ? 0 : PAD) - photosH - blockH - footH - PAD);
  // A full-width gallery cover stays on the top edge; otherwise centre.
  let y = (gallery && cw >= W - 1 ? 0 : PAD + spare / 2);

  if (cover) {
    const cx = (W - cw) / 2;
    const y0 = y;
    const photosTall = ch + (rowH ? gap + rowH : 0);
    part(ctx, 'product', [cx, y0, cw, photosTall], () => {
      if (gallery && cw >= W - 1) ctx.drawImage(cover, 0, y0, cw, ch);
      else {
        if (!dark) { ctx.shadowColor = 'rgba(17,24,39,.18)'; ctx.shadowBlur = 40; ctx.shadowOffsetY = 12; }
        roundedImage(ctx, cover, cx, y0, cw, ch, 28);
        ctx.shadowColor = 'transparent';
      }
      if (rowH) {
        const ry = y0 + ch + gap;
        const widths = row.map((i) => Math.round(rowH * i.naturalWidth / i.naturalHeight));
        const total = widths.reduce((a, b) => a + b, 0) + gap * (row.length - 1);
        let x = (W - total) / 2;
        row.forEach((img, i) => { roundedImage(ctx, img, x, ry, widths[i], rowH, 18); x += widths[i] + gap; });
      }
    });
    y += photosTall + 40;
    if (gallery && cw >= W - 1) y += spare;
  }

  const wordsY = y;
  part(ctx, 'words', [PAD, wordsY, textW, blockH], () => {
  ctx.fillStyle = dark ? 'rgba(255,255,255,.7)' : MUTED;
  ctx.font = `600 ${px(30)}px ${body}`;
  ctx.fillText(wrap(ctx, eyebrow, textW, 1)[0] || '', start, y + px(30));
  y += px(44);
  ctx.fillStyle = dark ? '#FFFFFF' : INK;
  ctx.font = `600 ${px(64)}px ${head}`;
  headLines.forEach((l) => { y += px(76); keyLine(ctx, l, start, y - px(14), words.key, dark ? '#FFD600' : ACCENT); });

  if (price) {
    y += 20;
    const h = px(64);
    ctx.font = `700 ${px(38)}px ${body}`;
    const pw = Math.min(ctx.measureText(price).width + 48, textW);
    const x0 = rtl ? W - PAD - pw : PAD;
    ctx.fillStyle = ACCENT;
    ctx.beginPath();
    ctx.roundRect(x0, y, pw, h, h / 2);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText(wrap(ctx, price, pw - 48, 1)[0], rtl ? x0 + pw - 24 : x0 + 24, y + h * 0.7);
    y += h;
  }

  if (withPoints) {
    y += 16;
    ctx.font = `500 ${px(36)}px ${body}`;
    words.points.forEach((pt) => {
      y += px(54);
      ctx.fillStyle = ACCENT;
      ctx.beginPath();
      ctx.arc(rtl ? W - PAD - px(9) : PAD + px(9), y - px(12), px(9), 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = dark ? '#FFFFFF' : INK;
      ctx.fillText(wrap(ctx, pt, textW - px(36), 1)[0] || '', rtl ? W - PAD - px(34) : PAD + px(34), y);
    });
  }
  });

  drawFooter(ctx, { W, PAD, QR, rtl, dark, cta, shortUrl, qr, body, px, start, textW, bottom: H - PAD - safe });
}

// The link and its code. The code sits on a white tile even on the dark
// design: scanners need dark modules on light.
function drawFooter(ctx, { W, PAD, QR, rtl, dark, cta, shortUrl, qr, body, px, start, textW, bottom, plate = false }) {
  const qy = bottom - QR;
  const qx = rtl ? PAD : W - PAD - QR;
  qrTile(ctx, qr, qx, qy, QR, 10);
  const linkW = textW - QR - 40;
  ctx.font = `600 ${px(30)}px ${body}`;
  const urls = linkLines(ctx, shortUrl, linkW);
  const lift = (urls.length - 1) * px(20);
  linkPiece(ctx, { rtl, x: start, lines: [
    { text: cta, y: qy + QR / 2 - 6 - lift, font: `700 ${px(34)}px ${body}`, size: px(34), colour: dark ? '#FFFFFF' : INK, strong: INK },
    ...urls.map((text, i) => ({ text, y: qy + QR / 2 + px(40) - lift + i * px(38), font: `600 ${px(30)}px ${body}`, size: px(30), colour: dark ? 'rgba(255,255,255,.7)' : ACCENT, strong: ACCENT })),
  ], width: linkW, onPlate: plate });
}

// A link is never cut with a "…": with a business's name in it, it breaks after /p/ instead.
function linkLines(ctx, shortUrl, width) {
  const url = shortUrl.replace(/^https?:\/\//, '');
  if (ctx.measureText(url).width <= width) return [url];
  const at = url.indexOf('/p/') + 3;
  return [url.slice(0, at), url.slice(at)];
}

// The code on its white tile: never under the size that scans (rules 8).
function qrTile(ctx, qr, qx, qy, QR, m) {
  part(ctx, 'qr', [qx - m, qy - m, QR + m * 2, QR + m * 2], () => {
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.roundRect(qx - m, qy - m, QR + m * 2, QR + m * 2, 16);
    ctx.fill();
    if (qr) ctx.drawImage(qr, qx, qy, QR, QR);
  }, { later: true, minScale: 150 / QR });
}

// The call to action and short link. Moved off its band it brings a white
// plate, so it stays readable on any picture, and stays at least 30px.
function linkPiece(ctx, { rtl, x, lines, width, onPlate = false }) {
  // The action is a button (the pros' ads end on one, 7 Nov 2026), so it reads as the thing to do.
  const BTN = 22;
  // The owner can switch the button off (Tzvi, 26 Nov 2026): then only the link is drawn, where it always sits.
  const btn = !!lines[0].text;
  if (!btn) lines = lines.slice(1);
  const shown = lines.map((l, j) => {
    const i = btn ? j : j + 1;
    ctx.font = l.font;
    const text = wrap(ctx, l.text, width - (i ? 0 : BTN * 2), 1)[0] || '';
    return { ...l, text, w: ctx.measureText(text).width + (i ? 0 : BTN * 2) };
  });
  const w = Math.max(...shown.map((l) => l.w));
  const top = shown[0].y - shown[0].size * 1.2;
  const h = shown[shown.length - 1].y + 10 - top;
  const x0 = rtl ? x - w : x;
  part(ctx, 'link', [x0 - 18, top - 12, w + 36, h + 24], () => {
    const plate = onPlate || isMoved('link');
    if (plate) {
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.roundRect(x0 - 18, top - 12, w + 36, h + 24, 14);
      ctx.fill();
    }
    ctx.direction = rtl ? 'rtl' : 'ltr';
    ctx.textAlign = rtl ? 'right' : 'left';
    shown.forEach((l, i) => {
      ctx.font = l.font;
      // A link reads left to right on a Hebrew ad too, its slash in place.
      ctx.direction = dirOf(l.text, rtl);
      const colour = plate ? l.strong : l.colour;
      if (i === 0 && btn) {
        const light = lightColour(colour);
        ctx.fillStyle = light ? '#FFFFFF' : INK;
        ctx.beginPath();
        ctx.roundRect(rtl ? x - l.w : x, l.y - l.size * 1.12, l.w, l.size * 1.54, l.size * 0.77);
        ctx.fill();
        ctx.fillStyle = light ? INK : '#FFFFFF';
        ctx.fillText(l.text, rtl ? x - BTN : x + BTN, l.y);
        return;
      }
      ctx.fillStyle = colour;
      ctx.fillText(l.text, x, l.y);
    });
  }, { later: true, minScale: 1 });
}

// The average colour of a band along one side of a photo: the ground a
// photo is extended with when its shape differs from its box. Never a
// blurred copy, which read as "a weird grey area" (Tzvi, 27 Oct). Given a
// fallback, an uneven edge (half meat, half marble) returns the fallback:
// its average is a muddy colour that matches nothing (Blazin' Boards, 2 Nov).
function sideColour(img, side, fallback) {
  const c = document.createElement('canvas');
  c.width = 16;
  c.height = 16;
  const ctx = c.getContext('2d');
  const { naturalWidth: w, naturalHeight: h } = img;
  const bh = Math.max(1, Math.round(h * 0.04));
  const bw = Math.max(1, Math.round(w * 0.04));
  const src = { top: [0, 0, w, bh], bottom: [0, h - bh, w, bh], left: [0, 0, bw, h], right: [w - bw, 0, bw, h] }[side];
  ctx.drawImage(img, ...src, 0, 0, 16, 16);
  const d = ctx.getImageData(0, 0, 16, 16).data;
  let r = 0; let g = 0; let b = 0; let l2 = 0;
  for (let i = 0; i < d.length; i += 4) {
    r += d[i]; g += d[i + 1]; b += d[i + 2];
    l2 += (d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11) ** 2;
  }
  const n = d.length / 4;
  const mean = (r * 0.3 + g * 0.59 + b * 0.11) / n;
  if (fallback && Math.sqrt(Math.max(0, l2 / n - mean * mean)) > 28) return fallback;
  return `rgb(${Math.round(r / n)},${Math.round(g / n)},${Math.round(b / n)})`;
}
const edgeColour = (img, fromTop) => sideColour(img, fromTop ? 'top' : 'bottom');

// A photo whole in a box, the rest of the box its own edge colours, or the
// ground where an edge is too uneven to extend.
function photoInBox(ctx, img, x, y, w, h, r = 0, ground = '#FFFFFF') {
  const [cw, ch] = fitIn(img, w, h);
  const ox = Math.round(x + (w - cw) / 2);
  const oy = Math.round(y + (h - ch) / 2);
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.clip();
  if (ch < h - 1) {
    ctx.fillStyle = sideColour(img, 'top', ground); ctx.fillRect(x, y, w, oy - y + 2);
    ctx.fillStyle = sideColour(img, 'bottom', ground); ctx.fillRect(x, oy + ch - 2, w, y + h - oy - ch + 2);
  }
  if (cw < w - 1) {
    ctx.fillStyle = sideColour(img, 'left', ground); ctx.fillRect(x, y, ox - x + 2, h);
    ctx.fillStyle = sideColour(img, 'right', ground); ctx.fillRect(ox + cw - 2, y, x + w - ox - cw + 2, h);
  }
  ctx.drawImage(img, ox, oy, cw, ch);
  ctx.restore();
  return [ox, oy, cw, ch];
}

const lum = (c) => {
  const f = (v) => { const s = v / 255; return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; };
  return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]);
};
const rgb = (c) => `rgb(${c.map(Math.round).join(',')})`;
const tint = (c, t) => c.map((v) => v + (255 - v) * t);
const DEEP = [15, 94, 143];

// The photo's own strongest colour (docs/static-ad-rules.md 9b): the average
// of its most saturated pixels, darkened until white text on it passes
// 4.5:1. So two businesses never get the same ground.
// Measured once per photo. Read again on every frame, Chrome sometimes read the same photo a shade apart once a
// page had made several videos, which tipped a ground into one more darkening step: the moving ad then ended a
// shade darker than its still (check-ad-designs, "feast", 10 Nov 2026).
const VIVID = new WeakMap();
function vividColour(img) {
  if (!img) return DEEP;
  if (VIVID.has(img)) return VIVID.get(img);
  const col = measureVivid(img);
  if (img.complete !== false && (img.naturalWidth || img.width)) VIVID.set(img, col);
  return col;
}
function measureVivid(img) {
  const c = document.createElement('canvas');
  c.width = 32;
  c.height = 32;
  const x = c.getContext('2d');
  x.drawImage(img, 0, 0, 32, 32);
  const d = x.getImageData(0, 0, 32, 32).data;
  const pts = [];
  for (let i = 0; i < d.length; i += 4) {
    const mx = Math.max(d[i], d[i + 1], d[i + 2]);
    const mn = Math.min(d[i], d[i + 1], d[i + 2]);
    if (mx > 40 && mn < 225) pts.push([(mx - mn) / mx, d[i], d[i + 1], d[i + 2]]);
  }
  if (!pts.length) return DEEP;
  pts.sort((a, b) => b[0] - a[0]);
  const top = pts.slice(0, Math.max(8, Math.round(pts.length * 0.12)));
  let col = [1, 2, 3].map((k) => top.reduce((s, p) => s + p[k], 0) / top.length);
  while (1.05 / (lum(col) + 0.05) < 4.5) col = col.map((v) => v * 0.9);
  // Darkened yellow is olive (American Crust, 6 Nov 2026): yellow goes on warm black instead.
  const [r, g, bl] = col;
  if (r > g && g > bl * 1.4 && g > r * 0.72) return [28, 24, 16];
  return col;
}

// A headline line with its one key word in the accent colour (and, if given,
// another face): most of what makes a designed ad look designed. Hebrew runs
// from the right, English from the left.
// Headline on strips (the L'Oreal and sock ads, docs/inspo/ad-videos-2026-11-07): each line on a box of its
// own colour, the words in the opposite one, the key word on the accent. The owner's choice, every keyLine design.
const lightColour = (c) => {
  const m = /^#([0-9a-f]{6})$/i.exec(c || '') || null;
  const v = m ? [0, 2, 4].map((i) => parseInt(m[1].slice(i, i + 2), 16)) : (String(c).match(/[\d.]+/g) || [0, 0, 0]).slice(0, 3).map(Number);
  return lum(v) > 0.4;
};
function keyLine(ctx, line, x, y, key, accent, keyFont) {
  if (PARTS && PARTS.stats) PARTS.stats.strips = true;
  // The headline's own face and colours, so the owner's extra line is set in the design's style (extras()).
  if (PARTS && !PARTS.headStyle) PARTS.headStyle = { font: ctx.font, ink: String(ctx.fillStyle), accent: accent || null };
  if (PARTS && PARTS.strips) { stripLine(ctx, line, x, y, key, accent || ctx.fillStyle, keyFont); return; }
  const at = key && accent ? line.indexOf(key) : -1;
  if (at < 0) { ctx.fillText(line, x, y); return; }
  const font = ctx.font;
  const align = ctx.textAlign;
  const ink = ctx.fillStyle;
  const rtl = ctx.direction === 'rtl';
  const bits = [[line.slice(0, at), false], [key, true], [line.slice(at + key.length), false]].filter(([s]) => s);
  const widths = bits.map(([s, isKey]) => { ctx.font = isKey && keyFont ? keyFont : font; return ctx.measureText(s).width; });
  const total = widths.reduce((a, b) => a + b, 0);
  const fromRight = align === 'right' || (align === 'start' && rtl) || (align === 'end' && !rtl);
  const left = align === 'center' ? x - total / 2 : (fromRight ? x - total : x);
  let cur = rtl ? left + total : left;
  ctx.textAlign = rtl ? 'right' : 'left';
  bits.forEach(([s, isKey], i) => {
    ctx.font = isKey && keyFont ? keyFont : font;
    ctx.fillStyle = isKey ? accent : ink;
    ctx.fillText(s, cur, y);
    cur += rtl ? -widths[i] : widths[i];
  });
  ctx.font = font;
  ctx.fillStyle = ink;
  ctx.textAlign = align;
}
function stripLine(ctx, line, x, y, key, accent, keyFont) {
  const font = ctx.font;
  const align = ctx.textAlign;
  const ink = ctx.fillStyle;
  const rtl = ctx.direction === 'rtl';
  const size = parseFloat(/([0-9.]+)px/.exec(font)[1]);
  const at = key ? line.indexOf(key) : -1;
  const bits = (at < 0 ? [[line, false]] : [[line.slice(0, at), false], [key, true], [line.slice(at + key.length), false]]).filter(([s]) => s);
  const widths = bits.map(([s, isKey]) => { ctx.font = isKey && keyFont ? keyFont : font; return ctx.measureText(s).width; });
  const total = widths.reduce((p, q) => p + q, 0);
  const fromRight = align === 'right' || (align === 'start' && rtl) || (align === 'end' && !rtl);
  const left = align === 'center' ? x - total / 2 : (fromRight ? x - total : x);
  const pad = size * 0.18;
  const box = (x0, w, fill) => { ctx.fillStyle = fill; ctx.fillRect(x0 - pad, y - size * 0.86, w + pad * 2, size * 1.1); };
  box(left, total, ink);
  let cur = rtl ? left + total : left;
  bits.forEach(([, isKey], i) => {
    if (isKey && accent !== ink) box(rtl ? cur - widths[i] : cur, widths[i], accent);
    cur += rtl ? -widths[i] : widths[i];
  });
  cur = rtl ? left + total : left;
  ctx.textAlign = rtl ? 'right' : 'left';
  bits.forEach(([s, isKey], i) => {
    ctx.font = isKey && keyFont ? keyFont : font;
    ctx.fillStyle = lightColour(isKey && accent !== ink ? accent : ink) ? INK : '#FFFFFF';
    ctx.fillText(s, cur, y);
    cur += rtl ? -widths[i] : widths[i];
  });
  ctx.font = font;
  ctx.fillStyle = ink;
  ctx.textAlign = align;
}
// The colour for that word on a look. None when the owner picked their own word colour.
const accentOf = (L) => {
  if (PARTS && PARTS.ink) return null;
  if (L.word !== L.text) return L.word;
  return L.text === INK ? (L.own !== INK ? L.own : null) : '#FFD600';
};
const colAccent = () => (inkOnCol() || (PARTS && PARTS.ink) ? null : '#FFD600');

const bodyFont = (rtl) => (rtl ? 'Assistant, system-ui, sans-serif' : 'Manrope, system-ui, sans-serif');
const headFont = (rtl) => (rtl ? '"Frank Ruhl Libre", Georgia, serif' : '"Playfair Display", Georgia, serif');
// Owner and customer words keep their own direction on an ad in the other language.
const dirOf = (text, rtl) => (/[֐-׿]/.test(text || '') ? 'rtl' : /[A-Za-z]/.test(text || '') ? 'ltr' : (rtl ? 'rtl' : 'ltr'));

function begin(canvas, format, rtl) {
  const [W, H] = FORMATS[format];
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  // The owner's font choice (FONTS), when the drawing is a gallery layout.
  const body = (PARTS && PARTS.font) || bodyFont(rtl);
  ctx.bodyFamily = body;
  ctx.direction = rtl ? 'rtl' : 'ltr';
  ctx.textAlign = rtl ? 'right' : 'left';
  const k = format === 'story' ? 1.3 : 1;
  // A story keeps clear of the account name drawn over its top, and of what a chat crops (STORY_TOP).
  return { ctx, W, H, body, head: (PARTS && PARTS.font) || headFont(rtl), px: (n) => Math.round(n * k), top: format === 'story' ? STORY_TOP : 64 };
}

// The link and its code across the foot. No coloured band any more (Tzvi, 12 Nov 2026, from the library's 5/5 ads,
// whose foot is one thin line or nothing): the design's own ground runs to the edge, the code on its white tile and
// the link on a small white plate, so both read on any ground. On a story they sit above the reply bar.
function footBand(ctx, { W, H, format, rtl, cta, shortUrl, qr, body, dark = false }) {
  const QR = format === 'square' ? 150 : 170;
  const safe = format === 'story' ? 230 : 0;
  const top = H - safe - QR - 80;
  drawFooter(ctx, { W, PAD: 64, QR, rtl, dark, cta, shortUrl, qr, body, px: (n) => n,
    start: rtl ? W - 64 : 64, textW: W - 128, bottom: top + 40 + QR, plate: true });
  return top;
}

function pricePill(ctx, { price, x, y, h, maxW, rtl, centre, size, W, bg = ACCENT, fg = '#FFFFFF' }) {
  ctx.font = `700 ${size}px ${ctx.bodyFamily}`;
  const pw = Math.min(ctx.measureText(price).width + 48, maxW);
  const x0 = centre ? (W - pw) / 2 : (rtl ? x - pw : x);
  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.roundRect(x0, y, pw, h, h / 2);
  ctx.fill();
  ctx.fillStyle = fg;
  ctx.textAlign = centre ? 'center' : (rtl ? 'right' : 'left');
  const tx = centre ? W / 2 : (rtl ? x0 + pw - 24 : x0 + 24);
  ctx.fillText(wrap(ctx, price, pw - 48, 1)[0], tx, y + h * 0.68);
}

// "Review" (docs/static-ad-rules.md 9.1): a real review in the reviewer's
// own words, as a comment card on top; the photo under it; the price and
// the link. Shortened only by cutting, with "…". No heart or like count:
// nobody liked it, so the ad does not say so.
function drawReview(canvas, { format, review, eyebrow, price, cta, shortUrl, rtl, imgs, qr, sourceLabel }) {
  const [W, H] = FORMATS[format];
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  const PAD = 64;
  const k = format === 'story' ? 1.3 : 1;
  const px = (n) => Math.round(n * k);
  const body = bodyFont(rtl);
  ctx.bodyFamily = body;
  const textW = W - PAD * 2;
  const start = rtl ? W - PAD : PAD;
  ctx.fillStyle = '#F9FAFB';
  paintGround(ctx, W, H);
  ctx.direction = rtl ? 'rtl' : 'ltr';
  ctx.textAlign = rtl ? 'right' : 'left';

  const inner = textW - 72;
  // A review keeps the direction of its own words: an English review on a
  // Hebrew ad still reads left to right, with its quote marks in place.
  const qRtl = /[֐-׿]/.test(review.text);
  const qSize = format === 'square' ? 34 : 40;
  const qLine = format === 'square' ? 48 : 56;
  ctx.font = `500 ${px(qSize)}px ${body}`;
  ctx.direction = qRtl ? 'rtl' : 'ltr';
  const lines = wrap(ctx, `“${review.text}”`, inner, format === 'square' ? 3 : 4);
  ctx.direction = rtl ? 'rtl' : 'ltr';
  const AV = px(72);
  const cardH = 36 + AV + 24 + lines.length * px(qLine) + 36;
  const QR = format === 'square' ? 150 : px(190);
  const safe = format === 'story' ? 230 : 0; // a story's reply bar covers its bottom 230px (rules 8)
  const footH = QR + 48 + safe;
  const tailH = px(44) + (price ? px(64) + 20 : 0);
  let y = format === 'story' ? STORY_TOP : PAD; // below a story's account name and a chat's crop (STORY_TOP)

  // The comment card, with a small tail pointing down at the photo.
  const cardY = y;
  part(ctx, 'words', [PAD, cardY, textW, cardH + 26], () => {
  ctx.shadowColor = 'rgba(17,24,39,.12)'; ctx.shadowBlur = 30; ctx.shadowOffsetY = 8;
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.roundRect(PAD, y, textW, cardH, 32);
  ctx.fill();
  ctx.shadowColor = 'transparent';
  const tailX = rtl ? W - PAD - 120 : PAD + 120;
  ctx.beginPath();
  ctx.moveTo(tailX - 22, y + cardH - 1); ctx.lineTo(tailX, y + cardH + 26); ctx.lineTo(tailX + 22, y + cardH - 1);
  ctx.fill();

  const name = review.name || '';
  const ax = rtl ? W - PAD - 36 - AV : PAD + 36;
  ctx.fillStyle = ACCENT;
  ctx.beginPath();
  ctx.arc(ax + AV / 2, y + 36 + AV / 2, AV / 2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#FFFFFF';
  ctx.textAlign = 'center';
  ctx.font = `700 ${px(34)}px ${body}`;
  ctx.fillText((name.trim()[0] || '★').toUpperCase(), ax + AV / 2, y + 36 + AV / 2 + px(12));
  ctx.textAlign = rtl ? 'right' : 'left';
  const nx = rtl ? ax - 20 : ax + AV + 20;
  ctx.fillStyle = INK;
  ctx.font = `700 ${px(32)}px ${body}`;
  ctx.direction = /[֐-׿]/.test(name) || !/[A-Za-z]/.test(name) ? (rtl ? 'rtl' : 'ltr') : 'ltr';
  ctx.fillText(wrap(ctx, name, inner - AV - 20, 1)[0] || '', nx, y + 36 + px(30));
  ctx.direction = rtl ? 'rtl' : 'ltr';
  ctx.fillStyle = ACCENT;
  ctx.font = `400 ${px(30)}px ${body}`;
  const stars = '★'.repeat(Math.max(1, Math.min(5, Math.round(review.rating || 5))));
  ctx.fillText(sourceLabel ? `${stars}  ${sourceLabel}` : stars, nx, y + 36 + AV - 4);
  ctx.fillStyle = INK;
  ctx.font = `500 ${px(qSize)}px ${body}`;
  ctx.direction = qRtl ? 'rtl' : 'ltr';
  ctx.textAlign = qRtl ? 'right' : 'left';
  let ly = y + 36 + AV + 24;
  lines.forEach((l) => { ly += px(qLine); ctx.fillText(l, qRtl ? W - PAD - 36 : PAD + 36, ly - px(14)); });
  ctx.direction = rtl ? 'rtl' : 'ltr';
  ctx.textAlign = rtl ? 'right' : 'left';
  });
  y = cardY + cardH + 60;

  // The photo, whole, in whatever room is left.
  const room = H - y - tailH - footH - PAD - 40;
  if (imgs[0] && room > 120) {
    const [cw, ch] = fitIn(imgs[0], textW, room);
    const py = y + (room - ch) / 2;
    part(ctx, 'product', [(W - cw) / 2, py, cw, ch], () => {
      ctx.shadowColor = 'rgba(17,24,39,.18)'; ctx.shadowBlur = 40; ctx.shadowOffsetY = 12;
      roundedImage(ctx, imgs[0], (W - cw) / 2, py, cw, ch, 28);
      ctx.shadowColor = 'transparent';
    });
  }
  y = H - PAD - footH - tailH;
  const nameY = y;
  part(ctx, 'name', [PAD, nameY, textW, tailH], () => {
    ctx.textAlign = rtl ? 'right' : 'left';
    ctx.fillStyle = MUTED;
    ctx.font = `600 ${px(30)}px ${body}`;
    ctx.fillText(wrap(ctx, eyebrow, textW, 1)[0] || '', start, nameY + px(30));
    if (price) pricePill(ctx, { price, x: start, y: nameY + px(44) + 20, h: px(64), maxW: textW, rtl, size: px(38), W });
  });
  ctx.textAlign = rtl ? 'right' : 'left';
  drawFooter(ctx, { W, PAD, QR, rtl, dark: false, cta, shortUrl, qr, body, px, start, textW, bottom: H - PAD - safe });
}

// "Story" (docs/static-ad-rules.md 9.2): the photo across the whole width,
// whole, on its own edge colours; the headline and up to two points in
// plain white boxes, the way people write on their own status; the link on
// a white panel. Kept clear of the top 220px and the bottom 230px, where
// Instagram and WhatsApp draw the account name and the reply bar.
function drawStory(canvas, { words, price, cta, shortUrl, rtl, imgs, qr }) {
  const [W, H] = FORMATS.story;
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  const PAD = 64;
  const body = bodyFont(rtl);
  ctx.bodyFamily = body;
  const textW = W - PAD * 2;
  const cover = imgs[0];
  ctx.fillStyle = INK;
  paintGround(ctx, W, H);
  if (cover) {
    const [cw, ch] = fitIn(cover, W, H);
    // Just under the account name a story draws on top, not centred: a
    // centred landscape photo leaves a wide empty band over it.
    const cy = Math.min(Math.round((H - ch) / 2), 220);
    ctx.fillStyle = edgeColour(cover, true);
    ctx.fillRect(0, 0, W, cy + 2);
    ctx.fillStyle = edgeColour(cover, false);
    ctx.fillRect(0, cy + ch - 2, W, H - cy - ch + 2);
    ctx.drawImage(cover, (W - cw) / 2, cy, cw, ch);
  }
  ctx.direction = rtl ? 'rtl' : 'ltr';

  const lines = [words.headline, ...words.points.slice(0, 2)].filter((l) => (l || '').trim());
  ctx.font = `600 46px ${body}`;
  const boxes = [];
  lines.forEach((l, i) => wrap(ctx, l, textW - 56, i === 0 ? 2 : 1).forEach((line) => boxes.push(line)));
  const BH = 76;
  const GAP = 10;
  const QR = 170;
  const panelH = QR + 60;
  const panelTop = H - 230 - panelH;
  const stackH = boxes.length * (BH + GAP) + (price ? 92 : 0);
  let y = panelTop - 40 - stackH;
  part(ctx, 'words', [PAD, y, textW, stackH], () => {
    ctx.textAlign = 'center';
    boxes.forEach((line) => {
      ctx.font = `600 46px ${body}`;
      const w = Math.min(ctx.measureText(line).width + 56, textW);
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.roundRect((W - w) / 2, y, w, BH, 12);
      ctx.fill();
      ctx.fillStyle = INK;
      ctx.textAlign = 'center';
      ctx.fillText(line, W / 2, y + 52);
      y += BH + GAP;
    });
    if (price) pricePill(ctx, { price, y: y + 16, h: 76, maxW: textW, rtl, centre: true, size: 42, W });
  });

  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.roundRect(PAD - 24, panelTop, textW + 48, panelH, 28);
  ctx.fill();
  const px = (n) => n;
  drawFooter(ctx, { W, PAD: PAD + 16, QR, rtl, dark: false, cta, shortUrl, qr, body, px,
    start: rtl ? W - PAD - 16 : PAD + 16, textW: textW - 32, bottom: panelTop + 30 + QR });
}

// "Colour block" (docs/static-ad-rules.md 9b.1): the whole ad in the
// photo's own strongest colour, the headline large in white, the photo
// whole, the link on a white band.
function drawColour(canvas, { format, words, eyebrow, price, cta, shortUrl, rtl, imgs, qr }) {
  const { ctx, W, H, body, head, px, top } = begin(canvas, format, rtl);
  const col = (PARTS && PARTS.col) || vividColour(imgs[0]);
  ctx.fillStyle = rgb(col);
  paintGround(ctx, W, H);
  const footTop = footBand(ctx, { W, H, format, rtl, cta, shortUrl, qr, body });
  const PAD = 64;
  const textW = W - PAD * 2;
  const start = rtl ? W - PAD : PAD;
  ctx.textAlign = rtl ? 'right' : 'left';
  ctx.font = `700 ${px(80)}px ${head}`;
  const lines = wrap(ctx, words.headline, textW, 3);
  const textH = px(44) + lines.length * px(92) + (price ? px(64) + 28 : 0);
  const room = footTop - top - textH - 48 - 40;
  const [cw, ch] = imgs[0] && room > 160 ? fitIn(imgs[0], textW, room) : [0, 0];
  let y = top + Math.max(0, (footTop - top - 48 - textH - (ch ? ch + 40 : 0)) / 2);
  const wordsY = y;
  const photoY = wordsY + textH + 40;
  if (ch) {
    part(ctx, 'product', [(W - cw) / 2, photoY, cw, ch], () => {
      ctx.shadowColor = 'rgba(0,0,0,.25)'; ctx.shadowBlur = 40; ctx.shadowOffsetY = 14;
      roundedImage(ctx, imgs[0], (W - cw) / 2, photoY, cw, ch, 28);
      ctx.shadowColor = 'transparent';
    });
  }
  part(ctx, 'words', [PAD, wordsY, textW, textH], () => {
    ctx.fillStyle = fgSoft();
    ctx.font = `600 ${px(30)}px ${body}`;
    ctx.fillText(wrap(ctx, eyebrow, textW, 1)[0] || '', start, y + px(30));
    y += px(44);
    ctx.fillStyle = fg();
    ctx.font = `700 ${px(80)}px ${head}`;
    lines.forEach((l) => { y += px(92); keyLine(ctx, l, start, y - px(18), words.key, colAccent()); });
    if (price) pricePill(ctx, { price, x: start, y: y + 28, h: px(64), maxW: textW, rtl, size: px(38), W, ...pillOn(col) });
  });
}

// "Big words" (9b.4): the headline at the largest size that fits, on the
// photo's colour, over half the ad; the photo whole under it.
function drawBigWords(canvas, { format, words, eyebrow, price, cta, shortUrl, rtl, imgs, qr }) {
  const { ctx, W, H, body, px, top } = begin(canvas, format, rtl);
  const col = (PARTS && PARTS.col) || vividColour(imgs[0]);
  ctx.fillStyle = rgb(col);
  paintGround(ctx, W, H);
  const footTop = footBand(ctx, { W, H, format, rtl, cta, shortUrl, qr, body });
  const PAD = 64;
  const textW = W - PAD * 2;
  const start = rtl ? W - PAD : PAD;
  const fixed = px(44) + (price ? px(64) + 32 : 0);
  // The words may take up to 55% of the room; the photo gets all the rest.
  const avail = (imgs[0] ? (footTop - top) * 0.55 : footTop - top) - fixed - 48;
  let size = 56;
  let lines = [];
  for (let s = 150; s >= 56; s -= 4) {
    ctx.font = `800 ${s}px ${body}`;
    lines = wrap(ctx, words.headline, textW, 99);
    if (lines.length <= 3 && lines.length * s * 1.1 <= avail && lines.every((l) => ctx.measureText(l).width <= textW)) { size = s; break; }
  }
  ctx.font = `800 ${size}px ${body}`;
  lines = wrap(ctx, words.headline, textW, 3);
  const blockH = fixed + lines.length * size * 1.1;
  const split = imgs[0] ? Math.round(top + blockH + 56) : footTop;
  if (imgs[0]) photoInBox(ctx, imgs[0], 0, split, W, footTop - split, 0, rgb(col));
  let y = imgs[0] ? top : top + Math.max(0, (avail - lines.length * size * 1.1) / 2);
  part(ctx, 'words', [PAD, y, textW, blockH], () => {
    ctx.textAlign = rtl ? 'right' : 'left';
    ctx.fillStyle = fgSoft();
    ctx.font = `600 ${px(30)}px ${body}`;
    ctx.fillText(wrap(ctx, eyebrow, textW, 1)[0] || '', start, y + px(30));
    y += px(44);
    ctx.fillStyle = fg();
    ctx.font = `800 ${size}px ${body}`;
    lines.forEach((l) => { y += size * 1.1; keyLine(ctx, l, start, y - size * 0.22, words.key, colAccent()); });
    if (price) pricePill(ctx, { price, x: start, y: y + 32, h: px(64), maxW: textW, rtl, size: px(38), W, ...pillOn(col) });
  });
}

// "Grid" (9b.2): three of the owner's photos and one tile in their colour
// with the headline, the price and the code.
function drawGrid(canvas, { format, words, eyebrow, price, cta, shortUrl, rtl, imgs, qr }) {
  const { ctx, W, H, body, head } = begin(canvas, format, rtl);
  const col = (PARTS && PARTS.col) || vividColour(imgs[0]);
  ctx.fillStyle = rgb(col);
  paintGround(ctx, W, H);
  const story = format === 'story';
  const gTop = story ? STORY_TOP : 0;
  const gBot = story ? H - 230 : H;
  const G = 10;
  const tw = (W - G) / 2;
  const th = (gBot - gTop - G) / 2;
  const cell = (i) => {
    const cx = i % 2; const cy = Math.floor(i / 2);
    return [(rtl ? 1 - cx : cx) * (tw + G), gTop + cy * (th + G)];
  };
  imgs.slice(0, 3).forEach((img, i) => { const [x, y] = cell(i); photoInBox(ctx, img, x, y, tw, th, 0, rgb(col)); });
  const [x0, y0] = cell(3);
  const P = 40;
  const iw = tw - P * 2;
  const s = rtl ? x0 + tw - P : x0 + P;
  ctx.textAlign = rtl ? 'right' : 'left';
  let y = y0 + P;
  const QR = 150;
  ctx.font = `600 30px ${body}`;
  const urls = linkLines(ctx, shortUrl, iw);
  const extra = (urls.length - 1) * 38;
  const bottomH = QR + 20 + 44 + 34 + extra;
  ctx.font = `700 50px ${head}`;
  const maxLines = Math.max(1, Math.floor((th - P * 2 - 40 - bottomH - (price ? 80 : 0)) / 60));
  const headLines = wrap(ctx, words.headline, iw, Math.min(4, maxLines));
  part(ctx, 'words', [x0 + P, y, iw, 40 + headLines.length * 60 + (price ? 76 : 0)], () => {
    ctx.fillStyle = fgSoft();
    ctx.font = `600 30px ${body}`;
    ctx.fillText(wrap(ctx, eyebrow, iw, 1)[0] || '', s, y + 26);
    y += 40;
    ctx.font = `700 50px ${head}`;
    ctx.fillStyle = fg();
    headLines.forEach((l) => { y += 60; keyLine(ctx, l, s, y - 14, words.key, colAccent()); });
    if (price) pricePill(ctx, { price, x: s, y: y + 20, h: 56, maxW: iw, rtl, size: 32, W });
  });
  const qy = y0 + th - P - 34 - QR - extra;
  const qx = rtl ? x0 + tw - P - QR : x0 + P;
  qrTile(ctx, qr, qx, qy, QR, 8);
  ctx.textAlign = rtl ? 'right' : 'left';
  ctx.font = `700 30px ${body}`;
  const ctaLines = wrap(ctx, cta, iw - QR - 28, 2);
  const ctaX = rtl ? qx - 28 : qx + QR + 28;
  const ctaW = Math.max(0, ...ctaLines.map((l) => ctx.measureText(l).width));
  part(ctx, 'link', [(rtl ? ctaX - ctaW : ctaX) - 18, qy + QR / 2 - 42, ctaW + 36, ctaLines.length * 38 + 32], () => {
    const plate = isMoved('link');
    if (plate) {
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.roundRect((rtl ? ctaX - ctaW : ctaX) - 18, qy + QR / 2 - 42, ctaW + 36, ctaLines.length * 38 + 32, 14);
      ctx.fill();
    }
    ctx.direction = rtl ? 'rtl' : 'ltr';
    ctx.textAlign = rtl ? 'right' : 'left';
    ctx.font = `700 30px ${body}`;
    ctx.fillStyle = plate ? INK : fg();
    ctaLines.forEach((l, i) => ctx.fillText(l, ctaX, qy + QR / 2 + i * 38));
  }, { later: true, minScale: 1 });
  // The short link has its own line here, so it goes with the code's tile on the ground.
  ctx.direction = rtl ? 'rtl' : 'ltr';
  ctx.textAlign = rtl ? 'right' : 'left';
  ctx.fillStyle = fg();
  ctx.font = `600 30px ${body}`;
  ctx.direction = 'ltr';
  urls.forEach((l, i) => ctx.fillText(l, s, y0 + th - P - extra + i * 38));
}

// "Side by side" (9b.3): three of the business's own items, each with its
// photo, name and real price, each on a tint of its own colour.
function drawItems(canvas, { format, words, eyebrow, cta, shortUrl, rtl, items, qr }) {
  const { ctx, W, H, body, head, px, top } = begin(canvas, format, rtl);
  ctx.fillStyle = '#FFFFFF';
  paintGround(ctx, W, H);
  const col = vividColour(items[0].img);
  const footTop = footBand(ctx, { W, H, format, rtl, cta, shortUrl, qr, body, ground: rgb(col), dark: true });
  const PAD = 48;
  const textW = W - PAD * 2;
  const start = rtl ? W - PAD : PAD;
  ctx.textAlign = rtl ? 'right' : 'left';
  ctx.font = `700 ${px(60)}px ${head}`;
  const headLines = wrap(ctx, words.headline, textW, 2);
  const headerH = px(40) + headLines.length * px(72);
  const GAP = 20;
  const shown = items.slice(0, 3);
  const nameH = 28 + px(34) * 2 + 20;
  const priceH = px(40) + 48;
  const room = footTop - 40 - top - headerH - 36;
  // Wide photos in narrow columns come out tiny (seen on Blazin' Boards,
  // 2 Nov): outside the square shape they get a row each, photo beside
  // the name and price.
  const wide = format !== 'square' && shown.every((it) => it.img.naturalWidth > it.img.naturalHeight * 1.1);
  const cw = (textW - GAP * 2) / 3;
  const rh = (room - GAP * 2) / 3;
  const sizes = shown.map((it) => (wide ? fitIn(it.img, textW * 0.55, rh - 32) : fitIn(it.img, cw - 32, room - nameH - priceH)));
  // Every column (or row) the same size; the whole block in the middle.
  const cH = wide ? Math.max(...sizes.map(([, h]) => h)) + 32 : nameH + Math.max(...sizes.map(([, h]) => h)) + priceH;
  const blockH = headerH + 36 + (wide ? cH * 3 + GAP * 2 : cH);
  const wordsY = top + Math.max(0, (footTop - 40 - top - blockH) / 2);
  part(ctx, 'words', [PAD, wordsY, textW, headerH], () => {
    let y = wordsY;
    ctx.fillStyle = MUTED;
    ctx.font = `600 ${px(30)}px ${body}`;
    ctx.fillText(wrap(ctx, eyebrow, textW, 1)[0] || '', start, y + px(28));
    y += px(40);
    ctx.fillStyle = INK;
    ctx.font = `700 ${px(60)}px ${head}`;
    headLines.forEach((l) => { y += px(72); ctx.fillText(l, start, y - px(16)); });
  });
  const cTop = wordsY + headerH + 36;
  if (wide) {
    part(ctx, 'product', [PAD, cTop, textW, cH * 3 + GAP * 2], () => shown.forEach((it, i) => {
      const ry = cTop + i * (cH + GAP);
      ctx.fillStyle = rgb(tint(vividColour(it.img), 0.8));
      ctx.beginPath();
      ctx.roundRect(PAD, ry, textW, cH, 28);
      ctx.fill();
      const [pw, ph] = sizes[i];
      const px0 = rtl ? W - PAD - 16 - pw : PAD + 16;
      roundedImage(ctx, it.img, px0, ry + (cH - ph) / 2, pw, ph, 18);
      const tw = textW - pw - 72;
      const tx = rtl ? px0 - 32 : px0 + pw + 32;
      ctx.direction = dirOf(it.name, rtl);
      ctx.textAlign = rtl ? 'right' : 'left';
      ctx.fillStyle = INK;
      ctx.font = `700 ${px(34)}px ${body}`;
      const names = wrap(ctx, it.name, tw, 2);
      const tBlock = names.length * px(42) + px(56);
      let ty = ry + (cH - tBlock) / 2;
      names.forEach((l) => { ty += px(42); ctx.fillText(l, tx, ty - px(8)); });
      ctx.direction = rtl ? 'rtl' : 'ltr';
      ctx.font = `800 ${px(44)}px ${body}`;
      ctx.fillText(it.priceText, tx, ty + px(52));
    }));
    return;
  }
  part(ctx, 'product', [PAD, cTop, textW, cH], () => shown.forEach((it, i) => {
    const x = rtl ? W - PAD - (i + 1) * cw - i * GAP : PAD + i * (cw + GAP);
    ctx.fillStyle = rgb(tint(vividColour(it.img), 0.8));
    ctx.beginPath();
    ctx.roundRect(x, cTop, cw, cH, 28);
    ctx.fill();
    ctx.textAlign = 'center';
    ctx.direction = dirOf(it.name, rtl);
    ctx.fillStyle = INK;
    ctx.font = `700 ${px(30)}px ${body}`;
    const names = wrap(ctx, it.name, cw - 40, 2);
    names.forEach((l, j) => ctx.fillText(l, x + cw / 2, cTop + 28 + px(34) * (j + 1)));
    ctx.direction = rtl ? 'rtl' : 'ltr';
    const [pw, ph] = sizes[i];
    roundedImage(ctx, it.img, x + (cw - pw) / 2, cTop + nameH + (cH - nameH - priceH - ph) / 2, pw, ph, 18);
    ctx.font = `800 ${px(40)}px ${body}`;
    ctx.fillText(it.priceText, x + cw / 2, cTop + cH - 36);
  }));
}

// "Sticky note" (9b.5): the photo whole, and a yellow note in a marker hand
// over its emptiest part, measured, so it never covers what the photo shows.
function drawNote(canvas, { format, words, price, cta, shortUrl, rtl, imgs, qr }) {
  const { ctx, W, H, body, px, top } = begin(canvas, format, rtl);
  const footTop = footBand(ctx, { W, H, format, rtl, cta, shortUrl, qr, body });
  photoInBox(ctx, imgs[0], 0, 0, W, footTop);
  const hand = rtl ? '"Amatic SC", Assistant, sans-serif' : 'Caveat, Manrope, sans-serif';
  const nw = Math.round(W * 0.5);
  const P = 36;
  const size = rtl ? px(64) : px(58);
  ctx.font = `700 ${size}px ${hand}`;
  const lines = wrap(ctx, words.headline, nw - P * 2, 3);
  const nh = P * 2 + lines.length * size * 1.05 + (price ? size * 1.2 : 0) + 16;
  // The four corners of the photo, inset; the one with the least detail wins.
  const M = 56;
  const spots = [[M, top], [W - M - nw, top], [M, footTop - M - nh], [W - M - nw, footTop - M - nh]];
  const detail = ([x, y]) => {
    const d = ctx.getImageData(Math.max(0, x), Math.max(0, y), nw, Math.max(1, Math.round(nh))).data;
    let s = 0; let s2 = 0; let n = 0;
    for (let i = 0; i < d.length; i += 64) { const l = d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11; s += l; s2 += l * l; n += 1; }
    return s2 / n - (s / n) ** 2;
  };
  let [nx, ny] = spots.reduce((a, b) => (detail(b) < detail(a) ? b : a));
  // No plain corner (a busy photo, or one with its own words on it, like
  // Blazin' Boards' flyer, 2 Nov): the photo moves down and the note is
  // stuck along its top edge instead, covering only a sliver of it.
  if (detail([nx, ny]) > 400) {
    const py = Math.round(top + nh - 40);
    ctx.fillStyle = sideColour(imgs[0], 'top', '#FFFFFF');
    ctx.fillRect(0, 0, W, py + 2);
    photoInBox(ctx, imgs[0], 0, py, W, footTop - py);
    [nx, ny] = [rtl ? W - M - nw : M, top - 16];
  }
  part(ctx, 'words', [nx, ny, nw, nh], () => {
  ctx.save();
  ctx.translate(nx + nw / 2, ny + nh / 2);
  ctx.rotate(nx < W / 2 ? -0.035 : 0.035);
  ctx.shadowColor = 'rgba(0,0,0,.3)'; ctx.shadowBlur = 24; ctx.shadowOffsetY = 10;
  ctx.fillStyle = '#FFE66D';
  ctx.fillRect(-nw / 2, -nh / 2, nw, nh);
  ctx.shadowColor = 'transparent';
  ctx.fillStyle = 'rgba(255,255,255,.55)';
  ctx.fillRect(-70, -nh / 2 - 18, 140, 36);
  ctx.fillStyle = '#1F2937';
  ctx.textAlign = 'center';
  ctx.font = `700 ${size}px ${hand}`;
  let y = -nh / 2 + P;
  lines.forEach((l) => { y += size * 1.05; ctx.fillText(l, 0, y - size * 0.2); });
  if (price) {
    y += size * 1.2;
    ctx.fillStyle = '#B42318';
    ctx.fillText(price, 0, y - size * 0.2);
  }
  ctx.restore();
  });
}

// "Question" (9b.6): one of the owner's own questions and answers from
// their page, in a story-style question box over the photo's lower part.
function drawQuestion(canvas, { format, faq, cta, shortUrl, rtl, imgs, qr }) {
  const { ctx, W, H, body, px, top } = begin(canvas, format, rtl);
  const col = (PARTS && PARTS.col) || vividColour(imgs[0]);
  ctx.fillStyle = rgb(col);
  paintGround(ctx, W, H);
  const footTop = footBand(ctx, { W, H, format, rtl, cta, shortUrl, qr, body });
  if (imgs[0]) photoInBox(ctx, imgs[0], 0, 0, W, footTop, 0, rgb(col));
  const cw = W - 160;
  const P = 36;
  ctx.textAlign = 'center';
  ctx.direction = dirOf(faq.q, rtl);
  ctx.font = `700 ${px(42)}px ${body}`;
  const qLines = wrap(ctx, faq.q, cw - P * 2, 2);
  ctx.direction = dirOf(faq.a, rtl);
  ctx.font = `500 ${px(36)}px ${body}`;
  const aLines = wrap(ctx, faq.a, cw - P * 2, format === 'square' ? 2 : 3);
  const qH = P * 2 + qLines.length * px(52);
  const aH = P * 2 + aLines.length * px(48);
  const cy = Math.max(top, footTop - 48 - qH - aH);
  part(ctx, 'words', [80, cy, cw, qH + aH], () => {
  ctx.shadowColor = 'rgba(0,0,0,.3)'; ctx.shadowBlur = 30; ctx.shadowOffsetY = 10;
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.roundRect(80, cy, cw, qH + aH, 32);
  ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.fillStyle = rgb(col);
  ctx.beginPath();
  ctx.roundRect(80, cy, cw, qH, [32, 32, 0, 0]);
  ctx.fill();
  ctx.fillStyle = fg();
  ctx.direction = dirOf(faq.q, rtl);
  ctx.font = `700 ${px(42)}px ${body}`;
  qLines.forEach((l, i) => ctx.fillText(l, W / 2, cy + P + px(52) * (i + 1) - px(12)));
  ctx.fillStyle = INK;
  ctx.direction = dirOf(faq.a, rtl);
  ctx.font = `500 ${px(36)}px ${body}`;
  aLines.forEach((l, i) => ctx.fillText(l, W / 2, cy + qH + P + px(48) * (i + 1) - px(12)));
  });
  ctx.direction = rtl ? 'rtl' : 'ltr';
}

// The three made-for-you ads (Tzvi, 2 Nov 2026: the others are "very
// basic"). Each carries one idea from the Pinterest library
// (docs/inspo/pinterest-ads-2026-11-02, ad rules 9d), drawn from the
// owner's own photo, items and words, so nothing in them is invented.

// "Phone screen" (fake app screen, 3.6/5): the reader's phone lights up
// with a message from the business; their photo is the wallpaper.
function drawPhone(canvas, { format, words, name, price, cta, shortUrl, rtl, imgs, qr, nowLabel }) {
  const { ctx, W, H, body, top } = begin(canvas, format, rtl);
  const col = (PARTS && PARTS.col) || vividColour(imgs[0]);
  ctx.fillStyle = rgb(col);
  paintGround(ctx, W, H);
  const footTop = footBand(ctx, { W, H, format, rtl, cta, shortUrl, qr, body });
  // The phone stands on the foot band, its bottom cut by it, the way a
  // hand holds one up.
  const ph = footTop - top + 60;
  const pw = Math.min(W - 160, Math.round(ph * 0.6));
  const x = (W - pw) / 2;
  const y = top;
  part(ctx, 'product', [x, y, pw, footTop - y], () => {
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, W, footTop);
  ctx.clip();
  ctx.shadowColor = 'rgba(0,0,0,.35)'; ctx.shadowBlur = 60; ctx.shadowOffsetY = 20;
  ctx.fillStyle = '#0B0B0F';
  ctx.beginPath();
  ctx.roundRect(x, y, pw, ph, 64);
  ctx.fill();
  ctx.shadowColor = 'transparent';
  const B = 16;
  const sx = x + B; const sy = y + B; const sw = pw - B * 2; const sh = ph - B * 2;
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(sx, sy, sw, sh, 50);
  ctx.clip();
  ctx.fillStyle = rgb(col.map((v) => v * 0.55));
  ctx.fillRect(sx, sy, sw, sh);
  // The clock on top, the message under the photo: neither covers it.
  ctx.fillStyle = '#FFFFFF';
  ctx.textAlign = 'center';
  ctx.direction = 'ltr';
  ctx.font = `300 ${Math.round(sw * 0.24)}px ${body}`;
  const clockY = sy + 36 + Math.round(sw * 0.22);
  ctx.fillText('9:41', W / 2, clockY);
  ctx.direction = rtl ? 'rtl' : 'ltr';
  const N = 22;
  const nw = sw - N * 2;
  const tSize = Math.max(30, Math.round(sw * 0.062));
  ctx.font = `700 ${tSize}px ${body}`;
  ctx.direction = dirOf(words.headline, rtl);
  const tLines = wrap(ctx, words.headline, nw - 56, 3);
  ctx.direction = rtl ? 'rtl' : 'ltr';
  const sub = [price, words.points[0]].filter(Boolean).join(' · ');
  const nh = 28 + tSize + 20 + tLines.length * tSize * 1.25 + (sub ? tSize * 1.3 : 0) + 24;
  const ny = Math.min(sy + sh - nh - 90, footTop - nh - 40);
  const photoTop = clockY + 40;
  if (imgs[0] && ny - photoTop > 80) photoInBox(ctx, imgs[0], sx, photoTop, sw, ny - 24 - photoTop, 0, rgb(col.map((v) => v * 0.55)));
  ctx.fillStyle = 'rgba(255,255,255,.93)';
  ctx.beginPath();
  ctx.roundRect(sx + N, ny, nw, nh, 30);
  ctx.fill();
  const ix = rtl ? sx + N + nw - 28 - tSize : sx + N + 28;
  ctx.fillStyle = rgb(col);
  ctx.beginPath();
  ctx.roundRect(ix, ny + 24, tSize, tSize, 8);
  ctx.fill();
  ctx.fillStyle = '#FFFFFF';
  ctx.textAlign = 'center';
  ctx.font = `800 ${Math.max(30, Math.round(tSize * 0.6))}px ${body}`;
  ctx.fillText((name || '?').trim()[0].toUpperCase(), ix + tSize / 2, ny + 24 + tSize * 0.72);
  ctx.textAlign = rtl ? 'right' : 'left';
  const tx = rtl ? sx + N + nw - 28 : sx + N + 28;
  ctx.fillStyle = MUTED;
  ctx.font = `600 ${Math.max(30, Math.round(tSize * 0.75))}px ${body}`;
  ctx.direction = dirOf(name, rtl);
  ctx.fillText(wrap(ctx, (name || '').toUpperCase(), nw - tSize - 160, 1)[0] || '', rtl ? ix - 16 : ix + tSize + 16, ny + 24 + tSize * 0.78);
  ctx.direction = rtl ? 'rtl' : 'ltr';
  ctx.textAlign = rtl ? 'left' : 'right';
  ctx.fillText(nowLabel, rtl ? sx + N + 28 : sx + N + nw - 28, ny + 24 + tSize * 0.78);
  ctx.textAlign = rtl ? 'right' : 'left';
  let ty = ny + 28 + tSize + 20;
  ctx.fillStyle = INK;
  ctx.font = `700 ${tSize}px ${body}`;
  ctx.direction = dirOf(words.headline, rtl);
  tLines.forEach((l) => { ty += tSize * 1.25; ctx.fillText(l, tx, ty - tSize * 0.25); });
  ctx.direction = rtl ? 'rtl' : 'ltr';
  if (sub) {
    ctx.fillStyle = '#374151';
    ctx.font = `500 ${Math.max(30, Math.round(tSize * 0.9))}px ${body}`;
    ctx.fillText(wrap(ctx, sub, nw - 56, 1)[0], tx, ty + tSize * 1.05);
  }
  ctx.restore();
  ctx.fillStyle = '#0B0B0F';
  ctx.beginPath();
  ctx.roundRect(W / 2 - 60, sy + 14, 120, 34, 17);
  ctx.fill();
  ctx.restore();
  });
}

// A torn edge across the ad, the same every time for the same width.
function tornEdge(W, y, seed, amp = 16) {
  let s = seed;
  const rnd = () => { s = (s * 9301 + 49297) % 233280; return s / 233280; };
  const pts = [];
  for (let x = -20; x <= W + 20; x += 18 + rnd() * 22) pts.push([x, y + (rnd() - 0.5) * 2 * amp]);
  return pts;
}

function paperPiece(ctx, W, edge, side, fill, H) {
  const path = (pts, dy) => {
    ctx.beginPath();
    ctx.moveTo(-20, side === 'top' ? -20 : H + 20);
    pts.forEach(([x, y]) => ctx.lineTo(x, y + dy));
    ctx.lineTo(W + 20, side === 'top' ? -20 : H + 20);
    ctx.closePath();
  };
  // The paper's white core shows along a tear, a little past the colour.
  const core = edge.map(([x, y], i) => [x, y + (side === 'top' ? 1 : -1) * (6 + ((i * 7) % 5) * 2)]);
  ctx.shadowColor = 'rgba(0,0,0,.35)'; ctx.shadowBlur = 24; ctx.shadowOffsetY = side === 'top' ? 8 : -8;
  ctx.fillStyle = '#F4F1EA';
  path(core, 0);
  ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.fillStyle = fill;
  path(edge, 0);
  ctx.fill();
}

// "Torn paper" (picture inside the scene, 3.7/5): a page in the business's
// own colour torn open, and through the tear, their photo.
function drawTorn(canvas, { format, words, eyebrow, price, cta, shortUrl, rtl, imgs, qr }) {
  const { ctx, W, H, body, head, px, top } = begin(canvas, format, rtl);
  const col = (PARTS && PARTS.col) || vividColour(imgs[0]);
  const PAD = 64;
  const textW = W - PAD * 2;
  const start = rtl ? W - PAD : PAD;
  ctx.font = `700 ${px(84)}px ${head}`;
  const lines = wrap(ctx, words.headline, textW, 3);
  const textH = px(40) + lines.length * px(96) + (price ? px(64) + 28 : 0);
  const QR = format === 'square' ? 150 : 170;
  const footH = (format === 'story' ? 230 : 0) + QR + 80;
  const tearTop = top + textH + 56;
  const tearBot = H - footH - 30;
  ctx.fillStyle = '#FFFFFF';
  paintGround(ctx, W, H);
  if (imgs[0]) photoInBox(ctx, imgs[0], 0, tearTop - 30, W, tearBot - tearTop + 60, 0, '#FFFFFF');
  paperPiece(ctx, W, tornEdge(W, tearTop, 7), 'top', rgb(col), H);
  paperPiece(ctx, W, tornEdge(W, tearBot, 31, 12), 'bottom', rgb(col), H);
  let y = top;
  part(ctx, 'words', [PAD, y, textW, textH], () => {
    ctx.textAlign = rtl ? 'right' : 'left';
    ctx.fillStyle = fgSoft();
    ctx.font = `600 ${px(30)}px ${body}`;
    ctx.fillText(wrap(ctx, eyebrow, textW, 1)[0] || '', start, y + px(30));
    y += px(40);
    ctx.fillStyle = fg();
    ctx.font = `700 ${px(84)}px ${head}`;
    lines.forEach((l) => { y += px(96); keyLine(ctx, l, start, y - px(20), words.key, colAccent()); });
    if (price) pricePill(ctx, { price, x: start, y: y + 28, h: px(64), maxW: textW, rtl, size: px(38), W, ...pillOn(col) });
  });
  ctx.textAlign = rtl ? 'right' : 'left';
  drawFooter(ctx, { W, PAD, QR, rtl, dark: !inkOnCol(), cta, shortUrl, qr, body, px: (n) => n,
    start, textW, bottom: H - (format === 'story' ? 230 : 0) - 40 });
}

// The three made from the product cut out of its photo (utils/cutout.py),
// from the second look at the library (ad rules 9e): one product, huge,
// on one quiet ground, its own name and its own price once.
const CREAM = '#F6EFE4';

// The colour looks a layout can be drawn in (Tzvi, 3 Nov 2026: a gallery
// needs more than twelve ads). "own" takes the product's strongest colour,
// so no two businesses look alike; the others are fixed palettes.
export const LOOKS = ['own', 'cream', 'night', 'sun', 'navy'];
// Borrowed from the ad tools (Tzvi, 3 Nov 2026): Canva's brand kit becomes
// a "brand" look in the business's own brand colour, when it has set one,
// and its seasonal templates become a look for the next chag, offered in
// the weeks before it (nextHoliday).
export const HOLIDAYS = ['rosh', 'chanukah', 'purim', 'pesach', 'shavuot'];
const hexRgb = (h) => (/^#?[0-9a-f]{6}$/i.test(h || '') ? [0, 2, 4].map((i) => parseInt(h.replace('#', '').slice(i, i + 2), 16)) : null);
// Whether words in the owner's colour are lost on what is behind them. The
// pixels of a word piece that are not the word colour are its background;
// their middle brightness against the word colour must reach 3:1 (large
// text). Returns black or white, whichever would read, or null when fine.
function lostWords(canvas, boxes, ink) {
  const c = hexRgb(ink);
  if (!c) return null;
  const ctx = canvas.getContext('2d');
  const L = lum(c);
  for (const name of ['word', 'words', 'name']) {
    const b = boxes[name];
    if (!b) continue;
    const x = Math.max(0, Math.floor(b[0]));
    const y = Math.max(0, Math.floor(b[1]));
    const w = Math.min(canvas.width - x, Math.ceil(b[2]));
    const h = Math.min(canvas.height - y, Math.ceil(b[3]));
    if (w < 4 || h < 4) continue;
    const d = ctx.getImageData(x, y, w, h).data;
    const ls = [];
    for (let i = 0; i < d.length; i += 16) {
      if (Math.abs(d[i] - c[0]) + Math.abs(d[i + 1] - c[1]) + Math.abs(d[i + 2] - c[2]) > 60) ls.push(lum([d[i], d[i + 1], d[i + 2]]));
    }
    // Hardly anything but the word colour: the words sit on their own colour.
    let bgL = L;
    if (ls.length > (d.length / 16) * 0.25) { ls.sort((p, q) => p - q); bgL = ls[ls.length >> 1]; }
    if ((Math.max(L, bgL) + 0.05) / (Math.min(L, bgL) + 0.05) < 3) return bgL > 0.18 ? INK : '#FFFFFF';
  }
  return null;
}

// Whether words on this ground read better in ink than in white.
const lightGround = (c) => (lum(c) + 0.05) / (lum([17, 24, 39]) + 0.05) > 1.05 / (lum(c) + 0.05);
// The fixed designs' words, on a colour the owner picked.
const inkOnCol = () => !!(PARTS && PARTS.col && lightGround(PARTS.col));
const fg = () => (inkOnCol() ? INK : '#FFFFFF');
const fgSoft = () => (inkOnCol() ? 'rgba(17,24,39,.75)' : 'rgba(255,255,255,.8)');
const pillOn = (col) => (inkOnCol() ? { bg: INK, fg: '#FFFFFF' } : { bg: '#FFFFFF', fg: rgb(col) });

function lookOf(name, brand, img) {
  const col = vividColour(img);
  const own = rgb(col);
  // The colour the owner chose is the colour on the ad, exactly and flat
  // (Tzvi, 6 Nov 2026: "isnt matching the color i chose"). It used to be
  // darkened until white words passed; now the words go black or white.
  const b = hexRgb(brand) || col;
  const inkOn = lightGround(b);
  const L = {
    brand: { bg: rgb(b), bg2: rgb(b), text: inkOn ? INK : '#FFFFFF', sub: inkOn ? 'rgba(17,24,39,.75)' : 'rgba(255,255,255,.8)', word: inkOn ? INK : '#FFFFFF',
      foot: INK, footDark: true, ring: inkOn ? '17,24,39' : '255,255,255', own: inkOn ? INK : rgb(b) },
    rosh: { bg: '#7A1022', bg2: '#3A0610', text: '#FFFFFF', sub: 'rgba(255,225,200,.85)', word: '#F5C542', foot: '#FFFFFF', footDark: false, ring: '245,197,66', own: '#7A1022' },
    chanukah: PARTS && PARTS.sceneLight
      ? { bg: '#EAF2FB', bg2: '#D6E6F7', text: INK, sub: '#3A5070', word: '#1F4E9A', foot: '#1F4E9A', footDark: true, ring: '31,78,154', own: '#1F4E9A' }
      : { bg: '#0E2A5C', bg2: '#06142E', text: '#FFFFFF', sub: 'rgba(220,235,255,.8)', word: '#F5C542', foot: '#FFFFFF', footDark: false, ring: '245,197,66', own: '#0E2A5C' },
    purim: { bg: '#4B1F7A', bg2: '#22093F', text: '#FFFFFF', sub: 'rgba(235,220,255,.85)', word: '#FFD600', foot: '#FFFFFF', footDark: false, ring: '255,214,0', own: '#4B1F7A' },
    pesach: { bg: '#EAF4E1', bg2: '#D5E8C4', text: INK, sub: '#4B5D3A', word: '#2F6B2F', foot: '#2F6B2F', footDark: true, ring: '47,107,47', own: '#2F6B2F' },
    shavuot: { bg: '#F4EBD0', bg2: '#E8D9A8', text: INK, sub: '#6B5B2E', word: '#4C7A2E', foot: '#4C7A2E', footDark: true, ring: '76,122,46', own: '#4C7A2E' },
    own: { bg: own, bg2: rgb(col.map((v) => v * 0.25)), text: '#FFFFFF', sub: 'rgba(255,255,255,.8)', word: '#FFFFFF', foot: INK, footDark: true, ring: '255,230,220', own },
    cream: { bg: CREAM, bg2: '#EADFCB', text: INK, sub: '#786E64', word: own, foot: own, footDark: true, ring: '17,24,39', own },
    night: { bg: '#17171A', bg2: '#000000', text: '#FFFFFF', sub: 'rgba(255,255,255,.7)', word: '#FFD600', foot: '#FFFFFF', footDark: false, ring: '255,214,0', own },
    sun: { bg: '#FFD600', bg2: '#F5B800', text: INK, sub: 'rgba(17,24,39,.7)', word: INK, foot: INK, footDark: true, ring: '17,24,39', own },
    navy: { bg: '#123B57', bg2: '#08192A', text: '#FFFFFF', sub: 'rgba(220,235,255,.8)', word: '#FFD600', foot: '#FFFFFF', footDark: false, ring: '220,235,255', own },
  }[name] || null;
  // The owner's word colour, when they picked one.
  return L && PARTS && PARTS.ink ? { ...L, text: PARTS.ink, word: PARTS.ink } : L;
}

// Fonts an owner can pick, each with Hebrew letters too (Google Fonts).
export const FONTS = [
  ['Manrope', 'Assistant'], ['Rubik', 'Rubik'], ['Heebo', 'Heebo'], ['Secular One', 'Secular One'],
  ['Suez One', 'Suez One'], ['Frank Ruhl Libre', 'Frank Ruhl Libre'], ['Amatic SC', 'Amatic SC'], ['Varela Round', 'Varela Round'],
];
export const FONT_URL = 'https://fonts.googleapis.com/css2?family=Rubik:wght@500;800&family=Heebo:wght@500;800&family=Secular+One&family=Suez+One&family=Amatic+SC:wght@700&family=Varela+Round&display=swap';

// The chag whose day falls within the next five weeks (or began this week),
// read from the browser's own Hebrew calendar, so no dates are typed in.
export function nextHoliday(today = new Date()) {
  const f = new Intl.DateTimeFormat('en-u-ca-hebrew', { month: 'long', day: 'numeric' });
  const day = { 'Tishri 1': 'rosh', 'Kislev 25': 'chanukah', 'Adar 14': 'purim', 'Adar II 14': 'purim', 'Nisan 15': 'pesach', 'Sivan 6': 'shavuot' };
  for (let i = -7; i <= 35; i += 1) {
    const d = new Date(today.getTime() + i * 86400000);
    const [n, m] = f.format(d).split(' ').reduce((acc, w) => (/^\d+$/.test(w) ? [w, acc[1]] : [acc[0], acc[1] ? `${acc[1]} ${w}` : w]), ['', '']);
    if (day[`${m} ${n}`]) return day[`${m} ${n}`];
  }
  return null;
}

// A ribbon across the top corner with the chag greeting. Not on a status,
// whose corners WhatsApp covers with the name and the close button.
function holidayRibbon(canvas, format, text, rtl) {
  if (!text || format === 'story') return;
  const ctx = canvas.getContext('2d');
  const W = canvas.width;
  ctx.save();
  ctx.translate(rtl ? 0 : W, 0);
  ctx.rotate(rtl ? -Math.PI / 4 : Math.PI / 4);
  ctx.fillStyle = '#F5C542';
  ctx.shadowColor = 'rgba(0,0,0,.25)'; ctx.shadowBlur = 12;
  ctx.fillRect(-260, 120, 520, 64);
  ctx.shadowColor = 'transparent';
  ctx.fillStyle = INK;
  ctx.textAlign = 'center';
  ctx.direction = dirOf(text, rtl);
  ctx.font = `800 30px ${bodyFont(rtl)}`;
  ctx.fillText(wrap(ctx, text, 330, 1)[0] || '', 0, 163);
  ctx.restore();
}
const footTopOf = (format, H) => H - (format === 'story' ? 230 : 0) - (format === 'square' ? 150 : 170) - 80;

// Drag and drop (Tzvi, 4 Nov 2026: "drag and drop like when you make a
// html"). The gallery layouts draw their movable pieces (the product, the
// price, the words) through part(): it moves and scales a piece by what the
// owner dragged (moves[name] = {x, y, s}) and notes where each piece ended
// up (boxes), which the preview uses to know what was grabbed. render()
// sets PARTS for the one drawing it is making; drawing is synchronous.
let PARTS = null;
// The design's ground. With a background photo picked, the photo fills the ad
// under a veil of the design's own colour, so its words keep reading.
// Holiday scenes (Tzvi, 8 Nov 2026: "when i click chanukah the background isnt chanukah themed"): an empty
// photographed set made once per holiday and shape (docs/ads/gen/scenes), the owner's real product laid on it.
export const SCENES = { chanukah: ['chanukah-night', 'chanukah-light'] };
// Where a product stands on each set, as a share of the set picture's height: the middle of the tabletop,
// read off each picture (Tzvi, 8 Nov 2026: "the bagels should be sitting on the bakery table like a product photo").
const FLOOR = {
  'chanukah-night': { square: 0.82, feed: 0.82, story: 0.78 }, 'chanukah-light': { square: 0.7, feed: 0.67, story: 0.68 },
};
const SCENE_FILES = new Set(['chanukah-night', 'chanukah-light']);
// The bright set for these layouts, the night set for the rest, so a holiday gallery is not one picture repeated.
const LIGHT_SCENE = new Set(['phonepop', 'notify', 'toggle', 'mirror', 'post', 'reasons', 'moment', 'split', 'labels']);
// The menorah's lights drawn, not generated: generated menorahs came with 7 or 11 branches. Nine soft flames out
// of focus behind the product, eight in a row and the shamash raised in the middle.
function menorahLights(ctx, W, H, rtl) {
  const n = 9;
  const span = W * 0.34;
  const x0 = rtl ? W * 0.08 : W * 0.92 - span;
  const y = H * (H > 1500 ? 0.3 : 0.33);
  ctx.save();
  for (let i = 0; i < n; i += 1) {
    const x = x0 + (span * i) / (n - 1);
    const fy = y - (i === 4 ? W * 0.045 : 0);
    const g = ctx.createRadialGradient(x, fy, 0, x, fy, W * 0.034);
    g.addColorStop(0, 'rgba(255,236,190,.95)');
    g.addColorStop(0.35, 'rgba(255,196,110,.55)');
    g.addColorStop(1, 'rgba(255,170,80,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, fy, W * 0.034, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}
// A holiday on the owner's own design (Tzvi, 24 Nov 2026: "choose a specific design they like and then add a
// festive feel like add chanukah themed things around the page not just a strip"). The design, its colour and its
// words stay as picked; real-looking props, photographed alone and cut out (docs/ads/gen/scenes/decor.py), are tucked
// into its edges and corners where nothing is written, the ground gets soft holiday lights, and a few sparkles go in
// the empty spaces. Holidays with no props yet keep only the full holiday look.
export const DECOR = { chanukah: ['dreidel', 'sufganiya', 'gelt', 'gift'] };
const DECOR_GLOW = { chanukah: ['255,214,120', '150,190,255'] };
const seeded = (key) => {
  let s = [...key].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
};
function festiveGround(ctx, W, H, holiday) {
  const cols = DECOR_GLOW[holiday];
  if (!cols) return;
  const rnd = seeded(`${holiday}${W}x${H}`);
  ctx.save();
  for (let i = 0; i < 16; i += 1) {
    const x = rnd() * W;
    const y = rnd() * H;
    const r = W * (0.025 + rnd() * 0.05);
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    const c = cols[i % cols.length];
    g.addColorStop(0, `rgba(${c},.32)`);
    g.addColorStop(0.6, `rgba(${c},.12)`);
    g.addColorStop(1, `rgba(${c},0)`);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}
// Where the props go: along the edges, half off the ad like props on a styled shoot, never on a word, the link, the
// code or the logo, and over at most a corner of the product. Worked out on the still, so in a moving ad they stay put.
function placeDecor(W, H, boxes, texts, pics, format, key, names, own = []) {
  const pad = 16;
  // The full photo design is often the owner's own flyer, with its own writing we cannot see: nothing goes on it.
  if (key.startsWith('fullphoto')) return { props: [], sparks: [] };
  const isPic = (n) => n === 'photo' || n.startsWith('product');
  const hard = [...texts, ...Object.entries(boxes).filter(([n]) => !isPic(n)).map(([, b]) => b)];
  // Pictures the design draws (tiles, photos), but not one filling most of the ad: that is its ground.
  const soft = [...Object.entries(boxes).filter(([n]) => isPic(n)).map(([, b]) => b),
    ...pics.filter((b) => b[2] * b[3] < W * H * 0.6 && b[2] > 60 && b[3] > 60)];
  const inter = (r, b) => Math.max(0, Math.min(r[0] + r[2], b[0] + b[2] + pad) - Math.max(r[0], b[0] - pad))
    * Math.max(0, Math.min(r[1] + r[3], b[1] + b[3] + pad) - Math.max(r[1], b[1] - pad));
  const seen = (r) => [Math.max(0, r[0]), Math.max(0, r[1]), Math.min(W, r[0] + r[2]) - Math.max(0, r[0]), Math.min(H, r[1] + r[3]) - Math.max(0, r[1])];
  const y0 = format === 'story' ? H * 0.09 : 0;
  const y1 = format === 'story' ? H * 0.88 : H;
  const fits = (r) => {
    const v = seen(r);
    const area = v[2] * v[3];
    return area > 0 && hard.every((b) => inter(v, b) === 0) && soft.every((b) => inter(v, b) < area * 0.3);
  };
  const rnd = seeded(key);
  const order = names.slice();
  for (let i = order.length - 1; i > 0; i -= 1) { const j = Math.floor(rnd() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
  // The business's own other products among the holiday's (the real product in the hero's hands, docs/inspo): a
  // bakery's pastries beside the dreidel, so the ad is theirs and the holiday's at once.
  own.forEach((n, i) => order.splice(1 + i * 2, 0, n));
  const spots = [];
  for (const s of [0.26, 0.21, 0.16, 0.13]) {
    const sz = W * s;
    const off = sz * 0.3; // how far a prop hangs off the edge
    for (let f = 0; f <= 1.0001; f += 0.0625) {
      const x = f * (W - sz);
      const y = y0 + f * (y1 - y0 - sz);
      spots.push([x, y0 - off, sz], [x, y1 - sz + off, sz], [-off, y, sz], [W - sz + off, y, sz]);
    }
  }
  // Corners first, then the middles of the sides.
  const corner = (p) => Math.min(Math.hypot(p[0], p[1] - y0), Math.hypot(W - p[0] - p[2], p[1] - y0),
    Math.hypot(p[0], y1 - p[1] - p[2]), Math.hypot(W - p[0] - p[2], y1 - p[1] - p[2]));
  spots.sort((p, q) => q[2] - p[2] || corner(p) - corner(q));
  const out = [];
  for (const p of spots) {
    if (out.length >= Math.min(own.length ? 5 : 4, order.length)) break;
    const r = [p[0], p[1], p[2], p[2]];
    if (!fits(r) || out.some((o) => inter(r, [o.x, o.y, o.s, o.s]) > 0)) continue;
    const name = order[out.length];
    // Their own product is never mirrored (its label would read backwards) and barely tilted.
    const mine = name.startsWith('own:');
    out.push({ name, x: p[0], y: p[1], s: p[2], rot: (rnd() - 0.5) * (mine ? 0.12 : 0.4), flip: !mine && p[0] + p[2] / 2 > W / 2 });
  }
  // Sparkles in the empty spaces, anywhere on the ad.
  const sparks = [];
  for (let i = 0; i < 80 && sparks.length < 9; i += 1) {
    const sz = W * (0.018 + rnd() * 0.022);
    const r = [rnd() * (W - sz), y0 + rnd() * (y1 - y0 - sz), sz, sz];
    if (fits(r) && soft.every((b) => inter(r, b) === 0) && out.every((o) => inter(r, [o.x, o.y, o.s, o.s]) === 0)) sparks.push(r);
  }
  return { props: out, sparks };
}
function sparkle(ctx, x, y, r) {
  ctx.beginPath();
  for (let i = 0; i < 8; i += 1) {
    const a = (i * Math.PI) / 4;
    const d = i % 2 ? r * 0.22 : r;
    ctx.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d);
  }
  ctx.closePath();
  ctx.fill();
}
function paintDecor(ctx, at, imgs) {
  ctx.save();
  for (const p of at.props) {
    const img = imgs[p.name];
    if (!img) continue;
    const k = Math.min(p.s / img.naturalWidth, p.s / img.naturalHeight);
    const w = img.naturalWidth * k;
    const h = img.naturalHeight * k;
    ctx.save();
    ctx.translate(p.x + p.s / 2, p.y + p.s / 2);
    ctx.rotate(p.rot);
    if (p.flip) ctx.scale(-1, 1);
    ctx.shadowColor = 'rgba(0,0,0,.35)';
    ctx.shadowBlur = 26;
    ctx.shadowOffsetY = 12;
    ctx.drawImage(img, -w / 2, -h / 2, w, h);
    ctx.restore();
  }
  ctx.shadowColor = 'rgba(255,214,120,.9)';
  ctx.shadowBlur = 14;
  ctx.fillStyle = '#FFF3C4';
  for (const r of at.sparks) sparkle(ctx, r[0] + r[2] / 2, r[1] + r[3] / 2, r[2] / 2);
  ctx.restore();
}
function paintScene(ctx, W, H, img) {
  // Made for this shape. The feed set is 3:4 against the feed's 4:5: it fills the width and loses a strip of
  // plain wall at the top, never the table or its props (extending the sides showed as dark bars).
  const k = W / img.naturalWidth;
  const w = img.naturalWidth * k;
  const h = img.naturalHeight * k;
  // The set sits at the bottom, then moves up or down so its tabletop is where the product stands. What that
  // uncovers is the set's own wall (above) or table front (below), extended in their colours.
  const top0 = H - h;
  const off = PARTS.sceneAt && PARTS.sceneFloor ? Math.max(-H * 0.3, Math.min(H * 0.3, PARTS.sceneAt - (top0 + PARTS.sceneFloor * h))) : 0;
  const top = top0 + off;
  if (top > 0) {
    ctx.fillStyle = sideColour(img, 'top', '#000');
    ctx.fillRect(0, 0, W, top + 2);
  }
  if (top + h < H) {
    ctx.fillStyle = sideColour(img, 'bottom', '#000');
    ctx.fillRect(0, top + h - 2, W, H - top - h + 2);
  }
  ctx.drawImage(img, (W - w) / 2, top, w, h);
  if (PARTS.sceneLights) menorahLights(ctx, W, H, PARTS.sceneRtl);
  // A little shade where the words go, so they read on any set.
  const g = ctx.createLinearGradient(0, 0, 0, H * 0.45);
  g.addColorStop(0, PARTS.sceneLight ? 'rgba(255,255,255,.45)' : 'rgba(0,0,0,.35)');
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H * 0.45);
}
function paintGround(ctx, W, H) {
  if (PARTS && PARTS.scene) { paintScene(ctx, W, H, PARTS.scene); return; }
  ctx.fillRect(0, 0, W, H);
  const img = PARTS && PARTS.photo;
  if (!img) { if (PARTS && PARTS.festive) festiveGround(ctx, W, H, PARTS.festive); return; }
  const k = Math.max(W / img.naturalWidth, H / img.naturalHeight);
  const w = img.naturalWidth * k;
  const h = img.naturalHeight * k;
  ctx.drawImage(img, (W - w) / 2, (H - h) / 2, w, h);
  ctx.globalAlpha = 0.62;
  ctx.fillRect(0, 0, W, H);
  ctx.globalAlpha = 1;
  if (PARTS.festive) festiveGround(ctx, W, H, PARTS.festive);
}
function isMoved(name) {
  const m = PARTS && PARTS.moves[name];
  return !!m && (m.x !== 0 || m.y !== 0 || m.s !== 1);
}
// Moving ads (Tzvi, 6 Nov 2026: "so its not just a static ad"). With PARTS.anim set, part() plays each piece's
// way in at anim.t seconds. Everything is back in place by MOVE_ENDS, so the ad ends as the still (rules A10).
const MOVE_ENDS = 3.6;
// It opens on one word, big, on the ad's own colour (the "HEAT." and "HOLD MY RED BULL" openers in
// docs/inspo/ad-videos-2026-11-07), which then gives way to the ad as its pieces arrive.
const HOOK = 1;
const VIDEO_SECONDS = 6.5;
function hookCard(ctx, W, H, anim, a) {
  const words = a.words || {};
  const word = (words.key && words.headline?.includes(words.key) ? words.key
    : (words.headline || '').split(/\s+/).sort((p, q) => q.length - p.length)[0] || '').replace(/[?.!,:]+$/, '');
  ctx.save();
  ctx.globalAlpha = anim.cover;
  ctx.fillStyle = anim.ground || INK;
  ctx.fillRect(0, 0, W, H);
  const body = bodyFont(a.rtl);
  ctx.direction = dirOf(word, a.rtl);
  ctx.textAlign = 'center';
  let size = 380;
  ctx.font = `800 ${size}px ${body}`;
  while (size > 60 && ctx.measureText(word).width > W * 0.88) { size -= 8; ctx.font = `800 ${size}px ${body}`; }
  ctx.fillStyle = anim.groundLight ? INK : '#FFFFFF';
  ctx.translate(W / 2, H / 2);
  const s = 1 + (1 - anim.cover) * 0.25;
  ctx.scale(s, s);
  ctx.fillText(word, 0, size * 0.35);
  ctx.restore();
}
const progress = (t, from, len) => Math.max(0, Math.min(1, (t - from) / len));
const easeOut = (p) => 1 - (1 - p) ** 3;
const easeBack = (p) => 1 + 2.7 * (p - 1) ** 3 + 1.7 * (p - 1) ** 2;
// Each design's own event; the rest drop in. The product is on the first frame: a chat shows that frame before anyone plays it.
const PRODUCT_MOVE = {
  ring: (t) => ({ r: (t < 0.6 || (t > 0.9 && t < 1.5) ? Math.sin(t * 40) * 0.05 : 0) }),
  shrink: (t) => ({ s: 1 + (1 - easeOut(progress(t, 0, 0.8))) * 0.9 }),
  pop: (t) => ({ s: 0.45 + 0.55 * easeBack(progress(t, 0, 0.7)) }),
  rise: (t, w, h) => ({ y: (1 - easeBack(progress(t, 0, 0.7))) * h * 0.35 }),
  side: (t, w, h, rtl) => ({ x: (1 - easeBack(progress(t, 0, 0.7))) * w * 0.6 * (rtl ? -1 : 1) }),
  drop: (t, w, h, rtl, H) => ({ y: (easeBack(progress(t, 0, 0.7)) - 1) * H * 0.16 }),
};
const PRODUCT_MOVE_OF = { calling: 'ring', giant: 'shrink', phonepop: 'pop', behind: 'rise', mirror: 'rise', split: 'side', versus: 'side' };
function pieceMove(name, { t, layout, rtl }, w, h, H) {
  if (name.startsWith('product')) return PRODUCT_MOVE[PRODUCT_MOVE_OF[layout] || 'drop'](t, w, h, rtl, H);
  if (name === 'price') {
    const p = progress(t, 1.25, 0.4);
    // Once more when all has landed: it is what the eye should end on.
    return { alpha: p > 0 ? 1 : 0, s: Math.max(0.01, easeBack(p)) * (1 + Math.sin(progress(t, 3.1, 0.5) * Math.PI) * 0.12) };
  }
  if (name === 'word') {
    const p = progress(t, 0, 0.5);
    return { alpha: 0.3 + 0.7 * p, s: 1 + (1 - easeOut(p)) * 0.35 };
  }
  if (name === 'qr' || name === 'logo' || name === 'link' || name === 'name' || name === 'labels' || name === 'review' || name === 'deal' || name === 'extra') {
    const p = progress(t, { qr: 1.55, logo: 1.45, link: 1.7, name: 1.1, labels: 0.9, review: 1.9, deal: 1.4, extra: 1.3 }[name], 0.4);
    return { alpha: p, y: (1 - easeOut(p)) * 60 };
  }
  return null;
}
// The words land one at a time, however the design lays them out: every line it writes goes through here.
function wordByWord(ctx, A, draw) {
  const write = CanvasRenderingContext2D.prototype.fillText;
  const LAND = 0.2;
  ctx.fillText = (text, x, y) => {
    const delay = Math.min(0.12, 1.2 / (A.total || 1));
    const bits = String(text).split(/(?<=\s)/);
    const first = A.n;
    A.n += bits.length;
    // The first word is there from the first frame.
    if (A.t >= (A.n - 1) * delay) { write.call(ctx, text, x, y); return; }
    const rtl = ctx.direction === 'rtl';
    const total = ctx.measureText(text).width;
    const al = ctx.textAlign;
    const fromRight = al === 'right' || (al === 'start' && rtl) || (al === 'end' && !rtl);
    const left = al === 'center' ? x - total / 2 : (fromRight ? x - total : x);
    let done = 0;
    bits.forEach((bit, i) => {
      const width = ctx.measureText(bit).width;
      const p = progress(A.t, (first + i) * delay - LAND, LAND);
      if (p > 0) {
        ctx.save();
        ctx.beginPath();
        ctx.rect((rtl ? left + total - done - width : left + done) - 2, y - 4000, width + 4, 8000);
        ctx.clip();
        ctx.globalAlpha *= p;
        write.call(ctx, text, x, y + (1 - easeOut(p)) * 26);
        ctx.restore();
      }
      done += width;
    });
  };
  try { draw(); } finally { delete ctx.fillText; }
}
function part(ctx, name, [x, y, w, h], draw, { later = false, minScale = 0.3 } = {}) {
  const raw = (PARTS && PARTS.moves[name]) || { x: 0, y: 0, s: 1 };
  const moved = isMoved(name);
  const cx = x + w / 2;
  const cy = y + h / 2;
  let m = raw;
  // Words, price and code stay whole on the picture and clear of what a status
  // covers (rules 8). Only once moved: nothing shifts in a design left as made.
  if (moved && !name.startsWith('product')) {
    const sc = Math.max(minScale, Math.min(3, raw.s));
    const W = ctx.canvas.width;
    const H = ctx.canvas.height;
    const hold = (v, half, lo, hi) => (lo + half > hi - half ? (lo + hi) / 2 : Math.max(lo + half, Math.min(hi - half, v)));
    m = {
      s: sc,
      x: hold(cx + raw.x, (w * sc) / 2, 0, W) - cx,
      y: hold(cy + raw.y, (h * sc) / 2, H === 1920 ? STORY_TOP : 0, H === 1920 ? H - 250 : H) - cy,
    };
  }
  const paint = () => {
    const A = PARTS && PARTS.anim;
    const go = (A && pieceMove(name, A, w, h, ctx.canvas.height)) || {};
    if (go.alpha === 0) return;
    ctx.save();
    if (go.alpha !== undefined) ctx.globalAlpha *= go.alpha;
    ctx.translate(cx + m.x + (go.x || 0), cy + m.y + (go.y || 0));
    if (go.r) ctx.rotate(go.r);
    ctx.scale(m.s * (go.s || 1), m.s * (go.s || 1));
    ctx.translate(-cx, -cy);
    if (A && name === 'words') wordByWord(ctx, A, draw);
    else draw();
    ctx.restore();
  };
  // A moved code goes over whatever the design draws after its foot band.
  if (later && moved && PARTS) PARTS.later.push(paint);
  else paint();
  // The last three are where it really is, so the next drag starts from there.
  if (PARTS) PARTS.boxes[name] = [cx + m.x - (w * m.s) / 2, cy + m.y - (h * m.s) / 2, w * m.s, h * m.s, m.x, m.y, m.s];
}

// The round price sticker: the price of the item in the picture, "from"
// only when that item is the cheapest one the business sells (9e.8).
const nameAndPrice = (item) => [item.name, item.size, item.priceText].filter(Boolean).join(', ');
function sticker(ctx, given) {
  if (!given.item?.priceText) return; // the site itself has no price
  // Big enough that "from" stays 30px, the smallest text an ad may have (rules 8).
  const opts = { ...given, r: Math.max(given.r, 94) };
  part(ctx, 'price', [opts.x - opts.r, opts.y - opts.r, opts.r * 2, opts.r * 2], () => drawSticker(ctx, opts));
}
// Whether the ground just outside the sticker is yellow too, where a yellow
// sticker would vanish. Read in the picture's own pixels, through any move.
function onYellow(ctx, x, y, r) {
  try {
    const m = ctx.getTransform();
    const c = m.transformPoint(new DOMPoint(x, y));
    const k = Math.hypot(m.a, m.b) * r * 1.15;
    let n = 0;
    let hit = 0;
    for (let i = 0; i < 16; i += 1) {
      const px = Math.round(c.x + Math.cos((i / 8) * Math.PI) * k);
      const py = Math.round(c.y + Math.sin((i / 8) * Math.PI) * k);
      if (px < 0 || py < 0 || px >= ctx.canvas.width || py >= ctx.canvas.height) continue;
      const d = ctx.getImageData(px, py, 1, 1).data;
      n += 1;
      if (Math.abs(d[0] - 255) + Math.abs(d[1] - 214) + d[2] < 150) hit += 1;
    }
    return n > 0 && hit / n > 0.4;
  } catch {
    return false;
  }
}
function drawSticker(ctx, { x, y, r, item, fromWord, body }) {
  // Yellow, or black with white words where the ground is yellow too.
  // Read once where it ends up, so a moving sticker does not change colour on the way.
  const A = PARTS && PARTS.anim;
  const dark = A?.stickerDark ?? onYellow(ctx, x, y, r);
  if (A) A.stickerDark = dark;
  ctx.fillStyle = dark ? INK : '#FFD600';
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = dark ? '#FFFFFF' : INK;
  ctx.textAlign = 'center';
  ctx.direction = 'ltr';
  if (item.cheapest) {
    ctx.font = `600 ${Math.round(r * 0.32)}px ${body}`;
    ctx.direction = dirOf(fromWord, false); // "החל מ-" keeps its dash on the left
    ctx.fillText(fromWord, x, y - r * 0.22);
    ctx.direction = 'ltr';
  }
  ctx.font = `800 ${Math.round(r * (item.priceText.length > 5 ? 0.42 : 0.55))}px ${body}`;
  ctx.fillText(item.priceText, x, y + (item.cheapest ? r * 0.38 : r * 0.2));
  // How big it is, on a tag under the sticker ("Feeds 8 to 10"), so a price never stands without its size.
  if (item.size) {
    ctx.font = `700 30px ${body}`;
    ctx.direction = dirOf(item.size, false);
    const tw = ctx.measureText(item.size).width + 36;
    const ty = y + r + 10;
    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.roundRect(x - tw / 2, ty, tw, 46, 23);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText(item.size, x, ty + 33);
    ctx.direction = 'ltr';
  }
}

function shadowed(ctx, img, x0, y0, w, h, blur = 40, dy = 24, { name = 'product', tilt = PARTS && PARTS.tilt } = {}) {
  // On a photographed set the product stands on the table: the set is moved so its tabletop meets the
  // product's bottom (render() measures where the design put it), and the product casts a contact shadow.
  const onSet = !!(PARTS && PARTS.sceneFloor);
  const x = x0;
  const y = y0;
  part(ctx, name, [x, y, w, h], () => {
    const cx = x + w / 2;
    const cy = y + h / 2;
    // Light behind it, so it stands off a flat ground. Not on a set, where it read as pasted on.
    const r = Math.max(w, h) * 0.62;
    if (!onSet) {
      const glow = ctx.createRadialGradient(cx, cy, r * 0.2, cx, cy, r);
      glow.addColorStop(0, 'rgba(255,255,255,.2)');
      glow.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = glow;
      ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
    }
    if (onSet) {
      // Where it touches the table: a tight dark line under it, as a real object on a surface casts.
      ctx.save();
      ctx.translate(cx, y + h * 0.975);
      ctx.scale(1, 0.09);
      const touch = ctx.createRadialGradient(0, 0, 0, 0, 0, w * 0.4);
      touch.addColorStop(0, 'rgba(10,6,3,.75)');
      touch.addColorStop(0.6, 'rgba(10,6,3,.35)');
      touch.addColorStop(1, 'rgba(10,6,3,0)');
      ctx.fillStyle = touch;
      ctx.beginPath();
      ctx.arc(0, 0, w * 0.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    // Dark where it touches, so it sits on something rather than floats.
    ctx.save();
    ctx.translate(cx, y + h * 0.96);
    ctx.scale(1, 0.16);
    const rest = ctx.createRadialGradient(0, 0, 0, 0, 0, w * 0.46);
    rest.addColorStop(0, 'rgba(20,10,5,.45)');
    rest.addColorStop(0.7, 'rgba(20,10,5,.18)');
    rest.addColorStop(1, 'rgba(20,10,5,0)');
    ctx.fillStyle = rest;
    ctx.beginPath();
    ctx.arc(0, 0, w * 0.46, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    ctx.translate(cx, cy);
    ctx.rotate(tilt || 0);
    ctx.translate(-cx, -cy);
    ctx.shadowColor = 'rgba(30,15,8,.5)'; ctx.shadowBlur = blur; ctx.shadowOffsetY = dy;
    ctx.drawImage(img, x, y, w, h);
  });
}

// "Words behind" (words locked with the subject, 4.0/5): one huge word with
// the product lying across its lower part, the headline under it.
function drawBehind(canvas, { format, words, eyebrow, cta, shortUrl, rtl, qr, item, fromWord, brand, look = 'cream' }) {
  const { ctx, W, H, body, px, top } = begin(canvas, format, rtl);
  const L = lookOf(look, brand, item.cut);
  ctx.fillStyle = L.bg;
  paintGround(ctx, W, H);
  const footTop = footBand(ctx, { W, H, format, rtl, cta, shortUrl, qr, body, ground: L.foot, dark: L.footDark });
  ctx.textAlign = 'center';
  ctx.fillStyle = L.sub;
  ctx.font = `600 ${px(30)}px ${body}`;
  ctx.fillText(wrap(ctx, (eyebrow || '').toUpperCase(), W - 128, 1)[0] || '', W / 2, top + px(26));
  const word = (words.big_word || '').trim();
  let size = 80;
  for (let s = 420; s >= 80; s -= 6) {
    ctx.font = `800 ${s}px ${body}`;
    const m = ctx.measureText(word);
    if (m.width <= W - 80 && (m.actualBoundingBoxAscent || s * 0.72) <= (footTop - top) * 0.3) { size = s; break; }
  }
  ctx.font = `800 ${size}px ${body}`;
  const capH = ctx.measureText(word).actualBoundingBoxAscent || size * 0.72;
  const base = top + px(40) + capH;
  part(ctx, 'word', [40, base - capH, W - 80, capH * 1.08], () => {
    ctx.fillStyle = L.word;
    ctx.fillText(word, W / 2, base);
  });
  // The headline under the product, then the product in the room between.
  ctx.font = `800 ${px(46)}px ${body}`;
  const sub = wrap(ctx, words.headline, W - 140, 2);
  const subH = sub.length * px(58);
  const boardTop = base - capH * 0.32;
  const room = footTop - 36 - subH - 30 - boardTop;
  const [cw, ch] = fitIn(item.cut, W - 150, room);
  const bx = (W - cw) / 2;
  shadowed(ctx, item.cut, bx, boardTop, cw, ch);
  const r = Math.round(Math.min(110, W * 0.1));
  sticker(ctx, { x: rtl ? bx + r * 0.6 : bx + cw - r * 0.6, y: boardTop + ch - r * 0.7, r, item, fromWord, body });
  ctx.fillStyle = L.text;
  ctx.font = `800 ${px(46)}px ${body}`;
  ctx.direction = rtl ? 'rtl' : 'ltr';
  part(ctx, 'words', [70, boardTop + ch + 30, W - 140, sub.length * px(58) + 10],
    () => sub.forEach((l, i) => ctx.fillText(l, W / 2, boardTop + ch + 30 + px(46) + i * px(58))));
}

// "Out of the phone" (fake app screen and surprising scale, 3.6 and 4.1):
// the business's own item on a phone, its product leaping out of the top.
function drawPhonePop(canvas, { format, words, eyebrow, cta, shortUrl, rtl, qr, item, addLabel, brand, look = 'own' }) {
  const { ctx, W, H, body, px, top } = begin(canvas, format, rtl);
  const L = lookOf(look, brand, item.cut);
  const col = vividColour(item.cut);
  ctx.fillStyle = L.bg;
  paintGround(ctx, W, H);
  const footTop = footTopOf(format, H);
  ctx.textAlign = 'center';
  ctx.fillStyle = L.sub;
  ctx.font = `600 ${px(30)}px ${body}`;
  ctx.fillText(wrap(ctx, (eyebrow || '').toUpperCase(), W - 128, 1)[0] || '', W / 2, top + px(26));
  ctx.fillStyle = L.text;
  ctx.font = `800 ${px(60)}px ${body}`;
  const head = wrap(ctx, words.headline, W - 128, 2);
  part(ctx, 'words', [64, top + px(40) + px(8), W - 128, head.length * px(72)],
    () => head.forEach((l, i) => ctx.fillText(l, W / 2, top + px(40) + px(60) + i * px(72))));
  const headBottom = top + px(40) + head.length * px(72);
  const pw = Math.round(Math.min(640, W * 0.6));
  const [cw, ch] = fitIn(item.cut, pw * 1.15, (footTop - headBottom) * 0.55);
  const py = headBottom + 40 + ch * 0.55;
  const px0 = (W - pw) / 2;
  ctx.fillStyle = '#0B0B0F';
  ctx.beginPath();
  ctx.roundRect(px0, py, pw, footTop + 120 - py, 60);
  ctx.fill();
  ctx.fillStyle = '#FAF7F2';
  ctx.beginPath();
  ctx.roundRect(px0 + 16, py + 16, pw - 32, footTop + 120 - py, 46);
  ctx.fill();
  shadowed(ctx, item.cut, (W - cw) / 2, py - ch * 0.55, cw, ch, 50, 36);
  // The item's own name and price on the screen, under the product.
  const s0 = rtl ? px0 + pw - 50 : px0 + 50;
  let y = py - ch * 0.55 + ch + 40;
  ctx.textAlign = rtl ? 'right' : 'left';
  ctx.direction = dirOf(item.name, rtl);
  ctx.fillStyle = INK;
  ctx.font = `800 ${px(34)}px ${body}`;
  const name = item.name.charAt(0).toUpperCase() + item.name.slice(1);
  wrap(ctx, name, pw - 100, 2).forEach((l) => { y += px(42); ctx.fillText(l, s0, y); });
  ctx.direction = 'ltr';
  ctx.fillStyle = rgb(col);
  ctx.font = `800 ${px(40)}px ${body}`;
  y += px(50);
  ctx.fillText(item.priceText, s0, y);
  ctx.direction = rtl ? 'rtl' : 'ltr';
  y += 30;
  if (y + 70 < footTop) {
    ctx.fillStyle = '#000';
    ctx.beginPath();
    ctx.roundRect(px0 + 50, y, pw - 100, 70, 35);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.textAlign = 'center';
    ctx.font = `600 ${px(30)}px ${body}`;
    ctx.fillText(addLabel, W / 2, y + 46);
  }
  footBand(ctx, { W, H, format, rtl, cta, shortUrl, qr, body, ground: L.foot, dark: L.footDark });
}

// "Is calling..." (the incoming-call screen, a repeated 5/5 in the library):
// the product as the caller; decline is the chore, accept is the order.
function drawCalling(canvas, { format, words, eyebrow, cta, shortUrl, rtl, qr, item, fromWord, callingLabel, acceptLabel, brand, look = 'own' }) {
  const { ctx, W, H, body, px, top } = begin(canvas, format, rtl);
  const L = lookOf(look, brand, item.cut);
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, L.bg);
  g.addColorStop(1, L.bg2);
  ctx.fillStyle = g;
  paintGround(ctx, W, H);
  const footTop = footBand(ctx, { W, H, format, rtl, cta, shortUrl, qr, body, ground: L.foot, dark: L.footDark });
  ctx.textAlign = 'center';
  ctx.fillStyle = L.text;
  const callerSize = format === 'square' ? 80 : px(104);
  ctx.font = `800 ${callerSize}px ${body}`;
  const callerLines = wrap(ctx, words.caller || '', W - 128, 2);
  let y = top + px(20);
  const y0 = y;
  part(ctx, 'words', [64, y0 + callerSize * 0.2, W - 128, callerLines.length * callerSize * 1.04],
    () => callerLines.forEach((l, i) => ctx.fillText(l, W / 2, y0 + callerSize * 1.04 * (i + 1))));
  y += callerLines.length * callerSize * 1.04;
  ctx.fillStyle = L.sub;
  ctx.font = `500 ${px(44)}px ${body}`;
  y += px(64);
  ctx.fillText(callingLabel, W / 2, y);
  const btnR = Math.round(Math.min(70, W * 0.065));
  const btnY = footTop - 60 - px(40) - btnR;
  const lineY = btnY - btnR - 50;
  const room = lineY - 50 - (y + 50);
  const [cw, ch] = fitIn(item.cut, W * 0.62, room);
  const cy = y + 50 + room / 2;
  part(ctx, 'product', [(W - cw) / 2, cy - ch / 2, cw, ch], () => [1.12, 0.96, 0.8].forEach((k, i) => {
    ctx.strokeStyle = `rgba(${L.ring},${0.16 + i * 0.12})`;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(W / 2, cy, Math.max(cw, ch) * 0.5 * k, 0, Math.PI * 2);
    ctx.stroke();
  }));
  shadowed(ctx, item.cut, (W - cw) / 2, cy - ch / 2, cw, ch, 50, 30);
  ctx.fillStyle = L.sub;
  ctx.font = `600 ${px(36)}px ${body}`;
  const price = item.cheapest ? `${fromWord} ${item.priceText}` : item.priceText;
  ctx.fillText(wrap(ctx, price ? `${eyebrow} · ${price}` : eyebrow, W - 128, 1)[0], W / 2, lineY);
  [[-1, '#EB4034', words.decline || ''], [1, '#34C759', acceptLabel]].forEach(([side, fill, label]) => {
    const bx = W / 2 + side * (rtl ? -1 : 1) * Math.min(230, W * 0.22);
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.arc(bx, btnY, btnR, 0, Math.PI * 2);
    ctx.fill();
    if (PARTS) PARTS.texts.push([bx - btnR, btnY - btnR, btnR * 2, btnR * 2]); // kept clear like words (extras())
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = Math.round(btnR * 0.17);
    ctx.lineCap = 'round';
    ctx.beginPath();
    const k = btnR * 0.36;
    if (side < 0) { ctx.moveTo(bx - k, btnY - k); ctx.lineTo(bx + k, btnY + k); ctx.moveTo(bx + k, btnY - k); ctx.lineTo(bx - k, btnY + k); } else { ctx.moveTo(bx - k, btnY); ctx.lineTo(bx - k * 0.2, btnY + k * 0.75); ctx.lineTo(bx + k, btnY - k * 0.65); }
    ctx.stroke();
    ctx.fillStyle = L.text;
    ctx.font = `600 ${px(32)}px ${body}`;
    ctx.fillText(wrap(ctx, label, W * 0.36, 1)[0] || '', bx, btnY + btnR + px(40));
  });
}

// Four more from the library's idea folders (docs/inspo/pinterest-ads-
// 2026-11-02: notify, search, toggle, checklist), for the gallery. Each
// shows the business's own product, cut out when it can be, with its own
// price, and words from the listing (POST /ads/make writes search,
// switches and checklist).
function product(ctx, item, x, y, w, h) {
  const img = item.cut || item.img;
  const [cw, ch] = fitIn(img, w, h);
  const cx = x + (w - cw) / 2;
  const cy = y + (h - ch) / 2;
  if (item.cut) shadowed(ctx, img, cx, cy, cw, ch);
  else part(ctx, 'product', [cx, cy, cw, ch], () => roundedImage(ctx, img, cx, cy, cw, ch, 24));
  return [cx, cy, cw, ch];
}
const lineList = (s) => (s || '').split('\n').map((l) => l.trim()).filter(Boolean);
function say(ctx, s, x, y, { size, weight = 600, colour = INK, align = 'center', body, rtl, max = 0 }) {
  ctx.font = `${weight} ${size}px ${body}`;
  ctx.fillStyle = colour;
  ctx.textAlign = align;
  ctx.direction = dirOf(s, rtl);
  ctx.fillText(max ? (wrap(ctx, s || '', max, 1)[0] || '') : (s || ''), x, y);
}

// "Notifications": a lock screen lighting up with the business's own
// news, one fact a card, the product under them.
function drawNotify(canvas, { format, words, eyebrow, cta, shortUrl, rtl, qr, item, todayLabel, brand, look = 'night' }) {
  const { ctx, W, H, body, px, top } = begin(canvas, format, rtl);
  const L = lookOf(look, brand, item.cut || item.img);
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, L.bg);
  g.addColorStop(1, L.bg2);
  ctx.fillStyle = g;
  paintGround(ctx, W, H);
  const footTop = footBand(ctx, { W, H, format, rtl, cta, shortUrl, qr, body, ground: L.foot, dark: L.footDark });
  let y = top + px(130);
  say(ctx, '9:41', W / 2, y, { size: px(150), weight: 300, colour: L.text, body, rtl: false });
  y += px(56);
  say(ctx, todayLabel, W / 2, y, { size: px(32), colour: L.sub, body, rtl });
  y += px(40);
  const notes = [words.headline, ...(words.points || []), nameAndPrice(item)].filter(Boolean).slice(0, 3);
  const I = px(58);
  const cards = notes.map((n) => {
    ctx.font = `500 ${px(30)}px ${body}`;
    ctx.direction = dirOf(n, rtl);
    const nl = wrap(ctx, n, W - 140 - I - 90, 2);
    return [nl, px(58) + nl.length * px(36) + 16];
  });
  const cardsH = cards.reduce((t, [, h]) => t + h + 14, 0);
  part(ctx, 'words', [70, y, W - 140, cardsH], () => cards.forEach(([nl, h]) => {
    ctx.fillStyle = 'rgba(255,255,255,.93)';
    ctx.beginPath();
    ctx.roundRect(70, y, W - 140, h, 30);
    ctx.fill();
    const ix = rtl ? W - 70 - 26 - I : 96;
    ctx.fillStyle = L.own;
    ctx.beginPath();
    ctx.roundRect(ix, y + 22, I, I, 14);
    ctx.fill();
    say(ctx, (eyebrow || '?').trim()[0].toUpperCase(), ix + I / 2, y + 22 + I * 0.7, { size: Math.round(I * 0.55), weight: 800, colour: '#FFFFFF', body, rtl: false });
    const tx = rtl ? ix - 22 : ix + I + 22;
    const al = rtl ? 'right' : 'left';
    say(ctx, eyebrow, tx, y + px(46), { size: px(30), weight: 800, align: al, body, rtl, max: W - 360 });
    nl.forEach((l, i) => say(ctx, l, tx, y + px(46) + (i + 1) * px(38), { size: px(30), weight: 500, colour: '#374151', align: al, body, rtl }));
    y += h + 14;
  }));
  if (footTop - 40 - (y + 20) > 140) product(ctx, item, 90, y + 20, W - 180, footTop - 40 - (y + 20));
}

// "Search": what someone would type to find it, and the business as the
// answer: its name, its headline, its product and price.
function drawSearch(canvas, { format, words, eyebrow, cta, shortUrl, rtl, qr, item, searchKicker, brand, look = 'cream' }) {
  const { ctx, W, H, body, px, top } = begin(canvas, format, rtl);
  const L = lookOf(look, brand, item.cut || item.img);
  ctx.fillStyle = L.bg;
  paintGround(ctx, W, H);
  const footTop = footBand(ctx, { W, H, format, rtl, cta, shortUrl, qr, body, ground: L.foot, dark: L.footDark });
  let y = top + px(30);
  say(ctx, searchKicker, W / 2, y, { size: px(32), colour: L.sub, body, rtl });
  y += px(40);
  ctx.save();
  ctx.shadowColor = 'rgba(17,24,39,.18)'; ctx.shadowBlur = 36; ctx.shadowOffsetY = 10;
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.roundRect(70, y, W - 140, px(110), px(55));
  ctx.fill();
  ctx.restore();
  const q = words.search || '';
  const qr2 = dirOf(q, rtl) === 'rtl';
  const gx = qr2 ? W - 128 : 128;
  ctx.strokeStyle = '#666666';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(gx, y + px(50), px(17), 0, Math.PI * 2);
  ctx.moveTo(gx + (qr2 ? -1 : 1) * px(12), y + px(62));
  ctx.lineTo(gx + (qr2 ? -1 : 1) * px(28), y + px(78));
  ctx.stroke();
  say(ctx, q, qr2 ? W - 175 : 175, y + px(68), { size: px(36), align: qr2 ? 'right' : 'left', body, rtl, max: W - 300 });
  y += px(110) + 40;
  const cardH = footTop - 50 - y;
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.roundRect(70, y, W - 140, cardH, 34);
  ctx.fill();
  const al = rtl ? 'right' : 'left';
  const tx = rtl ? W - 120 : 120;
  let ty = y + px(70);
  say(ctx, eyebrow, tx, ty, { size: px(40), weight: 800, colour: L.own, align: al, body, rtl, max: W - 240 });
  ctx.font = `600 ${px(32)}px ${body}`;
  ctx.direction = dirOf(words.headline, rtl);
  wrap(ctx, words.headline, W - 240, 2).forEach((l) => { ty += px(44); say(ctx, l, tx, ty, { size: px(32), colour: '#374151', align: al, body, rtl }); });
  ty += px(30);
  const [, cy, , ch] = product(ctx, item, 110, ty, W - 220, y + cardH - 40 - ty - px(60));
  say(ctx, nameAndPrice(item), W / 2, Math.min(cy + ch + px(52), y + cardH - 30), { size: px(32), weight: 800, body, rtl, max: W - 240 });
}

// "Switches": phone settings, the chores off and the business's offer on,
// the product under them with its price.
function drawToggle(canvas, { format, words, cta, shortUrl, rtl, qr, item, fromWord, brand, look = 'cream' }) {
  const { ctx, W, H, body, px, top } = begin(canvas, format, rtl);
  const L = lookOf(look, brand, item.cut || item.img);
  ctx.fillStyle = L.bg;
  paintGround(ctx, W, H);
  const footTop = footBand(ctx, { W, H, format, rtl, cta, shortUrl, qr, body, ground: L.foot, dark: L.footDark });
  let y = top + px(20);
  ctx.font = `800 ${px(58)}px ${body}`;
  ctx.direction = dirOf(words.headline, rtl);
  const hl = wrap(ctx, words.headline, W - 140, 2);
  const hy = y;
  part(ctx, 'words', [70, hy + px(10), W - 140, hl.length * px(68)],
    () => hl.forEach((l, i) => say(ctx, l, W / 2, hy + px(68) * (i + 1), { size: px(58), weight: 800, colour: L.text, body, rtl })));
  y += hl.length * px(68);
  y += 40;
  const rows = lineList(words.switches).slice(0, 3).map((l) => [l.startsWith('+'), l.replace(/^[+-]\s*/, '')]);
  const rh = px(104);
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.roundRect(70, y, W - 140, rh * rows.length, 34);
  ctx.fill();
  rows.forEach(([on, label], i) => {
    const ry = y + i * rh;
    if (i) { ctx.fillStyle = '#E3E3E3'; ctx.fillRect(110, ry, W - 220, 2); }
    const r = dirOf(label, rtl) === 'rtl';
    say(ctx, label, r ? W - 110 : 110, ry + rh / 2 + px(12), { size: px(34), weight: on ? 800 : 500, colour: on ? INK : '#666666', align: r ? 'right' : 'left', body, rtl, max: W - 400 });
    const sw = px(112); const sh = px(64);
    const sx = r ? 110 : W - 110 - sw;
    const sy = ry + (rh - sh) / 2;
    ctx.fillStyle = on ? '#34C759' : '#D1D5DB';
    ctx.beginPath();
    ctx.roundRect(sx, sy, sw, sh, sh / 2);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(on !== r ? sx + sw - sh / 2 : sx + sh / 2, sy + sh / 2, sh / 2 - 6, 0, Math.PI * 2);
    ctx.fill();
  });
  y += rh * rows.length + 30;
  if (footTop - 30 - y > 140) {
    const [cx, cy, cw, ch] = product(ctx, item, 90, y, W - 180, footTop - 30 - y);
    const r = Math.round(Math.min(100, ch * 0.32));
    sticker(ctx, { x: rtl ? cx + r * 0.6 : cx + cw - r * 0.6, y: cy + ch - r * 0.6, r, item, fromWord, body });
  }
}

// "Checklist": the reader's own to-do list, the last line ticked, which is
// getting this business's thing; the product beside the paper.
function drawChecklist(canvas, { format, words, cta, shortUrl, rtl, qr, item, fromWord, brand, look = 'sun' }) {
  const { ctx, W, H, body, head, px, top } = begin(canvas, format, rtl);
  const L = lookOf(look, brand, item.cut || item.img);
  ctx.fillStyle = L.bg;
  paintGround(ctx, W, H);
  const footTop = footBand(ctx, { W, H, format, rtl, cta, shortUrl, qr, body, ground: L.foot, dark: L.footDark });
  const all = lineList(words.checklist);
  const title = all[0] || '';
  let list = all.slice(1, 5).map((l) => [/^x\s/i.test(l), l.replace(/^x\s+/i, '')]);
  if (list.length && !list.some(([d]) => d)) list = list.map(([, l], i) => [i === list.length - 1, l]);
  const rh = px(78);
  const ph = px(120) + list.length * rh + px(40);
  const py = top + px(10);
  part(ctx, 'words', [80, py, W - 160, ph], () => {
  ctx.save();
  ctx.translate(W / 2, py + ph / 2);
  ctx.rotate(-0.02);
  ctx.shadowColor = 'rgba(0,0,0,.22)'; ctx.shadowBlur = 36; ctx.shadowOffsetY = 14;
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(-W / 2 + 80, -ph / 2, W - 160, ph);
  ctx.shadowColor = 'transparent';
  const r = dirOf(title + list.map(([, l]) => l).join(' '), rtl) === 'rtl';
  const L0 = -W / 2 + 130;
  const R0 = W / 2 - 130;
  let y = -ph / 2 + px(84);
  ctx.font = `700 ${px(50)}px ${head}`;
  ctx.fillStyle = INK;
  ctx.textAlign = r ? 'right' : 'left';
  ctx.direction = r ? 'rtl' : 'ltr';
  ctx.fillText(wrap(ctx, title, W - 260, 1)[0] || '', r ? R0 : L0, y);
  list.forEach(([done, label]) => {
    y += rh;
    const B = px(44);
    const bx = r ? R0 - B : L0;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 4;
    ctx.strokeRect(bx, y - B + 6, B, B);
    if (done) {
      ctx.strokeStyle = '#1F8A50';
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.moveTo(bx + 8, y - B / 2 + 6); ctx.lineTo(bx + B * 0.42, y + 2); ctx.lineTo(bx + B + 10, y - B - 4);
      ctx.stroke();
    }
    const tx = r ? bx - 24 : bx + B + 24;
    ctx.font = `${done ? 800 : 500} ${px(36)}px ${body}`;
    ctx.fillStyle = done ? INK : '#555555';
    ctx.textAlign = r ? 'right' : 'left';
    ctx.direction = dirOf(label, rtl);
    const shown = wrap(ctx, label, W - 380, 1)[0] || '';
    ctx.fillText(shown, tx, y);
    if (!done) {
      const w = ctx.measureText(shown).width;
      ctx.strokeStyle = 'rgba(180,35,24,.75)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(r ? tx - w : tx, y - px(11));
      ctx.lineTo(r ? tx : tx + w, y - px(11));
      ctx.stroke();
    }
  });
  ctx.restore();
  });
  const y2 = py + ph + 30;
  if (footTop - 30 - y2 > 140) {
    const [cx, cy, cw, ch] = product(ctx, item, 90, y2, W - 180, footTop - 30 - y2);
    const rr = Math.round(Math.min(100, ch * 0.32));
    sticker(ctx, { x: rtl ? cx + rr * 0.6 : cx + cw - rr * 0.6, y: cy + ch - rr * 0.6, r: rr, item, fromWord, body });
  }
}

// The layouts from docs/static-ad-rules.md 9f (4 Nov 2026): each is words
// the model wrote from the listing and its reviews, the business's own
// product and price, and the link band. Nothing generated.

// The look's ground and the link band, shared by these layouts.
function ground(canvas, a) {
  const g = begin(canvas, a.format, a.rtl);
  const L = lookOf(a.look, a.brand, a.item.cut || a.item.img);
  g.ctx.fillStyle = L.bg;
  paintGround(g.ctx, g.W, g.H);
  const footTop = footBand(g.ctx, { W: g.W, H: g.H, format: a.format, rtl: a.rtl, cta: a.cta, shortUrl: a.shortUrl, qr: a.qr,
    body: g.body, ground: L.foot, dark: L.footDark });
  return { ...g, L, footTop };
}
// The product and its own price in whatever room is left above the band.
function productBelow(ctx, a, y, footTop, W, body) {
  if (footTop - 30 - y <= 140) return;
  const [cx, cy, cw, ch] = product(ctx, a.item, 90, y, W - 180, footTop - 30 - y);
  const r = Math.round(Math.min(100, ch * 0.32));
  sticker(ctx, { x: a.rtl ? cx + r * 0.6 : cx + cw - r * 0.6, y: cy + ch - r * 0.6, r, item: a.item, fromWord: a.fromWord, body });
}
function card(ctx, x, y, w, h, r = 36) {
  ctx.save();
  ctx.shadowColor = 'rgba(17,24,39,.18)'; ctx.shadowBlur = 36; ctx.shadowOffsetY = 10;
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fill();
  ctx.restore();
}
// The photo itself (not the cut-out) in a box, with its price on a corner.
function photoWithPrice(ctx, a, x, y, w, h, body) {
  const img = a.item.img || a.item.cut;
  const [pw, ph] = fitIn(img, w, h);
  const px0 = x + (w - pw) / 2;
  part(ctx, 'product', [px0, y, pw, ph], () => roundedImage(ctx, img, px0, y, pw, ph, 28));
  const r = Math.round(Math.min(90, ph * 0.28));
  sticker(ctx, { x: a.rtl ? px0 + r * 0.7 : px0 + pw - r * 0.7, y: y + ph - r * 0.7, r, item: a.item, fromWord: a.fromWord, body });
}

// "A real moment" (9f.1, Levi Knox's situation formula): the moment
// someone needs this, then the plain answer, then the product.
function drawSituation(canvas, a) {
  const { ctx, W, body, px, top, L, footTop } = ground(canvas, a);
  const [setup = '', answer = ''] = (a.situation || '').split('|').map((x) => x.trim());
  ctx.font = `800 ${px(66)}px ${body}`;
  const s1 = wrap(ctx, setup, W - 140, 3);
  ctx.font = `800 ${px(56)}px ${body}`;
  const s2 = wrap(ctx, answer, W - 140, 2);
  const y0 = top + px(20);
  const h = s1.length * px(78) + px(30) + s2.length * px(68);
  part(ctx, 'words', [70, y0, W - 140, h], () => {
    s1.forEach((l, i) => say(ctx, l, W / 2, y0 + px(64) + i * px(78), { size: px(66), weight: 800, colour: L.text, body, rtl: a.rtl }));
    const y1 = y0 + s1.length * px(78) + px(30);
    s2.forEach((l, i) => say(ctx, l, W / 2, y1 + px(54) + i * px(68), { size: px(56), weight: 800, colour: L.word, body, rtl: a.rtl }));
  });
  productBelow(ctx, a, y0 + h + px(40), footTop, W, body);
}

// "Is this you?" (9f.2, Simon's "Rude teenager?"): a question naming the
// reader in crayon colours, three lines of their moment, then the product.
const CRAYON = ['#E5484D', '#E8590C', '#2F9E44', '#1C7ED6', '#AE3EC9'];
function drawMirror(canvas, a) {
  const { ctx, W, body, px, top, L, footTop } = ground(canvas, a);
  const [q = '', ...rest] = lineList(a.words.mirror);
  const size = px(92);
  ctx.font = `800 ${size}px ${body}`;
  const qs = wrap(ctx, q, W - 140, 2);
  ctx.font = `600 ${px(38)}px ${body}`;
  const ls = rest.slice(0, 3).flatMap((l) => wrap(ctx, l, W - 160, 2));
  const lh = px(52);
  const y0 = top + px(10);
  const h = qs.length * size * 1.08 + px(36) + ls.length * lh;
  part(ctx, 'words', [70, y0, W - 140, h], () => {
    let y = y0 + size * 0.92;
    let k = 0;
    qs.forEach((line) => {
      ctx.font = `800 ${size}px ${body}`;
      const r = dirOf(line, a.rtl) === 'rtl';
      const ws = line.split(' ').filter(Boolean);
      const gap = ctx.measureText(' ').width;
      const total = ws.reduce((t, w) => t + ctx.measureText(w).width, 0) + gap * (ws.length - 1);
      let x = r ? (W + total) / 2 : (W - total) / 2;
      ws.forEach((w) => {
        const colour = (PARTS && PARTS.ink) || CRAYON[k % CRAYON.length];
        say(ctx, w, x, y, { size, weight: 800, colour, align: r ? 'right' : 'left', body, rtl: a.rtl });
        const step = ctx.measureText(w).width + gap;
        x += r ? -step : step;
        k += 1;
      });
      y += size * 1.08;
    });
    y = y0 + qs.length * size * 1.08 + px(36) + px(38);
    ls.forEach((l) => { say(ctx, l, W / 2, y, { size: px(38), weight: 600, colour: L.text, body, rtl: a.rtl }); y += lh; });
  });
  productBelow(ctx, a, y0 + h + px(40), footTop, W, body);
}

// "Questions and answers" (9b.6, 9f.6): the owner's own questions and answers
// from their page, as messages, then their photo. Never a made-up exchange:
// a conversation that did not happen is a fake screenshot (rules 5).
function drawChat(canvas, a) {
  const { ctx, W, body, px, top, L, footTop } = ground(canvas, a);
  const msgs = lineList(a.words.chat).slice(0, 4);
  const x0 = 60;
  const w0 = W - 120;
  const y0 = top - px(10);
  card(ctx, x0, y0, w0, footTop - 30 - y0, 44);
  // The business at the top, like a chat's header.
  const av = px(78);
  ctx.fillStyle = a.brand || ACCENT;
  ctx.beginPath();
  ctx.arc(W / 2, y0 + px(26) + av / 2, av / 2, 0, Math.PI * 2);
  ctx.fill();
  say(ctx, (a.name || '?').trim().charAt(0).toUpperCase(), W / 2, y0 + px(26) + av / 2 + px(14), { size: px(38), weight: 800, colour: '#FFFFFF', body, rtl: a.rtl });
  say(ctx, a.name || '', W / 2, y0 + px(26) + av + px(38), { size: px(30), weight: 700, colour: INK, body, rtl: a.rtl, max: w0 - 80 });
  ctx.fillStyle = '#E3E3E3';
  ctx.fillRect(x0, y0 + av + px(84), w0, 2);
  let y = y0 + av + px(112);
  const pad = px(22);
  const fs = px(32);
  const boxes = [];
  msgs.forEach((m, i) => {
    const mine = i % 2 === 1;
    ctx.font = `500 ${fs}px ${body}`;
    const ls = wrap(ctx, m, w0 * 0.6, 4);
    const bw = Math.max(...ls.map((l) => ctx.measureText(l).width)) + pad * 2;
    const bh = ls.length * px(42) + pad * 1.6;
    // The business on the far side of whoever reads, in both directions.
    const right = mine !== a.rtl;
    boxes.push({ ls, bw, bh, y, mine, bx: right ? x0 + w0 - 34 - bw : x0 + 34 });
    y += bh + px(16);
  });
  part(ctx, 'words', [x0 + 20, y0 + av + px(100), w0 - 40, y - (y0 + av + px(100))], () => boxes.forEach(({ ls, bw, bh, y: by, mine, bx }) => {
    ctx.fillStyle = mine ? ACCENT : '#E9E9EB';
    ctx.beginPath();
    ctx.roundRect(bx, by, bw, bh, px(30));
    ctx.fill();
    ls.forEach((l, j) => {
      const r = dirOf(l, a.rtl) === 'rtl';
      say(ctx, l, r ? bx + bw - pad : bx + pad, by + pad + px(30) + j * px(42), { size: fs, weight: 500, colour: mine ? '#FFFFFF' : INK, align: r ? 'right' : 'left', body, rtl: a.rtl });
    });
  }));
  const room = footTop - 60 - y;
  if (room > 160) {
    const w = w0 * 0.8;
    const bx = a.rtl ? x0 + 34 : x0 + w0 - 34 - w;
    photoWithPrice(ctx, a, bx, y + px(6), w, room - px(10), body);
  }
}

// "Social post" (9f.6): the business's own post, in its own voice, with
// its photo. No counts of likes or followers: those would be invented.
function drawPost(canvas, a) {
  const { ctx, W, body, px, top, footTop } = ground(canvas, a);
  const x0 = 60;
  const w0 = W - 120;
  const y0 = top - px(10);
  card(ctx, x0, y0, w0, footTop - 30 - y0, 36);
  const av = px(84);
  const r = a.rtl;
  const ax = r ? x0 + w0 - 40 - av / 2 : x0 + 40 + av / 2;
  ctx.fillStyle = a.brand || ACCENT;
  ctx.beginPath();
  ctx.arc(ax, y0 + 40 + av / 2, av / 2, 0, Math.PI * 2);
  ctx.fill();
  say(ctx, (a.name || '?').trim().charAt(0).toUpperCase(), ax, y0 + 40 + av / 2 + px(14), { size: px(40), weight: 800, colour: '#FFFFFF', body, rtl: r });
  const tx = r ? ax - av / 2 - 24 : ax + av / 2 + 24;
  say(ctx, a.name || '', tx, y0 + 40 + px(36), { size: px(34), weight: 800, align: r ? 'right' : 'left', body, rtl: r, max: w0 - av - 120 });
  say(ctx, a.nowLabel || '', tx, y0 + 40 + px(76), { size: px(30), weight: 500, colour: '#666666', align: r ? 'right' : 'left', body, rtl: r });
  const sx = r ? x0 + w0 - 40 : x0 + 40;
  ctx.font = `500 ${px(36)}px ${body}`;
  const ls = wrap(ctx, a.words.post || '', w0 - 80, 4);
  const ty = y0 + 40 + av + px(54);
  part(ctx, 'words', [x0 + 30, ty - px(40), w0 - 60, ls.length * px(48) + px(10)],
    () => ls.forEach((l, i) => say(ctx, l, sx, ty + i * px(48), { size: px(36), weight: 500, align: r ? 'right' : 'left', body, rtl: r })));
  const iy = ty + ls.length * px(48) + px(10);
  const actH = px(80);
  const room = footTop - 30 - actH - iy;
  if (room > 160) photoWithPrice(ctx, a, x0 + 40, iy, w0 - 80, room - 10, body);
  // Comment, share and like, drawn as outlines, no numbers.
  const ay = footTop - 30 - actH / 2 - 10;
  ctx.strokeStyle = '#666666';
  ctx.lineWidth = 4;
  [0.2, 0.5, 0.8].forEach((f, i) => {
    const cx = x0 + w0 * f;
    ctx.beginPath();
    if (i === 0) ctx.roundRect(cx - 20, ay - 16, 40, 30, 10);
    if (i === 1) { ctx.moveTo(cx - 18, ay + 14); ctx.lineTo(cx - 18, ay - 4); ctx.lineTo(cx + 16, ay - 4); ctx.moveTo(cx + 6, ay - 14); ctx.lineTo(cx + 16, ay - 4); ctx.lineTo(cx + 6, ay + 6); }
    if (i === 2) { ctx.moveTo(cx, ay + 16); ctx.bezierCurveTo(cx - 34, ay - 6, cx - 14, ay - 30, cx, ay - 12); ctx.bezierCurveTo(cx + 14, ay - 30, cx + 34, ay - 6, cx, ay + 16); }
    ctx.stroke();
  });
}

// "Us vs the usual way" (9f.6, Dr. Squatch's checklist): this business
// beside the usual way of getting the same thing, never a named rival.
function drawVersus(canvas, a) {
  const { ctx, W, body, px, top, L, footTop } = ground(canvas, a);
  const [usual = '', ...rest] = lineList(a.words.versus);
  const rows = rest.slice(0, 3).map((l) => l.split('|').map((x) => x.trim()));
  ctx.font = `800 ${px(56)}px ${body}`;
  const hl = wrap(ctx, a.words.headline || '', W - 140, 2);
  const y0 = top + px(10);
  const rh = px(104);
  const headH = px(84);
  const tableY = y0 + hl.length * px(66) + px(30);
  const tableH = headH + rows.length * rh;
  part(ctx, 'words', [60, y0, W - 120, tableY + tableH - y0], () => {
    hl.forEach((l, i) => say(ctx, l, W / 2, y0 + px(56) + i * px(66), { size: px(56), weight: 800, colour: L.text, body, rtl: a.rtl }));
    card(ctx, 60, tableY, W - 120, tableH, 32);
    const colW = (W - 120) / 2;
    // Ours on the reading side: left in English, right in Hebrew.
    const oursX = a.rtl ? 60 + colW : 60;
    const theirsX = a.rtl ? 60 : 60 + colW;
    ctx.fillStyle = a.brand || ACCENT;
    ctx.beginPath();
    ctx.roundRect(oursX + 14, tableY + 14, colW - 28, headH - 28, 18);
    ctx.fill();
    say(ctx, a.name || '', oursX + colW / 2, tableY + headH / 2 + px(12), { size: px(32), weight: 800, colour: '#FFFFFF', body, rtl: a.rtl, max: colW - 60 });
    say(ctx, usual, theirsX + colW / 2, tableY + headH / 2 + px(12), { size: px(32), weight: 700, colour: '#666666', body, rtl: a.rtl, max: colW - 40 });
    rows.forEach(([ours = '', theirs = ''], i) => {
      const ry = tableY + headH + i * rh;
      ctx.fillStyle = '#E3E3E3';
      ctx.fillRect(80, ry, W - 160, 2);
      [[oursX, ours, true], [theirsX, theirs, false]].forEach(([cx, text, good]) => {
        const mark = px(22);
        const mx = a.rtl ? cx + colW - 34 - mark : cx + 34 + mark;
        ctx.fillStyle = good ? '#1F8A50' : '#B42318';
        ctx.beginPath();
        ctx.arc(mx, ry + rh / 2, mark, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 5;
        ctx.beginPath();
        if (good) { ctx.moveTo(mx - 10, ry + rh / 2); ctx.lineTo(mx - 3, ry + rh / 2 + 8); ctx.lineTo(mx + 11, ry + rh / 2 - 9); } else { ctx.moveTo(mx - 8, ry + rh / 2 - 8); ctx.lineTo(mx + 8, ry + rh / 2 + 8); ctx.moveTo(mx + 8, ry + rh / 2 - 8); ctx.lineTo(mx - 8, ry + rh / 2 + 8); }
        ctx.stroke();
        const tw = colW - mark * 2 - 80;
        ctx.font = `${good ? 700 : 500} ${px(30)}px ${body}`;
        const tl = wrap(ctx, text, tw, 2);
        const tx = a.rtl ? mx - mark - 16 : mx + mark + 16;
        tl.forEach((l, j) => say(ctx, l, tx, ry + rh / 2 + px(10) - (tl.length - 1) * px(17) + j * px(34),
          { size: px(30), weight: good ? 700 : 500, colour: good ? INK : '#666666', align: a.rtl ? 'right' : 'left', body, rtl: a.rtl }));
      });
    });
  });
  productBelow(ctx, a, tableY + tableH + px(30), footTop, W, body);
}

// "Reasons" (9f, Tube Science's "five reasons"): a title and one reason a
// line, numbered, then the product. No notes-app chrome: that is a fake
// screenshot (rules 5).
function drawReasons(canvas, a) {
  const { ctx, W, body, px, top, L, footTop } = ground(canvas, a);
  const [title = '', ...rest] = lineList(a.words.reasons);
  const reasons = rest.slice(0, 5);
  const x0 = 70;
  const w0 = W - 140;
  const y0 = top;
  const r = dirOf(title + reasons.join(' '), a.rtl) === 'rtl';
  const sx = r ? x0 + w0 - 50 : x0 + 50;
  const al = r ? 'right' : 'left';
  ctx.font = `800 ${px(50)}px ${body}`;
  const tl = wrap(ctx, title, w0 - 100, 2);
  const lh = px(60);
  const h = px(10) + tl.length * px(60) + px(20) + reasons.length * lh + px(30);
  part(ctx, 'words', [x0, y0, w0, h], () => {
    card(ctx, x0, y0, w0, h, 30);
    let y = y0 + px(10);
    tl.forEach((l) => { y += px(60); say(ctx, l, sx, y - px(8), { size: px(50), weight: 800, align: al, body, rtl: a.rtl }); });
    y += px(20);
    reasons.forEach((l, i) => {
      y += lh;
      const n = `${i + 1}.`;
      say(ctx, n, sx, y - px(10), { size: px(36), weight: 800, colour: '#C99400', align: al, body, rtl: a.rtl });
      say(ctx, l, r ? sx - px(52) : sx + px(52), y - px(10), { size: px(36), weight: 500, colour: '#333333', align: al, body, rtl: a.rtl, max: w0 - 160 });
    });
  });
  productBelow(ctx, a, y0 + h + px(30), footTop, W, body);
}

// "Honest" (9f.4, Simon's "This stuff taste nasty"): a plain trade-off the
// listing itself states, why it is good for the reader, the product beside.
function drawHonest(canvas, a) {
  const { ctx, W, body, head, px, top, L, footTop } = ground(canvas, a);
  const [hl = '', ...rest] = lineList(a.words.honest);
  const r = dirOf(hl, a.rtl) === 'rtl';
  const al = r ? 'right' : 'left';
  const sx = r ? W - 80 : 80;
  ctx.font = `700 ${px(70)}px ${head}`;
  const hs = wrap(ctx, `“${hl}”`, W - 160, 3);
  const y0 = top + px(10);
  const hh = hs.length * px(80);
  part(ctx, 'words', [70, y0, W - 140, hh + px(10)], () => {
    hs.forEach((l, i) => {
      ctx.font = `700 ${px(70)}px ${head}`;
      ctx.fillStyle = L.text;
      ctx.textAlign = al;
      ctx.direction = r ? 'rtl' : 'ltr';
      ctx.fillText(l, sx, y0 + px(68) + i * px(80));
    });
  });
  ctx.font = `500 ${px(36)}px ${body}`;
  const ls = rest.slice(0, 3).flatMap((l) => wrap(ctx, l, W - 160, 2));
  const ly = y0 + hh + px(50);
  const lh = px(48);
  part(ctx, 'name', [80, ly - px(30), W - 160, ls.length * lh],
    () => ls.forEach((l, i) => say(ctx, l, sx, ly + i * lh, { size: px(36), weight: 500, colour: L.text, align: al, body, rtl: a.rtl })));
  productBelow(ctx, a, ly + ls.length * lh, footTop, W, body);
}

// "A moment in the day" (9f.8, the FLO ads): one serif line placing it in
// the reader's day, its key words in italic in the look's accent colour.
function drawMoment(canvas, a) {
  const { ctx, W, body, head, px, top, L, footTop } = ground(canvas, a);
  const raw = a.words.moment || '';
  const words = [];
  raw.split(/(\*[^*]+\*)/).forEach((seg) => {
    const acc = /^\*.*\*$/.test(seg);
    seg.replace(/\*/g, '').split(' ').filter(Boolean).forEach((w) => {
      // A full stop or comma alone stays with the word before it.
      if (/^[.,!?;:]+$/.test(w) && words.length) words[words.length - 1][0] += w;
      else words.push([w, acc]);
    });
  });
  const fontOf = (acc, size) => `${acc ? 'italic 600' : '600'} ${size}px ${head}`;
  let size = px(78);
  let lines = [];
  for (; size >= px(44); size -= 4) {
    lines = [[]];
    let width = 0;
    words.forEach(([w, acc]) => {
      ctx.font = fontOf(acc, size);
      const ww = ctx.measureText(`${w} `).width;
      if (width + ww > W - 140 && lines[lines.length - 1].length) { lines.push([]); width = 0; }
      lines[lines.length - 1].push([w, acc, ww]);
      width += ww;
    });
    if (lines.length <= 2) break;
  }
  const y0 = top + px(70);
  say(ctx, (a.eyebrow || '').toUpperCase(), W / 2, y0 - px(20), { size: px(30), weight: 700, colour: L.sub, body, rtl: a.rtl, max: W - 160 });
  const lh = size * 1.15;
  part(ctx, 'words', [70, y0, W - 140, lines.length * lh + px(10)], () => lines.forEach((ln, i) => {
    const r = dirOf(ln.map(([w]) => w).join(' '), a.rtl) === 'rtl';
    const total = ln.reduce((t, [, , ww]) => t + ww, 0);
    let x = r ? (W + total) / 2 : (W - total) / 2;
    ln.forEach(([w, acc, ww]) => {
      ctx.font = fontOf(acc, size);
      ctx.fillStyle = acc ? L.word : L.text;
      ctx.textAlign = r ? 'right' : 'left';
      ctx.direction = r ? 'rtl' : 'ltr';
      ctx.fillText(w, x, y0 + size + i * lh);
      x += r ? -ww : ww;
    });
  }));
  productBelow(ctx, a, y0 + lines.length * lh + px(50), footTop, W, body);
}

// "Make your own" (Tzvi, 4 Nov 2026): a background the owner picks (a
// photo from the search, one of their own, or one drawn here), with their
// product, their words and the price on it, each one draggable.
export const BACKDROPS = [
  ['sunset', ['#FF9A5A', '#C2185B']], ['sea', ['#2BC0E4', '#0F4C81']], ['mint', ['#D4F5E9', '#7BC8A4']],
  ['sand', ['#F6EFE4', '#E3CFAE']], ['night', ['#2B2D31', '#0B0B0F']], ['berry', ['#7F00FF', '#E100FF']],
  ['dots', ['#FFD600', '#FFD600'], 'dots'], ['stripes', ['#F7D9D0', '#F7D9D0'], 'stripes'],
];
function drawBackdrop(ctx, W, H, bg) {
  if (bg?.img) {
    // A background fills the whole ad, so it is cropped to it; the
    // owner's own product is never cropped (it sits on top, whole).
    const s = Math.max(W / bg.img.naturalWidth, H / bg.img.naturalHeight);
    const w = bg.img.naturalWidth * s; const h = bg.img.naturalHeight * s;
    ctx.drawImage(bg.img, (W - w) / 2, (H - h) / 2, w, h);
    return;
  }
  const [, [c1, c2], pattern] = BACKDROPS.find(([k]) => k === bg?.id) || BACKDROPS[3];
  const g = ctx.createLinearGradient(0, 0, W, H);
  g.addColorStop(0, c1);
  g.addColorStop(1, c2);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = 'rgba(0,0,0,.08)';
  if (pattern === 'dots') for (let y = 20; y < H; y += 60) for (let x = (y / 60) % 2 ? 50 : 20; x < W; x += 60) { ctx.beginPath(); ctx.arc(x, y, 9, 0, Math.PI * 2); ctx.fill(); }
  if (pattern === 'stripes') { ctx.save(); ctx.rotate(-Math.PI / 4); for (let x = -H; x < W + H; x += 70) ctx.fillRect(x, -H, 28, H * 3); ctx.restore(); }
}
export const backdropIsLight = (bg) => {
  if (bg?.img) return false;
  const c = hexRgb((BACKDROPS.find(([k]) => k === bg?.id) || BACKDROPS[3])[1][0]);
  return lum(c) > 0.45;
};

function drawCustom(canvas, { format, words, eyebrow, cta, shortUrl, rtl, qr, item, fromWord, bg }) {
  const { ctx, W, H, body, px, top } = begin(canvas, format, rtl);
  drawBackdrop(ctx, W, H, bg);
  const light = backdropIsLight(bg);
  const ink = (PARTS && PARTS.ink) || (light ? INK : '#FFFFFF');
  const footTop = footBand(ctx, { W, H, format, rtl, cta, shortUrl, qr, body, ground: light ? INK : '#FFFFFF', dark: light });
  ctx.textAlign = 'center';
  ctx.font = `800 ${px(70)}px ${body}`;
  ctx.direction = dirOf(words.headline, rtl);
  const head = wrap(ctx, words.headline, W - 140, 3);
  const y0 = top + px(20);
  part(ctx, 'words', [70, y0, W - 140, head.length * px(82) + 20], () => {
    // A soft shadow keeps the words readable on any photo.
    if (!light) { ctx.shadowColor = 'rgba(0,0,0,.55)'; ctx.shadowBlur = 18; }
    ctx.fillStyle = ink;
    head.forEach((l, i) => keyLine(ctx, l, W / 2, y0 + px(82) * (i + 1), words.key, PARTS && PARTS.ink ? null : (light ? ACCENT : '#FFD600')));
  });
  const ey = y0 + head.length * px(82) + px(52);
  part(ctx, 'name', [70, ey - px(34), W - 140, px(44)], () => {
    if (!light) { ctx.shadowColor = 'rgba(0,0,0,.55)'; ctx.shadowBlur = 12; }
    say(ctx, (eyebrow || '').toUpperCase(), W / 2, ey, { size: px(30), weight: 700, colour: ink, body, rtl, max: W - 160 });
  });
  const py = ey + px(40);
  if (footTop - 40 - py > 140) {
    const [cx, cy, cw, ch] = product(ctx, item, 90, py, W - 180, footTop - 40 - py);
    const r = Math.round(Math.min(105, ch * 0.32));
    sticker(ctx, { x: rtl ? cx + r * 0.6 : cx + cw - r * 0.6, y: cy + ch - r * 0.6, r, item, fromWord, body });
  }
}

// The code in a corner with the link beside it, no band across the ad.
function cornerFoot(ctx, { W, H, format, rtl, cta, shortUrl, qr, body }) {
  const QR = 150;
  const m = 40;
  const qy = H - (format === 'story' ? 230 : 0) - m - QR;
  qrTile(ctx, qr, rtl ? m + 10 : W - m - 10 - QR, qy, QR, 10);
  const width = W - QR - m * 2 - 90;
  ctx.font = `600 30px ${body}`;
  const urls = linkLines(ctx, shortUrl, width);
  const lift = (urls.length - 1) * 20;
  linkPiece(ctx, { rtl, x: rtl ? W - m - 18 : m + 18, onPlate: true, width, lines: [
    { text: cta, y: qy + QR / 2 - 6 - lift, font: `700 34px ${body}`, size: 34, colour: INK, strong: INK },
    ...urls.map((text, i) => ({ text, y: qy + QR / 2 + 40 - lift + i * 38, font: `600 30px ${body}`, size: 30, colour: ACCENT, strong: ACCENT })),
  ] });
  return qy - 10;
}

// "Full photo" (cafe/a5037ab0, shop/012a9055): the owner's own photo is the
// whole ad, whole, on its own edge colours; the words on a shade over its top.
function drawFullPhoto(canvas, a) {
  const { ctx, W, H, body, head, px, top } = begin(canvas, a.format, a.rtl);
  const col = vividColour(a.item.img);
  // A photo of another shape: its own colours, blurred, fill the sides instead of flat bars (American Crust, 6 Nov 2026).
  const tiny = document.createElement('canvas');
  tiny.width = 12;
  tiny.height = 12;
  tiny.getContext('2d').drawImage(a.item.img, 0, 0, 12, 12);
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(tiny, 0, 0, W, H);
  // Moving: the photo itself eases back to size, since nothing sits on it to arrive.
  const zoom = PARTS?.anim ? 1 + (1 - easeOut(progress(PARTS.anim.t, 0, MOVE_ENDS))) * 0.14 : 1;
  const [fw0, fh0] = fitIn(a.item.img, W, H);
  const fw = fw0 * zoom;
  const fh = fh0 * zoom;
  ctx.drawImage(a.item.img, (W - fw) / 2, (H - fh) / 2, fw, fh);
  const shade = ctx.createLinearGradient(0, 0, 0, H * 0.42);
  shade.addColorStop(0, 'rgba(0,0,0,.9)');
  shade.addColorStop(0.65, 'rgba(0,0,0,.72)');
  shade.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = shade;
  ctx.fillRect(0, 0, W, H * 0.42);
  const PAD = 64;
  const start = a.rtl ? W - PAD : PAD;
  ctx.textAlign = a.rtl ? 'right' : 'left';
  ctx.font = `700 ${px(72)}px ${head}`;
  ctx.direction = dirOf(a.words.headline, a.rtl);
  const lines = wrap(ctx, a.words.headline, W - PAD * 2, 3);
  part(ctx, 'words', [PAD, top, W - PAD * 2, px(44) + lines.length * px(84)], () => {
    say(ctx, a.eyebrow, start, top + px(26), { size: px(30), colour: 'rgba(255,255,255,.85)', align: a.rtl ? 'right' : 'left', body, rtl: a.rtl, max: W - PAD * 2 });
    ctx.fillStyle = (PARTS && PARTS.ink) || '#FFFFFF';
    ctx.font = `700 ${px(72)}px ${head}`;
    ctx.direction = dirOf(a.words.headline, a.rtl);
    ctx.textAlign = a.rtl ? 'right' : 'left';
    lines.forEach((l, i) => keyLine(ctx, l, start, top + px(44) + px(84) * (i + 1) - px(18), a.words.key, PARTS && PARTS.ink ? null : '#FFD600'));
  });
  const footTop = cornerFoot(ctx, { W, H, format: a.format, rtl: a.rtl, cta: a.cta, shortUrl: a.shortUrl, qr: a.qr, body });
  sticker(ctx, { x: a.rtl ? 130 : W - 130, y: footTop - 120, r: 100, item: a.item, fromWord: a.fromWord, body });
}

// Where a cut-out's product starts, from the top, as a share of its height. Read once per picture.
function cutTop(img) {
  if (img.cutTop != null) return img.cutTop;
  const c = document.createElement('canvas');
  c.width = 90;
  c.height = 160;
  const g = c.getContext('2d', { willReadFrequently: true });
  g.drawImage(img, 0, 0, 90, 160);
  const d = g.getImageData(0, 0, 90, 160).data;
  let row = 160;
  for (let y = 0; y < 160 && row === 160; y += 1) {
    let n = 0;
    for (let x = 0; x < 90; x += 1) if (d[(y * 90 + x) * 4 + 3] > 128) n += 1;
    if (n > 3) row = y;
  }
  img.cutTop = row / 160;
  return img.cutTop;
}

// "Wrapped round your word" (Tzvi, 26 Nov 2026: "Add all three", after the restaurants ad beside Pinterest's
// "PASTA" and "TWIST" posters; blueprint docs/ads/blueprints/design-shoot-wrap.md, ad rules A3.13 to A3.15). The
// word's place, the same in the picture sent to the model (wrapPlate) and in the ad drawn over it (drawShoot), so the
// model's letters and ours line up.
const WRAP_GROUND = '#F3EBDD';
const WRAP_KINDS = ['grill', 'bakery', 'cafe', 'kitchen'];
// the word's ink per kind, deep and warm on the cream (A3.14); sent with the request so the server keeps the same one
const WRAP_INK = { grill: '#7A2E12', bakery: '#8A3B12', cafe: '#4A2C1A', kitchen: '#2F5D2F' };
function wrapBox(ctx, W, H, format, word, rtl) {
  const face = rtl ? '"Secular One"' : 'Anton';
  const text = rtl ? word : word.toUpperCase();
  let size = Math.round(H * (format === 'story' ? 0.2 : 0.22));
  ctx.font = `400 ${size}px ${face}`;
  while (size > 60 && ctx.measureText(text).width > W - 80) {
    size -= 6;
    ctx.font = `400 ${size}px ${face}`;
  }
  return { face, text, size, foot: Math.round(H * (format === 'story' ? 0.52 : 0.55)) };
}
// The word alone on the cream, as the model is shown it (a PNG data URL for POST /ads/shots, idea "wrap").
// The model makes a feed picture 3:4 (it refuses 4:5, utils/ad_shots.ASPECT), and the ad lays it over the 4:5 feed
// cropping the top and bottom: the plate is drawn 3:4 with the word moved down by that crop, so it lands in place.
const PLATE_H = { square: 1080, feed: 1440, story: 1920 };
async function wrapPlate(format, word, rtl, ink) {
  const [W, H] = FORMATS[format];
  const PH = PLATE_H[format] || H;
  try { await Promise.all(['Anton', 'Secular One'].map((f) => document.fonts.load(`400 100px "${f}"`))); } catch { /* drawn with what loaded */ }
  const c = document.createElement('canvas');
  c.width = W;
  c.height = PH;
  const g = c.getContext('2d');
  g.fillStyle = WRAP_GROUND;
  g.fillRect(0, 0, W, PH);
  const b = wrapBox(g, W, H, format, word, rtl);
  g.font = `400 ${b.size}px ${b.face}`;
  g.fillStyle = ink;
  g.textAlign = 'center';
  g.direction = rtl ? 'rtl' : 'ltr';
  g.fillText(b.text, W / 2, b.foot + (PH - H) / 2);
  return c.toDataURL('image/png');
}
// Our word fitted to the model's letters: the picture is laid to cover the ad as made, and our word is moved and
// sized to the box of the model's letters (pixels of the word's ink). The model keeps the word near where it was
// shown but not exactly (American Crust test, 26 Nov 2026: its letters came out a little larger and higher, and
// showed as ghost outlines round ours); shrinking the picture to fit instead left cream borders at its edges.
// Returns { place, box } (box: wrapBox's word with its size, centre and foot fitted; box.own when the model's letters
// are true to ours, so the photo's own letters are kept, food really round them). Kept on the picture, per shape.
function wrapPlace(S, W, H, b, ctx) {
  const key = `${W}x${H}:${b.text}:${b.size}`;
  if (S.img.wrapFit && S.img.wrapFit.key === key) return S.img.wrapFit.fit;
  const k = Math.max(W / S.img.naturalWidth, H / S.img.naturalHeight);
  const base = [(W - S.img.naturalWidth * k) / 2, (H - S.img.naturalHeight * k) / 2, S.img.naturalWidth * k, S.img.naturalHeight * k];
  let box = { ...b, cx: W / 2 };
  try {
    const c = document.createElement('canvas');
    c.width = W;
    c.height = H;
    const g = c.getContext('2d', { willReadFrequently: true });
    g.drawImage(S.img, ...base);
    const y0 = Math.max(0, Math.round(b.foot - b.size * 1.5));
    const y1 = Math.min(H, Math.round(b.foot + b.size * 0.5));
    const d = g.getImageData(0, y0, W, y1 - y0).data;
    const [r, gg, bl] = [1, 3, 5].map((i) => parseInt(S.word.slice(i, i + 2), 16));
    // the letters' box from columns and rows that are largely the ink: dark seeds and crumbs scattered over the
    // picture are the ink's colour too, and alone they made the box the whole picture (American Crust, 26 Nov 2026)
    const bh = y1 - y0;
    const colN = new Uint32Array(W);
    const rowN = new Uint32Array(bh);
    for (let y = 0; y < bh; y += 1) {
      for (let x = 0; x < W; x += 1) {
        const i = (y * W + x) * 4;
        if (Math.abs(d[i] - r) + Math.abs(d[i + 1] - gg) + Math.abs(d[i + 2] - bl) < 60) { colN[x] += 1; rowN[y] += 1; }
      }
    }
    let x0 = W; let x1 = -1; let t0 = H; let t1 = -1;
    for (let x = 0; x < W; x += 1) if (colN[x] > bh * 0.12) { if (x < x0) x0 = x; x1 = x; }
    for (let y = 0; y < bh; y += 1) if (rowN[y] > W * 0.06) { if (y + y0 < t0) t0 = y + y0; t1 = y + y0; }
    // measured as it is drawn: centred (the ad's text was still aligned left here, which put "ours" half a width
    // to the right and slid the picture after it)
    ctx.save();
    ctx.font = `400 ${b.size}px ${b.face}`;
    ctx.textAlign = 'center';
    const m = ctx.measureText(b.text);
    ctx.restore();
    const o0 = W / 2 - m.actualBoundingBoxLeft; const o1 = W / 2 + m.actualBoundingBoxRight;
    const p0 = b.foot - m.actualBoundingBoxAscent; const p1 = b.foot + m.actualBoundingBoxDescent;
    if (x1 > x0 && t1 > t0) {
      const sx = (o1 - o0) / (x1 - x0); const sy = (p1 - p0) / (t1 - t0);
      const sc = (sx + sy) / 2;
      // only a small correction; letters far off are left where we drew them
      if (sc > 0.8 && sc < 1.25 && Math.abs(sx - sy) < 0.12) {
        const k = 1 / sc;
        box = { ...b, size: Math.round(b.size * k), cx: (x0 + x1) / 2 + (m.actualBoundingBoxLeft - m.actualBoundingBoxRight) * k / 2,
          foot: Math.round(t1 - m.actualBoundingBoxDescent * k) };
        // True to ours: nearly all of the model's ink inside our letters drawn at that fitted place (a misspelt or
        // extra letter puts ink outside them). The food covering some of the letters does not count against it.
        const t = document.createElement('canvas');
        t.width = W;
        t.height = bh;
        const tg = t.getContext('2d');
        tg.font = `400 ${box.size}px ${box.face}`;
        tg.textAlign = 'center';
        tg.lineJoin = 'round';
        tg.lineWidth = Math.max(8, box.size * 0.04);
        tg.strokeText(box.text, box.cx, box.foot - y0);
        tg.fillText(box.text, box.cx, box.foot - y0);
        const ours = tg.getImageData(0, 0, W, bh).data;
        let ink = 0; let inside = 0;
        for (let y = 0; y < bh; y += 2) {
          for (let x = 0; x < W; x += 2) {
            const i = (y * W + x) * 4;
            if (Math.abs(d[i] - r) + Math.abs(d[i + 1] - gg) + Math.abs(d[i + 2] - bl) < 60) {
              ink += 1;
              if (ours[i + 3] > 0) inside += 1;
            }
          }
        }
        box.own = ink > 200 && inside / ink > 0.9;
      }
    }
  } catch { /* another origin: drawn where we planned it */ }
  const fit = { place: base, box };
  S.img.wrapFit = { key, fit };
  return fit;
}
// The weave: our crisp word is drawn over the picture, then the food is put back wherever the picture shows it over
// a letter, so it stays in front just where the model put it in front and behind where the model hid it (forcing every
// other letter to the front fought the model's own weave, American Crust 26 Nov 2026). Only well inside our letters
// (an edge of the model's own letter there reads as a dashed line), and only where the picture is not the ink.
function weaveFood(ctx, img, place, b, ink, picInk, W) {
  const top = Math.max(0, Math.round(b.foot - b.size * 1.05));
  const h = Math.min(Math.round(b.size * 1.25), ctx.canvas.height - top);
  let ours;
  try { ours = ctx.getImageData(0, top, W, h); } catch { return; } // a picture from another origin: no weave
  const pic = document.createElement('canvas');
  pic.width = W;
  pic.height = h;
  const pg = pic.getContext('2d', { willReadFrequently: true });
  pg.drawImage(img, place[0], place[1] - top, place[2], place[3]);
  const p = pg.getImageData(0, 0, W, h).data;
  const o = ours.data;
  // our ink (the owner may recolour the word) and the ink the picture was made with
  const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const nearTo = ([r, g, bl]) => (d, i, t) => Math.abs(d[i] - r) + Math.abs(d[i + 1] - g) + Math.abs(d[i + 2] - bl) < t;
  const near = nearTo(rgb(ink));
  const nearPic = nearTo(rgb(picInk));
  const nearGround = nearTo(rgb(WRAP_GROUND));
  // our letters, then shrunk by R pixels so only their inside is touched
  const R = 6;
  const letter = new Uint8Array(W * h);
  for (let i = 0; i < W * h; i += 1) letter[i] = near(o, i * 4, 24) ? 1 : 0;
  const inner = new Uint8Array(W * h);
  for (let y = R; y < h - R; y += 1) {
    for (let x = R; x < W - R; x += 1) {
      const i = y * W + x;
      inner[i] = letter[i] && letter[i - R] && letter[i + R] && letter[i - R * W] && letter[i + R * W] ? 1 : 0;
    }
  }
  // Food is warm (crust, sauce, pasta, crumbs) or dark (pepper, seeds); the blend at the edge of the model's own
  // letters is neither, and came back as thin pale lines inside ours. Grown 5px so a white sesame seed or a pale
  // fleck inside the food stays with it.
  const food = new Uint8Array(W * h);
  for (let i = 0; i < W * h; i += 1) {
    const k = i * 4;
    const warm = p[k] - p[k + 2] > 20 && p[k] > 90;
    const darkBit = p[k] + p[k + 1] + p[k + 2] < 200;
    food[i] = p[k + 3] > 200 && (warm || darkBit) && !nearPic(p, k, 90) ? 1 : 0;
  }
  const G = 5;
  const grown = new Uint8Array(W * h);
  for (let y = 0; y < h; y += 1) {
    for (let x = 0; x < W; x += 1) {
      let on = 0;
      for (let d = -G; d <= G && !on; d += 1) { const xx = x + d; if (xx >= 0 && xx < W && food[y * W + xx]) on = 1; }
      grown[y * W + x] = on;
    }
  }
  for (let y = 0; y < h; y += 1) {
    for (let x = 0; x < W; x += 1) {
      const i = y * W + x;
      let on = 0;
      for (let d = -G; d <= G && !on; d += 1) { const yy = y + d; if (yy >= 0 && yy < h && grown[yy * W + x]) on = 1; }
      if (inner[i] && on && p[i * 4 + 3] > 200 && !nearPic(p, i * 4, 90) && !nearGround(p, i * 4, 70)) { o[i * 4] = p[i * 4]; o[i * 4 + 1] = p[i * 4 + 1]; o[i * 4 + 2] = p[i * 4 + 2]; }
    }
  }
  ctx.putImageData(ours, 0, top);
}

// "Product photo" (Tzvi, 8 Nov 2026, from the American Crust and Blazin' Boards tests): the owner's own product,
// photographed again by an image model on a set that fits the business (utils/ad_shots.py), the whole ad. One big
// word, led in by a short line in another voice; the product stands in front of the word when its cut-out came out.
function drawShoot(canvas, a) {
  // Another shape than the one photographed, until the owner photographs this one too (the panel offers it).
  if (!a.shot) { drawFullPhoto(canvas, a); return; }
  const { ctx, W, H, body, px, top } = begin(canvas, a.format, a.rtl);
  const S = a.shot;
  // A wrapped word's picture never zooms: the model's letters must stay under ours.
  const zoom = PARTS?.anim && S.idea !== 'wrap' ? 1 + (1 - easeOut(progress(PARTS.anim.t, 0, MOVE_ENDS))) * 0.1 : 1;
  // Made in this shape, so it covers the ad whole; a photo of another shape is centred and its edges kept.
  const cover = (img) => {
    const k = Math.max(W / img.naturalWidth, H / img.naturalHeight) * zoom;
    const w = img.naturalWidth * k;
    const h = img.naturalHeight * k;
    ctx.drawImage(img, (W - w) / 2, (H - h) / 2, w, h);
    return [(H - h) / 2, h];
  };
  ctx.imageSmoothingQuality = 'high';
  // "Wrapped round your word": the picture was made round this word at this place (wrapBox), so it is drawn there,
  // moved a little if the model's letters came out off ours (wrapPlace), on the cream where it then leaves an edge.
  const planned = S.idea === 'wrap' && S.wrap_word ? wrapBox(ctx, W, H, a.format, S.wrap_word, a.rtl) : null;
  const fitted = planned ? wrapPlace(S, W, H, planned, ctx) : null;
  const wrap = fitted ? fitted.box : null;
  const wrapAt = fitted ? fitted.place : null;
  if (wrapAt) ctx.drawImage(S.img, ...wrapAt);
  else cover(S.img);
  const dark = S.dark;
  const shade = ctx.createLinearGradient(0, 0, 0, H * 0.45);
  shade.addColorStop(0, dark ? 'rgba(0,0,0,.5)' : 'rgba(255,255,255,.45)');
  shade.addColorStop(1, dark ? 'rgba(0,0,0,0)' : 'rgba(255,255,255,0)');
  ctx.fillStyle = shade;
  if (!wrap) ctx.fillRect(0, 0, W, H * 0.45);
  const ink = (PARTS && PARTS.ink) || (dark ? '#F6E7C8' : '#1F2937');
  const word = (PARTS && PARTS.ink) || S.word;
  const PAD = 56;
  const big = wrap ? S.wrap_word : (a.words.big_word || a.words.key || '').trim();
  const lead = (a.words.lead || (big ? '' : a.words.headline) || '').trim();
  const bigFace = a.rtl ? '"Secular One"' : 'Anton';
  const leadFace = a.rtl ? '"Frank Ruhl Libre"' : '"Playfair Display"';
  ctx.textAlign = 'center';
  // The big word as large as the width allows, and no taller than a quarter of the ad.
  let size = Math.round(H * 0.24);
  ctx.font = `400 ${size}px ${bigFace}`;
  ctx.direction = dirOf(big, a.rtl);
  while (size > 60 && ctx.measureText(big.toUpperCase()).width > W - PAD * 2) {
    size -= 6;
    ctx.font = `400 ${size}px ${bigFace}`;
  }
  // With a cut-out, the word's foot goes a little behind the product's top; without one it stays above it, in the
  // top part the picture was made to keep plain.
  const productTop = S.cut ? cutTop(S.cut) * H : H;
  let foot = Math.min(H * (a.format === 'story' ? 0.5 : 0.47), S.cut ? productTop + size * 0.18 : H * (a.format === 'story' ? 0.42 : 0.4));
  if (wrap) { size = wrap.size; foot = wrap.foot; }
  let leadSize = px(64);
  ctx.font = `italic 600 ${leadSize}px ${leadFace}`;
  while (leadSize > 30 && ctx.measureText(lead).width > W - PAD * 2) {
    leadSize -= 4;
    ctx.font = `italic 600 ${leadSize}px ${leadFace}`;
  }
  let leadY = foot - size * 0.92 - px(18);
  // A tall product pushes the words up into the name at the top (sign-up test ad, 10 Nov 2026): never above
  // the name's own line. The words move down instead; the cut-out still stands in front of the big word.
  const clear = top + px(26) + px(24) - (leadY - (lead ? leadSize * 0.85 : -size * 0.08));
  // a wrapped word never moves: the picture was made round it where it is
  if (clear > 0 && !wrap) { leadY += clear; foot += clear; }
  if (clear > 0 && wrap) leadY += clear;
  part(ctx, 'words', [PAD, leadY - leadSize, W - PAD * 2, foot - leadY + leadSize], () => {
    // The name spaced out, as a label (Hebrew letters are not spaced).
    if (!a.rtl && 'letterSpacing' in ctx) ctx.letterSpacing = '0.28em';
    // a wrapped story's name a little lower, inside the part a WhatsApp chat shows (A8.10)
    say(ctx, (a.eyebrow || '').toUpperCase(), W / 2, top + px(26) + (wrap && a.format === 'story' ? 34 : 0), { size: Math.max(px(28), 32), weight: 700, colour: dark ? 'rgba(245,226,190,.9)' : 'rgba(31,41,55,.8)', align: 'center', body, rtl: a.rtl, max: W - PAD * 2 });
    if ('letterSpacing' in ctx) ctx.letterSpacing = '0px';
    if (lead) {
      ctx.font = `italic 600 ${leadSize}px ${leadFace}`;
      ctx.fillStyle = ink;
      ctx.direction = dirOf(lead, a.rtl);
      ctx.textAlign = 'center';
      ctx.fillText(lead, W / 2, leadY);
    }
    if (big) {
      ctx.font = `400 ${size}px ${bigFace}`;
      ctx.fillStyle = word;
      ctx.direction = dirOf(big, a.rtl);
      ctx.textAlign = 'center';
      if (wrap && wrap.own) {
        // the photo's own letters, as photographed with the food round them; nothing drawn over them (the word is
        // still the owner's, typed in the plate the model was shown)
      } else if (wrap) {
        // a 3px ring of the word's own ink covers the model's letters, a hair off ours (restaurants ad, 25 Nov 2026)
        ctx.shadowColor = word;
        ctx.shadowBlur = 0;
        [[3, 0], [-3, 0], [0, 3], [0, -3]].forEach(([dx, dy]) => { ctx.shadowOffsetX = dx; ctx.shadowOffsetY = dy; ctx.fillText(wrap.text, wrap.cx, foot); });
        ctx.shadowOffsetX = 0;
        ctx.shadowOffsetY = 0;
        ctx.shadowColor = 'transparent';
        ctx.fillText(wrap.text, wrap.cx, foot);
      } else {
        ctx.shadowColor = dark ? 'rgba(0,0,0,.35)' : 'rgba(255,255,255,.3)';
        ctx.shadowBlur = 30;
        ctx.fillText(a.rtl ? big : big.toUpperCase(), W / 2, foot);
        ctx.shadowColor = 'transparent';
        ctx.shadowBlur = 0;
      }
    }
  });
  if (wrap && !wrap.own && !(PARTS && isMoved('words'))) {
    weaveFood(ctx, S.img, wrapAt, wrap, /^#[0-9a-f]{6}$/i.test(word) ? word : S.word, S.word, W);
  } else if (S.cut && !(PARTS && isMoved('words'))) cover(S.cut);
  // A wrapped word's small print, set as a magazine would (Tzvi, 26 Nov 2026: "do all 4", from the "TWIST" poster in
  // docs/inspo/pinterest-pasta-posters-2026-11-25; ad rule A9.9 question 7): a short rule in the word's ink, then the
  // listing's own points in spaced small capitals, in the cream at the lower left that the diagonal food leaves
  // empty. A point that does not fit whole is left out, never cut with "…" (A2.2).
  if (wrap && !(PARTS && isMoved('words'))) {
    const pts = (a.words.points || []).map((x) => (x || '').trim()).filter(Boolean).slice(0, 3);
    const y0 = Math.round(wrap.foot + wrap.size * 0.3);
    const yMax = H - (a.format === 'story' ? 230 : 0) - 40 - 150 - 10 - px(90);
    const sz = 30;
    const lh = Math.round(sz * 1.45);
    const maxW = Math.round(W * 0.46);
    const x = a.rtl ? W - PAD : PAD;
    if (pts.length && yMax - y0 > lh * 2) {
      part(ctx, 'points', [a.rtl ? W - PAD - maxW : PAD, y0, maxW, yMax - y0], () => {
        ctx.fillStyle = word;
        ctx.fillRect(a.rtl ? W - PAD - 56 : PAD, y0, 56, 3);
        let y = y0 + px(18) + sz;
        ctx.font = `700 ${sz}px ${body}`;
        if (!a.rtl && 'letterSpacing' in ctx) ctx.letterSpacing = '0.16em';
        for (const pt of pts) {
          const text = a.rtl ? pt : pt.toUpperCase();
          const lines = wrapLines(ctx, text, maxW, 3);
          if (lines.some((l) => l.endsWith('…')) || y + (lines.length - 1) * lh > yMax) continue;
          lines.forEach((l) => { say(ctx, l, x, y, { size: sz, weight: 700, colour: word, align: a.rtl ? 'right' : 'left', body, rtl: a.rtl }); y += lh; });
          y += Math.round(lh * 0.4);
        }
        if ('letterSpacing' in ctx) ctx.letterSpacing = '0px';
      });
    }
  }
  // The foot on its own shade, so the price and link read over any photo.
  const footTop = H - (a.format === 'story' ? 230 : 0) - 40 - 150 - 10;
  const base = ctx.createLinearGradient(0, footTop - px(150), 0, H);
  base.addColorStop(0, 'rgba(0,0,0,0)');
  base.addColorStop(0.45, 'rgba(0,0,0,.55)');
  base.addColorStop(1, 'rgba(0,0,0,.75)');
  ctx.fillStyle = base;
  ctx.fillRect(0, footTop - px(150), W, H - footTop + px(150));
  // The price first and whole; the item's name after it, shortened only when it runs out of room.
  const name = [a.item?.name, a.item?.size].filter(Boolean).join(" · ");
  const price = a.item?.priceText || '';
  if (name || price) {
    part(ctx, 'price', [PAD, footTop - px(70), W - PAD * 2, px(60)], () => {
      const y = footTop - px(22);
      ctx.font = `800 ${px(44)}px ${body}`;
      const pw = price ? ctx.measureText(price).width + px(22) : 0;
      if (price) say(ctx, price, a.rtl ? W - PAD : PAD, y, { size: px(44), weight: 800, colour: dark ? word : '#FFFFFF', align: a.rtl ? 'right' : 'left', body, rtl: a.rtl });
      if (name) say(ctx, name, a.rtl ? W - PAD - pw : PAD + pw, y, { size: Math.max(px(32), 34), weight: 700, colour: '#FFF6E6', align: a.rtl ? 'right' : 'left', body, rtl: a.rtl, max: W - PAD * 2 - pw });
    });
  }
  cornerFoot(ctx, { W, H, format: a.format, rtl: a.rtl, cta: a.cta, shortUrl: a.shortUrl, qr: a.qr, body });
}

// "Giant words" (food/63d54525 LEMONADE, food/8d1dcab0): the headline as large
// as the ad allows, and the product small beside its end: the words are the ad.
function drawGiant(canvas, a) {
  const { ctx, W, H, body, head, px, top } = begin(canvas, a.format, a.rtl);
  const L = lookOf(a.look, a.brand, a.item.cut || a.item.img);
  ctx.fillStyle = L.bg;
  paintGround(ctx, W, H);
  const footTop = cornerFoot(ctx, { W, H, format: a.format, rtl: a.rtl, cta: a.cta, shortUrl: a.shortUrl, qr: a.qr, body });
  const PAD = 56;
  const textW = W - PAD * 2;
  const start = a.rtl ? W - PAD : PAD;
  const room = (footTop - top) * 0.66 - px(44);
  ctx.direction = dirOf(a.words.headline, a.rtl);
  let size = 60;
  for (let t = 210; t >= 60; t -= 4) {
    ctx.font = `800 ${t}px ${body}`;
    const ls = wrap(ctx, a.words.headline, textW, 99);
    if (ls.length <= 4 && ls.length * t * 1.02 <= room && ls.every((l) => ctx.measureText(l).width <= textW)) { size = t; break; }
  }
  ctx.font = `800 ${size}px ${body}`;
  const lines = wrap(ctx, a.words.headline, textW, 4);
  const blockH = px(44) + lines.length * size * 1.02;
  part(ctx, 'words', [PAD, top, textW, blockH], () => {
    say(ctx, (a.eyebrow || '').toUpperCase(), start, top + px(26), { size: px(30), colour: L.sub, align: a.rtl ? 'right' : 'left', body, rtl: a.rtl, max: textW });
    ctx.font = `800 ${size}px ${body}`;
    ctx.direction = dirOf(a.words.headline, a.rtl);
    ctx.textAlign = a.rtl ? 'right' : 'left';
    lines.forEach((l, i) => {
      const hasKey = a.words.key && lines.some((x) => x.includes(a.words.key));
      ctx.fillStyle = !hasKey && i === lines.length - 1 ? L.word : L.text;
      keyLine(ctx, l, start, top + px(44) + size * (i + 0.82) * 1.02, a.words.key, accentOf(L), `700 ${size}px ${head}`);
    });
  });
  const y = top + blockH + 16;
  const pw = W * 0.42;
  if (footTop - 16 - y > 120) {
    const [cx, cy, cw, ch] = product(ctx, a.item, a.rtl ? PAD : W - PAD - pw, y, pw, footTop - 16 - y);
    const r = Math.round(Math.min(94, ch * 0.3));
    sticker(ctx, { x: a.rtl ? cx + cw + r * 0.5 : cx - r * 0.5, y: cy + ch / 2, r, item: a.item, fromWord: a.fromWord, body });
  }
}

// "Poster" (Tzvi, 15 Nov 2026, from the library's 5/5s: DUPLO's CHEESE, 1 DAY LEFT, PROMO SUNDAY): one word as wide
// as the ad in one heavy face, the product cut out and standing in front of the word's lower half, one flat colour
// to every edge, and a quiet foot: the code and the link on the ground itself, no white plate.
function drawPoster(canvas, a) {
  const { ctx, W, H, body, px, top } = begin(canvas, a.format, a.rtl);
  const L = lookOf(a.look, a.brand, a.item.cut || a.item.img);
  ctx.fillStyle = L.bg;
  paintGround(ctx, W, H);
  const face = a.rtl ? '"Secular One"' : 'Anton';
  const M = 36;
  const QR = 150;
  const bottom = H - (a.format === 'story' ? 230 : 0) - 40;
  const footTop = bottom - QR - 20;
  const head = (a.words.headline || '').trim();
  const big0 = (a.words.big_word || a.words.key || head.split(/\s+/)[0] || '').trim();
  const big = a.rtl ? big0 : big0.toUpperCase();
  // One line, or two when the word is two and they come out bigger stacked.
  const ws = big.split(/\s+/);
  const maxH = (footTop - top) * 0.4;
  const sizeFor = (ls) => {
    ctx.font = `400 100px ${face}`;
    const ink = (l) => { ctx.direction = dirOf(l, a.rtl); const m = ctx.measureText(l); return (m.actualBoundingBoxLeft || 0) + (m.actualBoundingBoxRight || m.width); };
    const wide = Math.max(...ls.map(ink)) / 100;
    const capK = (ctx.measureText(ls[0]).actualBoundingBoxAscent || 72) / 100;
    return Math.min((W - M * 2) / wide, maxH / (ls.length * capK * 1.06), H * 0.34);
  };
  const options = [[big], ...(ws.length > 1 ? [[ws.slice(0, Math.ceil(ws.length / 2)).join(' '), ws.slice(Math.ceil(ws.length / 2)).join(' ')]] : [])];
  const lines = options.map((ls) => [ls, sizeFor(ls)]).sort((p, q) => q[1] - p[1])[0][0];
  const size = Math.floor(sizeFor(lines));
  ctx.font = `400 ${size}px ${face}`;
  const capH = ctx.measureText(lines[0]).actualBoundingBoxAscent || size * 0.72;
  const gap = capH * 0.06;
  const wordTop = top + px(64);
  const lastBase = wordTop + capH * lines.length + gap * (lines.length - 1);
  part(ctx, 'word', [M, wordTop, W - M * 2, lastBase - wordTop], () => {
    if (!a.rtl && 'letterSpacing' in ctx) ctx.letterSpacing = '0.28em';
    say(ctx, (a.eyebrow || '').toUpperCase(), W / 2, top + px(26), { size: Math.max(px(28), 32), weight: 700, colour: L.sub, align: 'center', body, rtl: a.rtl, max: W - M * 2 });
    if ('letterSpacing' in ctx) ctx.letterSpacing = '0px';
    ctx.font = `400 ${size}px ${face}`;
    ctx.fillStyle = L.word;
    ctx.textAlign = 'center';
    lines.forEach((l, i) => {
      ctx.direction = dirOf(l, a.rtl);
      // The letters' own ink centred, so a face whose letters overhang their advance stays inside.
      const m = ctx.measureText(l);
      const shift = ((m.actualBoundingBoxLeft || 0) - (m.actualBoundingBoxRight || 0)) / 2;
      ctx.fillText(l, W / 2 + shift, wordTop + capH * (i + 1) + gap * i);
    });
  });
  // The headline in the same face, under the product; left out when it is only the word again.
  const rest = head && head.toUpperCase() !== big0.toUpperCase() ? head : '';
  ctx.font = `400 ${px(54)}px ${face}`;
  const sub = rest ? wrap(ctx, rest, W - 128, 2) : [];
  const subH = sub.length * px(64);
  // The product's top stands in front of the word's lower half, its foot above the headline.
  const pTop = lastBase - capH * 0.5;
  const img = a.item.cut || a.item.img;
  const [cw, ch] = fitIn(img, W - 120, footTop - 24 - subH - (sub.length ? 24 : 0) - pTop);
  const cx = (W - cw) / 2;
  if (a.item.cut) shadowed(ctx, img, cx, pTop, cw, ch);
  else part(ctx, 'product', [cx, pTop, cw, ch], () => roundedImage(ctx, img, cx, pTop, cw, ch, 24));
  // Woven, like the library's BASIL and TWIST: the outer letters come back over the product, so it passes behind
  // them and in front of the middle ones. Not once a piece is dragged or while the moving ad brings them in.
  const still = !(PARTS && (isMoved('word') || isMoved('product') || (PARTS.anim && PARTS.anim.t < MOVE_ENDS)));
  if (still && a.item.cut) {
    ctx.save();
    ctx.font = `400 ${size}px ${face}`;
    ctx.fillStyle = L.word;
    ctx.textAlign = 'center';
    lines.forEach((l, i) => {
      if ([...l].length < 3) return;
      ctx.direction = dirOf(l, a.rtl);
      const m = ctx.measureText(l);
      const shift = ((m.actualBoundingBoxLeft || 0) - (m.actualBoundingBoxRight || 0)) / 2;
      const left = W / 2 + shift - (m.actualBoundingBoxLeft || m.width / 2);
      const right = W / 2 + shift + (m.actualBoundingBoxRight || m.width / 2);
      const chars = [...l];
      const [lc, rc] = ctx.direction === 'rtl' ? [chars[chars.length - 1], chars[0]] : [chars[0], chars[chars.length - 1]];
      const y = wordTop + capH * (i + 1) + gap * i;
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, y - capH - 4, left + ctx.measureText(lc).width, capH + 8);
      ctx.rect(right - ctx.measureText(rc).width, y - capH - 4, W, capH + 8);
      ctx.clip();
      ctx.fillText(l, W / 2 + shift, y);
      ctx.restore();
    });
    ctx.restore();
  }
  const r = Math.round(Math.min(100, ch * 0.28));
  sticker(ctx, { x: a.rtl ? cx + r * 0.6 : cx + cw - r * 0.6, y: pTop + ch - r * 0.7, r, item: a.item, fromWord: a.fromWord, body });
  if (sub.length) {
    part(ctx, 'words', [64, pTop + ch + 16, W - 128, subH + 10], () => {
      ctx.font = `400 ${px(54)}px ${face}`;
      ctx.fillStyle = L.text;
      ctx.textAlign = 'center';
      sub.forEach((l, i) => { ctx.direction = dirOf(l, a.rtl); ctx.fillText(a.rtl ? l : l.toUpperCase(), W / 2, pTop + ch + 16 + px(54) + i * px(64)); });
    });
  }
  ctx.textAlign = a.rtl ? 'right' : 'left';
  drawFooter(ctx, { W, PAD: 40, QR, rtl: a.rtl, dark: L.text.toUpperCase() === '#FFFFFF', cta: a.cta, shortUrl: a.shortUrl, qr: a.qr, body,
    px: (n) => n, start: a.rtl ? W - 40 : 40, textW: W - 80, bottom });
}

// "Half and half" (shop/7a3e4d8e, the pack and the nuts meeting on the line):
// the ad cut in two colours on a slant, the product standing across the cut.
function drawSplit(canvas, a) {
  const { ctx, W, H, body, head, px, top } = begin(canvas, a.format, a.rtl);
  const L = lookOf(a.look, a.brand, a.item.cut || a.item.img);
  ctx.fillStyle = L.bg;
  paintGround(ctx, W, H);
  const PAD = 64;
  const start = a.rtl ? W - PAD : PAD;
  ctx.font = `700 ${px(76)}px ${head}`;
  ctx.direction = dirOf(a.words.headline, a.rtl);
  const lines = wrap(ctx, a.words.headline, W - PAD * 2, 3);
  const wordsH = px(44) + lines.length * px(88);
  const bottom = H - (a.format === 'story' ? 230 : 0) - 210;
  const pTop = top + wordsH + 24;
  const midY = (pTop + bottom) / 2;
  const tilt = W * 0.06;
  ctx.fillStyle = L.foot;
  ctx.beginPath();
  ctx.moveTo(0, midY + (a.rtl ? -tilt : tilt));
  ctx.lineTo(W, midY + (a.rtl ? tilt : -tilt));
  ctx.lineTo(W, H);
  ctx.lineTo(0, H);
  ctx.closePath();
  ctx.fill();
  part(ctx, 'words', [PAD, top, W - PAD * 2, wordsH], () => {
    say(ctx, a.eyebrow, start, top + px(26), { size: px(30), colour: L.sub, align: a.rtl ? 'right' : 'left', body, rtl: a.rtl, max: W - PAD * 2 });
    ctx.font = `700 ${px(76)}px ${head}`;
    ctx.direction = dirOf(a.words.headline, a.rtl);
    ctx.textAlign = a.rtl ? 'right' : 'left';
    ctx.fillStyle = L.text;
    lines.forEach((l, i) => keyLine(ctx, l, start, top + px(44) + px(88) * (i + 1) - px(20), a.words.key, accentOf(L)));
  });
  const [cx, cy, cw, ch] = product(ctx, a.item, 50, pTop, W - 100, bottom - pTop);
  const r = Math.round(Math.min(104, ch * 0.3));
  sticker(ctx, { x: a.rtl ? cx + r * 0.7 : cx + cw - r * 0.7, y: cy + ch - r * 0.7, r, item: a.item, fromWord: a.fromWord, body });
  cornerFoot(ctx, { W, H, format: a.format, rtl: a.rtl, cta: a.cta, shortUrl: a.shortUrl, qr: a.qr, body });
}

// "Several together" (events/6cf70271, "Your feast, catered."): three of the
// business's own products around the page, the words in the space they leave.
function drawFeast(canvas, a) {
  const { ctx, W, H, body, head, px, top } = begin(canvas, a.format, a.rtl);
  const L = lookOf(a.look, a.brand, a.item.cut || a.item.img);
  ctx.fillStyle = L.bg;
  paintGround(ctx, W, H);
  const footTop = cornerFoot(ctx, { W, H, format: a.format, rtl: a.rtl, cta: a.cta, shortUrl: a.shortUrl, qr: a.qr, body });
  const rest = (a.pool || []).filter((it) => it.name !== a.item.name);
  const three = [a.item, ...rest].slice(0, 3);
  const zone = footTop - top;
  const G = 28;
  const wordW = W * 0.5;
  const upH = zone * 0.44;
  const PAD = 56;
  const start = a.rtl ? W - PAD : PAD;
  // The first product beside the words; the other two in a row under them.
  const boxes = [
    [a.rtl ? PAD : W - PAD - (W - wordW - PAD * 2 - G), top, W - wordW - PAD * 2 - G, upH],
    [PAD, top + upH + G, (W - PAD * 2 - G) / 2, zone - upH - G * 2],
    [PAD + (W - PAD * 2 - G) / 2 + G, top + upH + G, (W - PAD * 2 - G) / 2, zone - upH - G * 2],
  ];
  three.forEach((it, i) => {
    const img = it.cut || it.img;
    const [b0, b1, b2, b3] = boxes[i];
    const [cw, ch] = fitIn(img, b2, b3);
    const x = b0 + (b2 - cw) / 2;
    const y = b1 + (b3 - ch) / 2;
    shadowed(ctx, img, x, y, cw, ch, 36, 18, { name: i ? `product${i + 1}` : 'product', tilt: [-0.05, 0.04, -0.03][i] });
  });
  ctx.font = `800 ${px(66)}px ${head}`;
  ctx.direction = dirOf(a.words.headline, a.rtl);
  const lines = wrap(ctx, a.words.headline, wordW, 5);
  const wordsH = px(44) + lines.length * px(78);
  const wy = top + Math.max(0, (upH - wordsH) / 2);
  part(ctx, 'words', [a.rtl ? W - PAD - wordW : PAD, wy, wordW, wordsH], () => {
    say(ctx, a.eyebrow, start, wy + px(26), { size: px(30), colour: L.sub, align: a.rtl ? 'right' : 'left', body, rtl: a.rtl, max: wordW });
    ctx.font = `800 ${px(66)}px ${head}`;
    ctx.direction = dirOf(a.words.headline, a.rtl);
    ctx.textAlign = a.rtl ? 'right' : 'left';
    lines.forEach((l, i) => {
      const hasKey = a.words.key && lines.some((x) => x.includes(a.words.key));
      ctx.fillStyle = !hasKey && i === lines.length - 1 ? L.word : L.text;
      keyLine(ctx, l, start, wy + px(44) + px(78) * (i + 1) - px(18), a.words.key, accentOf(L));
    });
  });
}

// Words that would contradict the picture (ad rules 9e.8): a price typed
// into the words that is not the price of the item in the ad.
export function adIssues(words, item) {
  if (!words) return [];
  const text = [words.headline, ...(words.points || []), words.big_word, words.caller, words.decline,
    words.search, words.switches, words.checklist, words.situations, words.mirror, words.chat, words.post,
    words.versus, words.reasons, words.honest, words.moment].join(' ');
  const prices = `${text} ${words.deal || ''}`.match(/[$€£₪]\s?\d[\d,.]*|\d[\d,.]*\s?(?:₪|ILS|NIS|USD|EUR|\$|ש"ח|שקל)/gi) || [];
  const own = item ? String(Math.round(item.price)) : null;
  return prices.filter((p) => p.replace(/[^\d]/g, '') !== own).length ? ['price'] : [];
}

// Every design, drawn the same way for the big picture and the small
// previews. `native` (Story) is drawn in the story shape only.
// A gallery design is "layout:look" (THEMED below); the rest are one look.
// The words each 9f layout reads, and edits in the panel.
const NEW_FIELDS = ['lead', 'situations', 'mirror', 'chat', 'post', 'versus', 'reasons', 'honest', 'moment', 'people'];
const AD_TABS = ['words', 'look', 'extras', 'share'];
// Where a tap on each piece of the ad leads in the options, and the control there to ring.
const TAB_OF_PIECE = { words: ['words'], word: ['words'], extra: ['words'], product: ['words', 'products'], name: ['words', 'products'],
  price: ['extras', 'price'], logo: ['extras', 'logo'], review: ['extras', 'review'], deal: ['extras', 'deal'], qr: ['share'], link: ['share'] };
const FIELD_OF = { situation: 'situations', mirror: 'mirror', chat: 'chat', post: 'post', versus: 'versus',
  reasons: 'reasons', honest: 'honest', moment: 'moment' };
// "Labels" (the bag and foot diagrams, docs/inspo/ad-videos-2026-11-07): the product in the middle, its listing's
// own facts pointing at it. docs/ads/blueprints/design-labels.md.
function drawLabels(canvas, a) {
  const { ctx, W, H, body, head, px, top } = begin(canvas, a.format, a.rtl);
  const L = lookOf(a.look, a.brand, a.item.cut || a.item.img);
  ctx.fillStyle = L.bg;
  paintGround(ctx, W, H);
  const footTop = cornerFoot(ctx, { W, H, format: a.format, rtl: a.rtl, cta: a.cta, shortUrl: a.shortUrl, qr: a.qr, body });
  const PAD = 56;
  const textW = W - PAD * 2;
  const start = a.rtl ? W - PAD : PAD;
  ctx.font = `700 ${px(64)}px ${head}`;
  ctx.direction = dirOf(a.words.headline, a.rtl);
  const lines = wrap(ctx, a.words.headline, textW, 2);
  const blockH = px(44) + lines.length * px(74);
  part(ctx, 'words', [PAD, top, textW, blockH], () => {
    say(ctx, (a.eyebrow || '').toUpperCase(), start, top + px(26), { size: px(30), colour: L.sub, align: a.rtl ? 'right' : 'left', body, rtl: a.rtl, max: textW });
    ctx.font = `700 ${px(64)}px ${head}`;
    ctx.direction = dirOf(a.words.headline, a.rtl);
    ctx.textAlign = a.rtl ? 'right' : 'left';
    ctx.fillStyle = L.text;
    lines.forEach((l, i) => keyLine(ctx, l, start, top + px(44) + px(74) * (i + 1) - px(16), a.words.key, accentOf(L)));
  });
  const y0 = top + blockH + 30;
  const pw = W * 0.4;
  const [cx, cy, cw, ch] = product(ctx, a.item, (W - pw) / 2, y0, pw, footTop - 30 - y0);
  const pts = (a.words.points || []).slice(0, 3);
  const colW = Math.max(200, (W - cw) / 2 - PAD - 30);
  const size = px(32);
  part(ctx, 'labels', [PAD, cy, W - PAD * 2, ch], () => pts.forEach((p, i) => {
    const left = (i % 2 === 0) !== a.rtl;
    const ty = cy + ch * (pts.length === 1 ? 0.5 : 0.18 + (0.64 * i) / (pts.length - 1));
    ctx.font = `600 ${size}px ${body}`;
    ctx.direction = dirOf(p, a.rtl);
    const ls = wrap(ctx, p, colW, 3);
    ctx.fillStyle = L.text;
    ctx.textAlign = left ? 'right' : 'left';
    const tx = left ? PAD + colW : W - PAD - colW;
    ls.forEach((l, j) => ctx.fillText(l, tx, ty + (j - (ls.length - 1) / 2) * size * 1.2 + size * 0.35));
    // A thin line from the words to the product, ending in a dot on it.
    const px0 = left ? tx + 14 : tx - 14;
    const px1 = left ? cx + cw * 0.22 : cx + cw * 0.78;
    ctx.strokeStyle = L.text;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(px0, ty);
    ctx.lineTo(px1, ty);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(px1, ty, 8, 0, Math.PI * 2);
    ctx.fill();
  }));
  const r = Math.round(Math.min(94, ch * 0.3));
  sticker(ctx, { x: a.rtl ? cx + r * 0.3 : cx + cw - r * 0.3, y: cy + ch - r * 0.4, r, item: a.item, fromWord: a.fromWord, body });
}
// A real review (public, 4 or 5 stars, the reviewer's own words) as a small bubble on any design, and the
// owner's real deal with its end date (rules A4.4, A4.3, A5.2). Both the owner's choice, both draggable.
// Whether a picture has no see-through parts at its edges (a logo on its own ground), measured once.
const SOLID = new WeakMap();
function solidImage(img) {
  if (SOLID.has(img)) return SOLID.get(img);
  let solid = true;
  try {
    const c = document.createElement('canvas');
    c.width = 32;
    c.height = 32;
    const x = c.getContext('2d');
    x.drawImage(img, 0, 0, 32, 32);
    const d = x.getImageData(0, 0, 32, 32).data;
    for (let i = 0; i < 32 && solid; i += 1) {
      for (const [px, py] of [[i, 0], [i, 31], [0, i], [31, i]]) if (d[(py * 32 + px) * 4 + 3] < 250) { solid = false; break; }
    }
  } catch (e) { solid = false; }
  SOLID.set(img, solid);
  return solid;
}
function extras(canvas, a) {
  const ctx = canvas.getContext('2d');
  const { width: W, height: H } = canvas;
  const body = bodyFont(a.rtl);
  const story = a.format === 'story';
  if (a.deal) {
    // Top middle, where the business name was; a status keeps its top clear, so there it sits above the link.
    ctx.font = `800 32px ${body}`;
    ctx.direction = dirOf(a.deal, a.rtl);
    const text = wrap(ctx, a.deal, W * 0.7, 1)[0] || '';
    const w = ctx.measureText(text).width + 44;
    const h = 54;
    const x = (W - w) / 2;
    const y = story ? footTopOf(a.format, H) - h - 30 : 18;
    part(ctx, 'deal', [x, y, w, h], () => {
      ctx.fillStyle = '#FFD600';
      ctx.shadowColor = 'rgba(0,0,0,.25)';
      ctx.shadowBlur = 14;
      ctx.beginPath();
      ctx.roundRect(x, y, w, h, h / 2);
      ctx.fill();
      ctx.shadowColor = 'transparent';
      ctx.fillStyle = INK;
      ctx.textAlign = 'center';
      ctx.font = `800 32px ${body}`;
      ctx.fillText(text, x + w / 2, y + h * 0.68);
    });
  }
  const rv = a.reviewChip;
  if (rv) {
    const w = Math.min(600, W - 80);
    ctx.font = `600 32px ${body}`;
    ctx.direction = dirOf(rv.text, a.rtl);
    const lines = wrap(ctx, `“${rv.text}”`, w - 56, 2);
    const h = 70 + lines.length * 42;
    const x = a.rtl ? 40 : W - 40 - w;
    const y = footTopOf(a.format, H) - h - 24;
    part(ctx, 'review', [x, y, w, h], () => {
      ctx.fillStyle = '#FFFFFF';
      ctx.shadowColor = 'rgba(0,0,0,.22)';
      ctx.shadowBlur = 24;
      ctx.shadowOffsetY = 8;
      ctx.beginPath();
      ctx.roundRect(x, y, w, h, 28);
      ctx.fill();
      ctx.shadowColor = 'transparent';
      ctx.shadowBlur = 0;
      ctx.shadowOffsetY = 0;
      const tx = a.rtl ? x + w - 28 : x + 28;
      ctx.textAlign = a.rtl ? 'right' : 'left';
      ctx.fillStyle = '#B7791F';
      ctx.font = `700 30px ${body}`;
      ctx.direction = a.rtl ? 'rtl' : 'ltr';
      const stars = '★'.repeat(Math.max(1, Math.min(5, Math.round(rv.rating || 5))));
      const who = (rv.name || '').trim().split(/\s+/)[0] || '';
      ctx.fillText(who ? `${stars}  ${who}` : stars, tx, y + 46);
      ctx.fillStyle = INK;
      ctx.font = `600 32px ${body}`;
      ctx.direction = dirOf(rv.text, a.rtl);
      lines.forEach((l, i) => ctx.fillText(l, tx, y + 92 + i * 42));
    });
  }
  // The owner's own line, on any design (Tzvi, 18 Nov 2026: "doesnt allow businesses to write their own words or
  // add another line"). Above the foot (and above a review), movable like every other piece. Set in the headline's
  // face on a label of the headline's accent colour (19 Nov: a plain white label looked pasted on), white when the
  // design gives no headline style.
  const extra = (a.words?.extra || '').trim();
  if (extra) {
    const hs = PARTS && PARTS.headStyle;
    const face = (hs && /\d+(?:\.\d+)?px\s*(.+)$/.exec(hs.font)?.[1]) || (PARTS && PARTS.font) || headFont(a.rtl);
    const ground = (hs && /^#[0-9a-f]{6}$/i.test(hs.accent || '') && hs.accent) || (hs && /^#[0-9a-f]{6}$/i.test(hs.ink) && hs.ink) || '#FFFFFF';
    const lum = (c) => { const n = parseInt(c.slice(1), 16); return (0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255; };
    const word = lum(ground) > 0.6 ? INK : '#FFFFFF';
    const eFont = `800 34px ${face}`;
    ctx.font = eFont;
    ctx.direction = dirOf(extra, a.rtl);
    const lines = wrap(ctx, extra, W * 0.74, 2);
    const w = Math.max(...lines.map((l) => ctx.measureText(l).width)) + 56;
    const h = 30 + lines.length * 44;
    const x = (W - w) / 2;
    const rvBox = PARTS && PARTS.boxes.review;
    // Where it covers the least of every word and piece already drawn (a design's own buttons too), nearest to
    // just above the foot: any word it would cover counts most, then the area of pieces (the product a third, a background photo a tenth).
    const ov = (b, by) => Math.max(0, Math.min(x + w, b[0] + b[2]) - Math.max(x, b[0]) + 8) * Math.max(0, Math.min(by + h, b[1] + b[3]) - Math.max(by, b[1]) + 8);
    const boxes = Object.entries((PARTS && PARTS.boxes) || {}).filter(([nm]) => nm !== 'extra' && nm !== 'logo');
    const cost = (by) => ((PARTS && PARTS.texts) || []).reduce((t, b) => t + (ov(b, by) > 0 ? 1e7 : 0), 0)
      + boxes.reduce((t, [nm, b]) => t + ov(b, by) * (nm.startsWith('product') ? 0.3 : nm === 'photo' ? 0.1 : 1), 0);
    const y0 = (rvBox ? rvBox[1] - 16 : footTopOf(a.format, H) - 24) - h;
    let y = y0;
    for (let by = y0, best = cost(y0); by > (story ? 236 : H * 0.15) && best > 0; by -= 12) {
      const c = cost(by);
      if (c < best) { best = c; y = by; }
    }
    part(ctx, 'extra', [x, y, w, h], () => {
      ctx.fillStyle = ground;
      ctx.shadowColor = 'rgba(0,0,0,.22)';
      ctx.shadowBlur = 18;
      ctx.beginPath();
      ctx.roundRect(x, y, w, h, 22);
      ctx.fill();
      ctx.shadowColor = 'transparent';
      ctx.fillStyle = word;
      ctx.textAlign = 'center';
      ctx.font = eFont;
      lines.forEach((l, i) => ctx.fillText(l, x + w / 2, y + 50 + i * 44));
    });
  }
  // Last, so it keeps clear of everything above, the deal and the review included.
  const q = PARTS && PARTS.boxes.qr;
  const lk = PARTS && PARTS.boxes.link;
  if (a.logo && q) {
    // The business's own logo (ad rule A4.6, Tzvi 11 Nov 2026: "the ad doesnt show their logo"). Where the
    // library's 5/5 ads put it (12 Nov): small, in the top corner the headline leaves free, about a tenth of the
    // width. A logo with see-through parts brings a white tile so it reads on any ground; a solid one its own.
    const img = a.logo;
    const solid = solidImage(img);
    const m = solid ? 0 : 12;
    const ratio = img.naturalWidth / img.naturalHeight;
    const top = story ? STORY_TOP : 0;
    const foot = story ? H - 230 : H;
    const free = (bx, by, bw, bh, skipProduct) => bx >= 0 && bx + bw <= W && by >= top && by + bh <= foot
      && Object.entries(PARTS.boxes).every(([nm, b]) => nm === 'logo' || (skipProduct && nm.startsWith('product'))
        || bx >= b[0] + b[2] + 12 || bx + bw + 12 <= b[0] || by >= b[1] + b[3] + 12 || by + bh + 12 <= b[1])
      && PARTS.texts.every((b) => bx >= b[0] + b[2] + 12 || bx + bw + 12 <= b[0] || by >= b[1] + b[3] + 12 || by + bh + 12 <= b[1]);
    // Never under 60px of logo (the check fails under 54): a wide logo may then take up to 42% of the width.
    const sizeAt = (h0) => {
      const w0 = Math.min(W * 0.42, Math.max(ratio * (h0 - m * 2) + m * 2, ratio * 60 + m * 2));
      return [w0, Math.min(Math.max(h0, 60 + m * 2), (w0 - m * 2) / ratio + m * 2)];
    };
    const edge = Math.round(W * 0.045);
    const y0 = story ? 236 : edge;
    // Tall enough that its letters are 30px (A4.6, 18 Nov 2026), up to a fifth of the width; a small-lettered badge
    // stays at the usual size and the owner is told (logoReads).
    const share = logoLetterShare(img);
    const base = share && logoReads(img) ? Math.max(W * 0.085, (LOGO_LETTER_PX / share) * 1.1 + m * 2) : W * 0.085;
    let got = null;
    for (const skipProduct of [false, true]) {
      for (const sh of base > W * 0.085 ? [1, 0.92] : [1, 0.8]) {
        const [tw, th] = sizeAt(base * sh);
        const corners = [[W - edge - tw, y0], [edge, y0], [(W - tw) / 2, y0]];
        if (a.rtl) corners.unshift(corners.splice(1, 1)[0]);
        const at = corners.find(([bx, by]) => free(bx, by, tw, th, skipProduct));
        if (at) { got = [at[0], at[1], tw, th]; break; }
      }
      if (got) break;
    }
    if (!got) {
      // No top corner is free: the first spot round the code (or under the link) that covers nothing.
      for (const sh of [1, 0.8, 0.64]) {
        const [tw, th] = sizeAt(Math.max(64, q[3] * 0.66 * sh));
        const spots = [[q[0] + (q[2] - tw) / 2, q[1] - 16 - th], [q[0] - 16 - tw, q[1] + (q[3] - th) / 2],
          [q[0] + q[2] + 16, q[1] + (q[3] - th) / 2], [q[0] + (q[2] - tw) / 2, q[1] + q[3] + 16]];
        if (lk) spots.push([a.rtl ? lk[0] + lk[2] - tw : lk[0], lk[1] + lk[3] + 12]);
        const at = spots.find(([bx, by]) => free(bx, by, tw, th, true));
        if (at) { got = [at[0], at[1], tw, th]; break; }
      }
    }
    // Still nothing: the first free place anywhere, top first, rather than over a word.
    for (const sh of [0.8, 0.64]) {
      if (got) break;
      const [tw, th] = sizeAt(W * 0.085 * sh);
      for (let by = top + 16; by + th <= foot - 16 && !got; by += 24) {
        for (let bx = 16; bx + tw <= W - 16; bx += 24) {
          if (free(bx, by, tw, th, true)) { got = [bx, by, tw, th]; break; }
        }
      }
    }
    if (!got) return;
    const [x, y, tw, th] = got;
    const k = Math.min((tw - m * 2) / img.naturalWidth, (th - m * 2) / img.naturalHeight);
    const w = img.naturalWidth * k;
    const h = img.naturalHeight * k;
    part(ctx, 'logo', [x, y, tw, th], () => {
      ctx.save();
      ctx.shadowColor = 'rgba(0,0,0,.18)';
      ctx.shadowBlur = 12;
      ctx.beginPath();
      ctx.roundRect(x, y, tw, th, solid ? Math.min(12, th * 0.15) : 14);
      if (!solid) {
        ctx.fillStyle = '#FFFFFF';
        ctx.fill();
        ctx.shadowColor = 'transparent';
      } else {
        ctx.fillStyle = 'rgba(0,0,0,0)';
        ctx.fill();
        ctx.clip();
      }
      ctx.drawImage(img, x + (tw - w) / 2, y + (th - h) / 2, w, h);
      ctx.restore();
    });
  }
}
const THEMED = { behind: drawBehind, phonepop: drawPhonePop, calling: drawCalling,
  notify: drawNotify, search: drawSearch, toggle: drawToggle, checklist: drawChecklist, custom: drawCustom,
  situation: drawSituation, mirror: drawMirror, chat: drawChat, post: drawPost, versus: drawVersus,
  reasons: drawReasons, honest: drawHonest, moment: drawMoment,
  shoot: drawShoot, fullphoto: drawFullPhoto, giant: drawGiant, poster: drawPoster, split: drawSplit, feast: drawFeast, labels: drawLabels };
// Each layout opens in its own colour, so the gallery is not one ad repeated
// (Tzvi, 5 Nov 2026: "all very similar"). The owner's pick then replaces it.
const START_LOOK = { behind: 'cream', phonepop: 'own', calling: 'night', notify: 'navy', search: 'cream', toggle: 'sun',
  checklist: 'own', situation: 'night', mirror: 'cream', chat: 'navy', post: 'cream', versus: 'sun', reasons: 'own',
  honest: 'night', moment: 'navy', giant: 'sun', poster: 'cream', split: 'navy', feast: 'own', labels: 'cream' };
// The designs in the gallery, by family, most different first.
const FAMILIES = [
  ['lead', ['custom', 'poster', 'shoot', 'fullphoto', 'giant', 'labels', 'split', 'feast', 'behind', 'bigwords', 'torn', 'colour']],
  ['screens', ['phonepop', 'calling', 'phone', 'notify', 'search', 'toggle', 'checklist', 'chat', 'post']],
  ['words', ['situation', 'mirror', 'versus', 'reasons', 'honest', 'moment', 'question', 'review', 'note']],
  ['simple', ['clean', 'night', 'grid', 'gallery', 'items', 'native']],
];
// The fixed designs whose ground takes a colour; white words, so dark ones only.
// A slight turn, so a product does not sit square like a pasted picture.
const TILT = { behind: -0.035, giant: -0.07, split: 0.03, custom: -0.03, situation: 0.025, moment: -0.025 };
// Fine grain over the ad: a clean render reads as an ad. Never over an exact colour.
let grainTile = null;
function paintGrain(ctx, W, H) {
  if (!grainTile) {
    grainTile = document.createElement('canvas');
    grainTile.width = 128;
    grainTile.height = 128;
    const x = grainTile.getContext('2d');
    const d = x.createImageData(128, 128);
    for (let i = 0; i < d.data.length; i += 4) {
      const v = Math.random() > 0.5 ? 255 : 0;
      d.data[i] = v; d.data[i + 1] = v; d.data[i + 2] = v;
      d.data[i + 3] = Math.random() * 16;
    }
    x.putImageData(d, 0, 0);
  }
  ctx.save();
  ctx.fillStyle = ctx.createPattern(grainTile, 'repeat');
  ctx.fillRect(0, 0, W, H);
  ctx.restore();
}
// The designs that are a menu or an order screen: their price is the point, so it shows with the switch off.
const PRICE_ON = new Set(['items', 'phonepop']);
const CUT_ONLY = ['poster', 'behind', 'phonepop', 'calling', 'split', 'feast'];
const COLOUR_FIXED = ['colour', 'bigwords', 'grid', 'torn', 'question', 'phone'];
const DARK_RGB = { night: [23, 23, 26], navy: [18, 59, 87] };
// Every word a design writes, where it lands in the ad's own units, so the logo never sits on one (some lines, like
// the business's name, are not movable pieces and so are not in PARTS.boxes).
if (typeof CanvasRenderingContext2D !== 'undefined' && !CanvasRenderingContext2D.prototype.__adWords) {
  const fill = CanvasRenderingContext2D.prototype.fillText;
  CanvasRenderingContext2D.prototype.__adWords = true;
  CanvasRenderingContext2D.prototype.fillText = function adFill(s, x, y, ...r) {
    const T = PARTS && PARTS.texts;
    if (T && this === PARTS.ctx && String(s).trim()) {
      const tm = this.measureText(s);
      const al = this.textAlign;
      const fromRight = al === 'right' || (al === 'start' && this.direction === 'rtl') || (al === 'end' && this.direction !== 'rtl');
      const x0 = al === 'center' ? x - tm.width / 2 : (fromRight ? x - tm.width : x);
      // In the ad's 1080-wide numbers: sharpCanvas's getTransform already takes its scale out.
      const m = this.getTransform();
      const a = m.transformPoint(new DOMPoint(x0, y - (tm.actualBoundingBoxAscent || 0)));
      const c = m.transformPoint(new DOMPoint(x0 + tm.width, y + (tm.actualBoundingBoxDescent || 0)));
      T.push([Math.min(a.x, c.x), Math.min(a.y, c.y), Math.abs(c.x - a.x), Math.abs(c.y - a.y)]);
    }
    return fill.call(this, s, x, y, ...r);
  };
}
// Every picture a design draws, where it lands, so holiday props are not laid over a photo tile (only while measuring).
if (typeof CanvasRenderingContext2D !== 'undefined' && !CanvasRenderingContext2D.prototype.__adPics) {
  const draw = CanvasRenderingContext2D.prototype.drawImage;
  CanvasRenderingContext2D.prototype.__adPics = true;
  CanvasRenderingContext2D.prototype.drawImage = function adDraw(img, ...r) {
    const P = PARTS && PARTS.pics;
    if (P && this === PARTS.ctx && (r.length === 4 || r.length === 8)) {
      const [x, y, w, h] = r.length === 4 ? r : r.slice(4);
      const m = this.getTransform();
      const pts = [[x, y], [x + w, y], [x, y + h], [x + w, y + h]].map(([px, py]) => m.transformPoint(new DOMPoint(px, py)));
      const xs = pts.map((q) => q.x);
      const ys = pts.map((q) => q.y);
      P.push([Math.min(...xs), Math.min(...ys), Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)]);
    }
    return draw.call(this, img, ...r);
  };
}
function render(target, design, a0) {
  let a = a0;
  if (a.scene?.floor && !a.sceneMeasure && !a.sceneAt) {
    // Drawn once to learn where the design puts the product, then again with the set's tabletop there.
    const boxes = {};
    render(target, design, { ...a, sceneMeasure: true, boxes, anim: null, stats: null });
    const b = boxes.product;
    if (b) a = { ...a, sceneAt: b[1] + b[3] * 0.975 };
  }
  if (a.festive && a.decor && !a.decorAt && !a.sceneMeasure && !a.decorMeasure) {
    // Drawn once as a still to learn where every word and piece lands, then the props go where none is.
    const boxes = {};
    const texts = [];
    const pics = [];
    render(target, design, { ...a, decorMeasure: true, boxes, textsOut: texts, picsOut: pics, anim: null, stats: null });
    const c = sharpCanvas(target, a.scale || 1);
    const own = (a.items || []).filter((it) => it.cut && it.name !== a.item?.name).slice(0, 2);
    const decor = { ...a.decor, ...Object.fromEntries(own.map((it) => [`own:${it.name}`, it.cut])) };
    a = { ...a, decor, decorAt: placeDecor(c.width, c.height, boxes, texts, pics, a.format, `${design}|${a.format}|${a.rtl}`,
      DECOR[a.festive] || [], own.map((it) => `own:${it.name}`)) };
  }
  const canvas = sharpCanvas(target, a.scale || 1);
  const [layout, lookKey] = design.split(':');
  const look = lookKey || a.look;
  const anim = a.anim ? Object.assign(a.anim, { layout, rtl: a.rtl, total: a.anim.n || a.anim.total, n: 0 }) : null;
  const finish = (ctx) => {
    ctx.shadowColor = 'transparent';
    if (a.grain) paintGrain(ctx, canvas.width, canvas.height);
    PARTS.later.forEach((paint) => paint());
    if (a.textsOut) a.textsOut.push(...PARTS.texts);
    if (a.decorAt) paintDecor(ctx, a.decorAt, a.decor);
    if (anim && anim.cover > 0) hookCard(ctx, canvas.width, canvas.height, anim, a);
  };
  if (THEMED[layout]) {
    PARTS = { texts: [], pics: a.picsOut || null, ctx: canvas.getContext('2d'), moves: a.moves || {}, boxes: a.boxes || {}, later: [], font: a.font || null, ink: a.ink || null, photo: a.photo || null, tilt: TILT[layout] || 0, anim, strips: !!a.strips, stats: a.stats || null,
      scene: a.scene?.img || null, sceneLight: !!a.scene?.light, sceneLights: !!a.scene?.lights, sceneRtl: a.rtl,
      sceneFloor: a.scene?.floor || 0, sceneAt: a.sceneAt || 0, festive: a.festive || '' };
    try {
      THEMED[layout](canvas, look ? { ...a, look } : a);
      extras(canvas, look ? { ...a, look } : a);
      finish(canvas.getContext('2d'));
    } finally {
      PARTS = null;
    }
    // "Make your own" has its own ground and words where the ribbon would sit.
    if (HOLIDAYS.includes(look) && layout !== 'custom') holidayRibbon(canvas, a.format, a.greeting, a.rtl);
    return undefined;
  }
  // One look each, so no font or word colour here; pieces move all the same.
  PARTS = { texts: [], pics: a.picsOut || null, ctx: canvas.getContext('2d'), moves: a.moves || {}, boxes: a.boxes || {}, later: [], font: null, ink: null, photo: a.photo || null, col: a.col || null, anim, strips: !!a.strips, stats: a.stats || null };
  try {
    const fixed = { phone: drawPhone, torn: drawTorn, review: drawReview, native: drawStory, colour: drawColour,
      bigwords: drawBigWords, grid: drawGrid, items: drawItems, note: drawNote, question: drawQuestion }[design];
    if (fixed) fixed(canvas, a);
    else draw(canvas, { ...a, design });
    extras(canvas, design === 'review' ? { ...a, reviewChip: null } : a);
    finish(canvas.getContext('2d'));
  } finally {
    PARTS = null;
  }
  if (HOLIDAYS.includes(look)) holidayRibbon(canvas, a.format, a.greeting, a.rtl);
  return undefined;
}

// A colour by its hex code first (Tzvi, 6 Nov 2026). A browser's own picker
// cannot be told to open in hex, so the code sits beside it, typed or pasted.
function HexPicker({ value, fallback, onChange, testid, label }) {
  const [draft, setDraft] = useState(value || '');
  useEffect(() => { setDraft(value || ''); }, [value]);
  const take = (raw) => {
    setDraft(raw);
    const v = raw.trim().replace(/^#?/, '#');
    const full = /^#[0-9a-f]{3}$/i.test(v) ? `#${v[1]}${v[1]}${v[2]}${v[2]}${v[3]}${v[3]}` : v;
    if (/^#[0-9a-f]{6}$/i.test(full)) onChange(full.toUpperCase());
  };
  return (
    <span className="inline-flex items-center gap-1.5">
      <input type="color" value={value || fallback} onChange={(e) => onChange(e.target.value.toUpperCase())} aria-label={label}
        className="w-8 h-8 p-0 border-0 bg-transparent cursor-pointer" data-testid={testid} />
      <input type="text" value={draft} onChange={(e) => take(e.target.value)} placeholder={fallback} maxLength={7} dir="ltr" spellCheck={false}
        aria-label={`${label} (hex)`} className="w-[84px] rounded-lg border px-2 py-1.5 text-xs font-mono font-normal" style={{ borderColor: 'var(--brand-border)', color: 'var(--ink)' }} data-testid={`${testid}-hex`} />
    </span>
  );
}

// Never an empty post text: the filter that drops unclaimed praise can take
// every sentence. Then it is the ad's own headline and points.
const withCaption = (w) => (w.caption?.trim() ? w : { ...w, caption: [w.headline, ...(w.points || [])].filter(Boolean).join('. ') });

export default function AdMaker({ API, token, targetType, target, onClose, start = null, inline = false }) {
  const { t, i18n } = useTranslation();
  const [lang, setLang] = useState(start?.savedLang || (i18n.language?.startsWith('he') ? 'he' : 'en'));
  const [format, setFormat] = useState('feed');
  const [design, setDesignRaw] = useState('behind');
  // The owner's own choices (Tzvi, 4 Nov 2026): one card per layout in the
  // gallery, and the colour, font and word colour picked here instead.
  const [lookBy, setLookBy] = useState({});
  const [holidayPick, setHolidayPick] = useState(HOLIDAYS.includes(start?.look) ? start.look : (start?.festive || ''));
  // 'decor': the owner's own design with the holiday's props around it; 'full': the holiday's own colours and set.
  const [ctaWords, setCtaWords] = useState(null); // the owner's own button words; null = ours
  const [ctaOff, setCtaOff] = useState(false);
  const [holidayStyle, setHolidayStyle] = useState(HOLIDAYS.includes(start?.look) ? 'full' : 'decor');
  const holidayFull = !!holidayPick && (holidayStyle === 'full' || !DECOR[holidayPick]);
  const decorOn = !!holidayPick && !holidayFull;
  const [decorImgs, setDecorImgs] = useState({});
  useEffect(() => {
    if (!decorOn) return undefined;
    let alive = true;
    Promise.all((DECOR[holidayPick] || []).map(async (n) => [n, await loadImage(`/ad-scenes/decor/decor-${n}.png`)]))
      .then((rows) => { if (alive) setDecorImgs(Object.fromEntries(rows.filter(([, img]) => img))); });
    return () => { alive = false; };
  }, [decorOn, holidayPick]);
  const [customBy, setCustomBy] = useState({});
  const [photoBy, setPhotoBy] = useState({});
  const [pickBy, setPickBy] = useState({});
  const [fontIdx, setFontIdx] = useState(0);
  const [ink, setInk] = useState('');
  const [lost, setLost] = useState(null);
  // Saved ads (Canva's "your designs"): each reopens as it was left, and the
  // last one comes back when the maker opens, so no paid writing is repeated.
  const [saved, setSaved] = useState(null);
  const [savedId, setSavedId] = useState('');
  // A design or product asked for before it can be drawn (the cut-outs come
  // a moment after the words): taken as soon as it can.
  // start.design: the sign-up's first ad opens on its product photo (Tzvi, 10 Nov 2026).
  const wantDesign = useRef(start?.design || 'behind');
  // A saved ad waiting for its design to be drawable: nothing overwrites it meanwhile.
  const savedPending = useRef('');
  const shownLang = useRef('');
  const [failed, setFailed] = useState(false);
  const [retry, setRetry] = useState(0);
  const [cutsDone, setCutsDone] = useState(targetType !== 'business');
  // Dragged pieces, per design and shape: { 'behind|feed': { product: {x, y, s} } }.
  const [moves, setMoves] = useState({});
  const [boxes, setBoxes] = useState({});
  const [sel, setSel] = useState('');
  // The piece whose words are being typed over on the ad itself (Tzvi, 23 Nov 2026: "when he clicks on it he should be able to edit the text").
  const [editing, setEditing] = useState('');
  const editRef = useRef(null);
  // The options in four tabs, like Canva's side bar (Tzvi, 23 Nov 2026: "clean up this area on the side to make it
  // easier to navigate"). The words come first: they are what an owner changes most. The last tab used is remembered.
  const [tab, setTabNow] = useState(() => { try { return AD_TABS.includes(localStorage.getItem('mir-ad-tab')) ? localStorage.getItem('mir-ad-tab') : 'words'; } catch { return 'words'; } });
  const setTab = (k) => { setTabNow(k); try { localStorage.setItem('mir-ad-tab', k); } catch { /* private window: just not remembered */ } };
  const [flash, setFlash] = useState(''); // the control a tap on the ad led to, ringed for a moment
  const [menu, setMenu] = useState(''); // the open drop-down: 'download', 'print' or 'save'
  const [bgOpen, setBgOpen] = useState(false); // the photo search, closed until asked for: most owners never use it
  const [addLine, setAddLine] = useState(false);
  const [canUndo, setCanUndo] = useState(false);
  // Typing on a phone: the pinned preview shrinks to a thumbnail, so the keyboard leaves room to see what you type.
  const [typing, setTyping] = useState(false);
  // The preview grows back a moment after the keyboard closes, not at once: growing at once pushed the options
  // down mid-tap, so a tap on a tab with the keyboard open landed on whatever slid under the finger (23 Nov 2026).
  const typingTimer = useRef(null);
  const [guides, setGuides] = useState({});
  // "Make your own": its background, and the photo search.
  const [bg, setBg] = useState({ id: 'sand' });
  const [reviewIdx, setReviewIdx] = useState(0);
  // Which "real moment" line the situation ad shows, and which reader the
  // words were written for (9f.1, 9f.7).
  const [situationIdx, setSituationIdx] = useState(0);
  const [forWhom, setForWhom] = useState('');
  const [faqIdx, setFaqIdx] = useState(0);
  const [itemImgs, setItemImgs] = useState([]);
  const [thumbs, setThumbs] = useState({});
  // Story is drawn for the tall status shape only, so picking it picks the
  // shape, and picking another shape leaves it.
  const setDesign = (d) => { wantDesign.current = ''; savedPending.current = ''; setDesignRaw(d); if (d === 'native') setFormat('story'); };
  const pickFormat = (f) => { setFormat(f); if (f !== 'story' && design === 'native') setDesignRaw('clean'); };
  const [ad, setAd] = useState(null);
  const [words, setWords] = useState(null);
  const [imgs, setImgs] = useState([]);
  const [busy, setBusy] = useState(false);
  const [preview, setPreview] = useState('');
  const [video, setVideo] = useState(null);
  // The holiday's photographed sets, every shape, loaded when the holiday is picked.
  const [sceneImgs, setSceneImgs] = useState({});
  useEffect(() => {
    const names = holidayFull ? (SCENES[holidayPick] || []).filter((n) => SCENE_FILES.has(n)) : [];
    let alive = true;
    Promise.all(names.flatMap((n) => ['square', 'feed', 'story'].map(async (f) => [`${n}-${f}`, await loadImage(`/ad-scenes/${n}-${f}.jpg`)])))
      .then((rows) => { if (alive) setSceneImgs(Object.fromEntries(rows.filter(([, img]) => img))); });
    return () => { alive = false; };
  }, [holidayPick, holidayFull, words?.scene]);
  // Product photos (utils/ad_shots.py): made on the server, about a minute each, a few a day per business.
  const [shots, setShots] = useState([]);
  const [shotsLeft, setShotsLeft] = useState(null);
  const [shotImgs, setShotImgs] = useState({});
  const [shotError, setShotError] = useState('');
  const loadShots = () => (targetType !== 'business' ? Promise.resolve() : axios.get(`${API}/ads/shots`, {
    params: { target_type: targetType, target_id: target.id }, headers: { Authorization: `Bearer ${token}` } })
    .then(({ data }) => { setShots(data.shots || []); setShotsLeft(data.left_today ?? null); }).catch(() => {}));
  useEffect(() => { loadShots(); // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const shotMaking = shots.some((s) => s.status === 'making');
  useEffect(() => {
    if (!shotMaking) return undefined;
    const id = setInterval(loadShots, 6000);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shotMaking]);
  useEffect(() => {
    let alive = true;
    shots.filter((s) => s.status === 'ready' && !shotImgs[s.id]).forEach(async (s) => {
      const [img, cut] = await Promise.all([loadImage(s.url), s.cut_url ? loadImage(s.cut_url) : null]);
      if (alive && img) setShotImgs((m) => ({ ...m, [s.id]: { img, cut } }));
    });
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shots]);
  const [strips, setStrips] = useState(false);
  const [withReview, setWithReview] = useState(false);
  // On whenever the business has a logo, unless the owner turned it off on this saved ad.
  const [logoOn, setLogoOn] = useState(true);
  // The price is off unless the owner wants it (Tzvi, 12 Nov 2026: the library's best ads rarely show one); the menu
  // and order-screen designs, where the price is the point, keep it. A saved ad keeps what it was saved with.
  const [priceOn, setPriceOn] = useState(false);
  const [logoImg, setLogoImg] = useState(null);
  useEffect(() => {
    let gone = false;
    setLogoImg(null);
    // The name-only version the owner made for ads (ad_logo_url, lifted out of a badge in their business details)
    // comes first; their own logo otherwise (A4.6, 18 Nov 2026).
    const src = target.ad_logo_url || target.logo_url;
    if (src) loadImage(src).then((img) => { if (!gone) setLogoImg(img); });
    return () => { gone = true; };
  }, [target.ad_logo_url, target.logo_url]);
  const [deal, setDeal] = useState({ text: '', until: '' });
  const [canStrip, setCanStrip] = useState(false);
  const [videoPct, setVideoPct] = useState(null);
  // The business's own items with their photos cut out (POST /ads/cutouts),
  // and which one the ad shows: its photo and its price always go together.
  const [cutItems, setCutItems] = useState([]);

  const canvasRef = useRef(null);
  const qrRef = useRef(null);
  const lt = i18n.getFixedT(lang);
  // The ad's language may not be the dashboard's, and is fetched on demand: until it lands, a Hebrew ad's labels came out in English.
  const [, setLangLoaded] = useState(0);
  useEffect(() => { i18n.loadLanguages(lang).then(() => setLangLoaded((n) => n + 1)); }, [lang, i18n]);
  const rtl = lang === 'he';

  // The language picked last wins: switching while the first ad is still
  // being written must not let the older reply land on top.
  const langNow = useRef(lang);
  langNow.current = lang;
  const wordsNow = useRef(null);
  wordsNow.current = words;
  const write = async (row = null, who = forWhom) => {
    setBusy(true);
    setFailed(false);
    try {
      const { data } = await axios.post(`${API}/ads/make`,
        { target_type: targetType, target_id: target.id, lang, words: !row, for_whom: who },
        { headers: { Authorization: `Bearer ${token}` } });
      if (langNow.current !== lang) return;
      setAd(data);
      if (row) {
        setWords(withCaption({ ...row.words, picked: true }));
        await applySaved(row);
      } else {
        setSavedId('');
        // The first idea leads; the plain headline stays one tap away.
        const lead = (data.ideas || [])[0];
        setWords(withCaption({ headline: lead?.text || data.headline, key: lead ? lead.key : data.headline_key || '', item: lead ? lead.item || '' : data.headline_item || '', plain: data.headline, plainKey: data.headline_key || '', plainItem: data.headline_item || '',
          ideas: data.ideas || [], points: data.points, caption: data.caption, scene: data.scene || '',
          big_word: data.big_word || '', caller: data.caller || '', decline: data.decline || '',
          search: data.search || '', switches: data.switches || '', checklist: data.checklist || '',
          ...Object.fromEntries(NEW_FIELDS.map((k) => [k, data[k] || ''])),
          chat: (data.faqs || []).slice(0, 2).flatMap((f) => [f.q, f.a]).join('\n'),
          // The owner's own line is theirs: writing again never takes it away.
          extra: wordsNow.current?.extra || '' }));
      }
      const [loaded, its] = await Promise.all([
        Promise.all((data.photos || []).slice(0, 4).map(loadImage)),
        Promise.all((data.items || []).map(async (it) => ({ ...it, img: await loadImage(it.photo) }))),
      ]);
      setImgs(loaded.filter(Boolean));
      setItemImgs(its.filter((it) => it.img));
      if (targetType === 'site') setCutItems(its.filter((it) => it.img).map((it) => ({ ...it, cut: it.img })));
      shownLang.current = lang;
    } catch (e) {
      toast.error(e?.response?.data?.detail || t('ads.failed', 'Could not write the ad. Try again.'));
      // Nothing drawn yet: say so with a way to retry. Switching language failed:
      // back to the language the words on screen are in.
      if (!shownLang.current) setFailed(true);
      else if (shownLang.current !== lang) { wroteFor.current = shownLang.current; setLang(shownLang.current); }
    } finally {
      setBusy(false);
    }
  };
  // Once per language: each call is paid, and React's development mode
  // runs effects twice.
  const wroteFor = useRef('');
  const auth = { headers: { Authorization: `Bearer ${token}` } };
  const loadSaved = () => axios.get(`${API}/ads/saved`, { ...auth, params: { target_type: targetType, target_id: target.id } })
    .then(({ data }) => { setSaved(data.ads || []); return data.ads || []; }).catch(() => null);
  const applySaved = async (row) => {
    const st = row.settings || {};
    setSavedId(row.id);
    wantDesign.current = row.design;
    savedPending.current = row.design;
    setDesignRaw(row.design);
    if (st.format) setFormat(st.format);
    const savedLayout = (row.design || '').split(':')[0];
    if (HOLIDAYS.includes(st.look)) { setHolidayPick(st.look); setHolidayStyle('full'); } else {
      setHolidayPick(st.festive || '');
      setHolidayStyle('decor');
      if (st.look) setLookBy((m) => ({ ...m, [savedLayout]: st.look }));
    }
    setCustomBy((m) => ({ ...m, [savedLayout]: st.customHex || '' }));
    setCtaWords(st.ctaWords ?? null);
    setCtaOff(!!st.ctaOff);
    setPickBy((m) => ({ ...m, [savedLayout]: row.item || undefined }));
    setReviewIdx(st.reviewIdx || 0);
    setFaqIdx(st.faqIdx || 0);
    setSituationIdx(st.situationIdx || 0);
    // A photo that fails to load keeps its address, so the next save does not lose it.
    const photo = st.photo ? await loadImage(st.photo) : null;
    setPhotoBy((m) => ({ ...m, [savedLayout]: st.photo ? { img: photo, src: st.photo } : null }));
    setFontIdx(st.fontIdx || 0);
    setInk(st.ink || '');
    setStrips(!!st.strips);
    setWithReview(!!st.withReview);
    setLogoOn(st.logo !== false);
    setPriceOn(st.price !== false);
    setDeal(st.deal || { text: '', until: '' });
    setMoves(st.moves || {});
    const img = st.bg?.src ? await loadImage(st.bg.src) : null;
    setBg(img ? { img, src: st.bg.src } : { id: st.bg?.id || 'sand' });
  };
  useEffect(() => {
    if (wroteFor.current === lang) return;
    wroteFor.current = lang;
    (async () => {
      const list = saved || await loadSaved();
      // Could not read the saved ads: never pay for new words on a guess.
      if (!list) { wroteFor.current = ''; setFailed(true); return; }
      // Asked for something new from the dashboard: a fresh ad, not the last one.
      const last = start?.saved ? list.find((r) => r.id === start.saved) : !start && list.find((r) => r.lang === lang);
      // The last ad was in the other language: open that one in its own.
      if (!start && !last && !saved && list[0]) { wroteFor.current = ''; setLang(list[0].lang); return; }
      write(last || null);
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lang, retry]);

  // Cut-outs are made once per photo on the server (a few seconds the first
  // time), so they come after the words, without holding them up.
  useEffect(() => {
    if (targetType !== 'business') return undefined;
    let gone = false;
    axios.post(`${API}/ads/cutouts`, { target_type: targetType, target_id: target.id, first: start?.item || null },
      { headers: { Authorization: `Bearer ${token}` } })
      .then(async ({ data }) => {
        const loaded = await Promise.all((data.items || []).map(async (it) => ({
          ...it, cut: await loadImage(it.cutout), img: await loadImage(it.photo) })));
        if (!gone) setCutItems(loaded.filter((it) => it.cut && it.img));
      })
      .catch(() => {})
      .finally(() => { if (!gone) setCutsDone(true); });
    return () => { gone = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Once their own address works (link.host), the picture shows it and the links open there.
  const base = ad?.link?.host ? `https://${ad.link.host}` : SITE;
  const shortUrl = ad ? (ad.link.host ? base : `${SITE}${ad.link.path}`) : SITE;
  const money = (amount, currency) => `${priceSymbol(currency)}${Math.round(amount).toLocaleString()}`;
  const withPrice = (it) => it && ({ ...it, priceText: it.price ? money(it.price, it.currency) : '',
    cheapest: !!ad?.from_price && it.price > 0 && it.price <= ad.from_price.amount });
  // All the products, the cut-out ones first. Designs built on a cut-out use only those.
  const pool = [...cutItems, ...itemImgs.filter((i) => !cutItems.some((c) => c.name === i.name))];
  const poolFor = (l) => (CUT_ONLY.includes(l) && cutItems.length ? cutItems : pool);
  const layoutsInOrder = Object.keys(THEMED);
  // Each design its own headline from the AI's ideas until the owner picks or writes one (Tzvi, 12 Nov 2026: the
  // gallery read as one ad repeated, "Dinner, sorted before they arrive" on nearly every design).
  const galleryOrder = FAMILIES.flatMap(([, keys]) => keys);
  const wordsFor = (l) => {
    if (!words || words.picked) return words;
    const opts = [...(words.ideas || []), ...(words.plain ? [{ text: words.plain, key: words.plainKey || '', item: words.plainItem || '' }] : [])];
    if (opts.length < 2) return words;
    const o = opts[Math.max(0, galleryOrder.indexOf(l)) % opts.length];
    return { ...words, headline: o.text, key: o.key || '', item: o.item || '' };
  };
  // Each design starts on its own product, so the gallery is not one photo
  // repeated; the owner's pick for a design stays with that design.
  const itemFor = (d) => {
    const l = d.split(':')[0];
    const from = poolFor(l);
    if (!from.length) return null;
    // The owner's pick, else the product the headline talks about: never bagel words over a pizza photo.
    // The product photo design starts on a product already photographed for this shape and holiday.
    const shotFor = l === 'shoot' && !pickBy[l] && from.find((it) => shots.some((x) => x.status === 'ready' && shotImgs[x.id] && x.item === it.name
      && x.shape === format && x.occasion === (holidayFull && holidayPick === 'chanukah' ? 'chanukah' : '')));
    const asked = pickBy[l] || (shotFor && shotFor.name) || start?.item || wordsFor(l)?.item;
    // A cut-out looks better than a boxed photo, so the layouts start on one; any product can still be picked.
    const first = THEMED[l] && l !== 'fullphoto' && cutItems.length ? cutItems : from;
    return withPrice(from.find((it) => it.name === asked) || first[Math.max(0, layoutsInOrder.indexOf(l)) % first.length]);
  };
  const featured = itemFor(design);
  // A product photo is made for one product, one shape and one setting: the business's kind, or the holiday
  // (the holiday's own background, never only its words).
  const shotOccasion = holidayFull && holidayPick === 'chanukah' ? 'chanukah' : '';
  // Saved words from before the AI named a setting have none: the server then reads the kind off the listing.
  const shotKind = words?.scene || '';
  // One idea in the picture, or the plain shoot (Tzvi, 12 Nov 2026: "tiny people at work", from the library's 5s).
  const [shotIdea, setShotIdea] = useState('');
  const sameShot = (x, it, shape) => x.item === it.name && x.shape === shape && x.occasion === shotOccasion && (x.idea || '') === shotIdea;
  const shotOf = (it, shape = format) => {
    if (!it || targetType !== 'business') return null;
    // A product sold with the same photo as one already photographed (Chicken Munch's three boxes) shares that shot:
    // picking the Grand box kept dropping the Product photo design for a plain one (Tzvi, 18 Nov 2026).
    const twin = (x) => it.photo && pool.some((p) => p.name === x.item && p.photo === it.photo) && sameShot({ ...x, item: it.name }, it, shape);
    const ready = (x) => x.status === 'ready' && shotImgs[x.id];
    const s = shots.find((x) => ready(x) && sameShot(x, it, shape)) || shots.find((x) => ready(x) && twin(x));
    return s ? { ...shotImgs[s.id], word: s.word, dark: !!s.dark, idea: s.idea || '', wrap_word: s.wrap_word || '' } : null;
  };
  const askedShot = useRef('');
  const makeShot = async () => {
    const it = itemFor('shoot');
    if (!it) return;
    setShotError('');
    // Wrapped round your word: the model is shown the ad's big word alone, drawn where the ad will draw it (wrapBox).
    let wrapArgs = {};
    if (shotIdea === 'wrap') {
      const word = (words?.big_word || words?.key || '').trim();
      if (!word) { setShotError(lt('ads.shotWrapNoWord', 'Write a big word first; the food wraps round it.')); return; }
      const ink = WRAP_INK[shotKind] || WRAP_INK.kitchen;
      wrapArgs = { word, ink, plate: await wrapPlate(format, word, rtl, ink) };
    }
    try {
      const { data } = await axios.post(`${API}/ads/shots`, { target_type: targetType, target_id: target.id, item: it.name, shape: format,
        kind: shotKind, occasion: shotOccasion, idea: shotIdea, ...wrapArgs }, { headers: { Authorization: `Bearer ${token}` } });
      askedShot.current = data.id;
      setShots((m) => [data, ...m.filter((x) => x.id !== data.id)]);
      if (data.status === 'making' && shotsLeft != null) setShotsLeft(Math.max(0, shotsLeft - 1));
    } catch (e) {
      setShotError(e.response?.data?.detail || lt('ads.shotFailed', 'Could not make the photo. Try again.'));
    }
  };
  // The photo the owner asked for opens as soon as it is ready.
  useEffect(() => {
    const s = shots.find((x) => x.id === askedShot.current);
    if (s && s.status === 'ready' && shotImgs[s.id]) { askedShot.current = ''; setDesignRaw('shoot'); }
    if (askedShot.current && !shots.some((x) => x.id === askedShot.current)) {
      askedShot.current = '';
      setShotError(lt('ads.shotFailed', 'Could not make the photo. Try again.'));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shots, shotImgs]);
  // One price on an ad, and it is the price of the item in its picture
  // (ad rules 9e.8): a business's price is only shown beside that item's
  // own photo, never a lowest price beside whatever photo came first.
  const priceOf = (it) => {
    if (targetType === 'property') return formatShownPrice(regularShown(target) || holidayShown(target), lt) || '';
    if (!it || !it.priceText) return '';
    return it.cheapest ? lt('ads.from', 'From {{price}}', { price: it.priceText }) : it.priceText;
  };
  const imgsOf = (it) => (it ? [it.img, ...imgs.filter((i) => i.src !== it.img.src)] : imgs);
  const issues = adIssues(words && { ...words, deal: deal.text }, targetType === 'property' ? null : featured);
  // One message per ad (9f.3): a long headline is a sign of two.
  const headlineWords = (words?.headline || '').split(/\s+/).filter(Boolean).length;
  const reviews = ad?.reviews || NONE;
  const eyebrow = targetType === 'property' ? areaLabel(target.area, lt) : target.name;
  const cta = targetType === 'site' ? lt('ads.ctaSite', 'Add your business, free')
    : targetType === 'property' ? lt('ads.ctaStay', 'See photos and book') : lt('ads.ctaBusiness', 'See more and order');

  const faqs = ad?.faqs || NONE;
  const items = itemImgs.map((it) => ({ ...it, priceText: it.price ? money(it.price, it.currency) : '' }));
  // The gallery (Tzvi, 3 Nov 2026): seven layouts in five colour looks
  // each, then the single-look designs. [key, label, available, look].
  // Story is drawn in the story shape only.
  const cut = cutItems.length > 0;
  const LAYOUTS = [
    ['behind', t('ads.behind', 'Big word'), cut && !!words?.big_word],
    ['phonepop', t('ads.phonepop', 'Out of the phone'), cut],
    ['calling', t('ads.calling', 'Is calling'), cut && !!words?.caller],
    ['notify', t('ads.notifyL', 'Notifications'), !!featured],
    ['search', t('ads.searchL', 'Search'), !!featured && !!words?.search],
    ['toggle', t('ads.toggleL', 'Switches'), !!featured && lineList(words?.switches).length >= 2],
    // Offered only when the words came back as a real list, not one line.
    ['checklist', t('ads.checklistL', 'Checklist'), !!featured && lineList(words?.checklist).length >= 3],
    // From the 4 Nov videos (docs/static-ad-rules.md 9f).
    ['situation', t('ads.situationL', 'A real moment'), !!featured && lineList(words?.situations).length > 0],
    ['mirror', t('ads.mirrorL', 'Is this you?'), !!featured && lineList(words?.mirror).length >= 3],
    ['chat', t('ads.chatL', 'Questions and answers'), !!featured && lineList(words?.chat).length >= 2],
    ['post', t('ads.postL', 'Social post'), !!featured && !!words?.post],
    ['versus', t('ads.versusL', 'Us vs the usual'), !!featured && lineList(words?.versus).length >= 3],
    ['reasons', t('ads.reasonsL', 'Reasons list'), !!featured && lineList(words?.reasons).length >= 3],
    ['honest', t('ads.honestL', 'Honest'), !!featured && lineList(words?.honest).length >= 2],
    ['moment', t('ads.momentL', 'Moment in the day'), !!featured && !!words?.moment],
    // Different to look at, not another screen (Tzvi, 5 Nov 2026; docs/ads/blueprints/design-*.md).
    ['shoot', t('ads.shootL', 'Product photo'), !!shotOf(itemFor('shoot'))],
    ['fullphoto', t('ads.fullphotoL', 'Full photo'), !!featured],
    ['giant', t('ads.giantL', 'Giant words'), !!featured],
    ['poster', t('ads.posterL', 'Poster'), cut],
    ['split', t('ads.splitL', 'Half and half'), cut],
    ['feast', t('ads.feastL', 'Several together'), cutItems.length >= 3],
    ['labels', t('ads.labelsL', 'Labels'), !!featured && (words?.points || []).length >= 2],
  ];
  const holiday = useMemo(() => nextHoliday(), []);
  const baseLooks = [...(target.brand_color ? ['brand'] : []), ...LOOKS];
  const designs = [
    ['custom', t('ads.custom', 'Make your own'), !!featured, 'mine'],
    // Clearing a field to retype it must not throw the owner out of the design.
    ...LAYOUTS.map(([k, label, ok]) => [k, label, ok || (k === design.split(':')[0] && (CUT_ONLY.includes(k) ? cut : !!featured)), 'layout']),
    ['phone', t('ads.phone', 'Phone screen'), imgs.length > 0, 'classic'],
    ['torn', t('ads.torn', 'Torn paper'), imgs.length > 0, 'classic'],
    ['clean', t('ads.clean', 'Light'), true, 'classic'],
    ['colour', t('ads.colour', 'Colour'), true, 'classic'],
    ['bigwords', t('ads.bigwords', 'Big words'), true, 'classic'],
    ['night', t('ads.night', 'Dark'), true, 'classic'],
    ['grid', t('ads.grid', 'Grid'), imgs.length >= 3, 'classic'],
    ['gallery', t('ads.gallery', 'More photos'), imgs.length >= 3, 'classic'],
    ['items', t('ads.items', 'Side by side'), items.length >= 3, 'classic'],
    ['note', t('ads.note', 'Sticky note'), imgs.length > 0, 'classic'],
    ['review', t('ads.review', 'A real review'), reviews.length > 0, 'classic'],
    ['question', t('ads.question', 'Question'), faqs.length > 0, 'classic'],
    ['native', t('ads.storyDesign', 'Story'), imgs.length > 0, 'classic'],
  ];
  // Visits per design, read from the short link (routes/short_links.py).
  const [visitCounts, setVisitCounts] = useState({});
  const [weekCounts, setWeekCounts] = useState({});
  const slug = ad?.link?.slug;
  useEffect(() => {
    if (!slug) return;
    axios.get(`${API}/short-links/${slug}`, { headers: { Authorization: `Bearer ${token}` } })
      .then(({ data }) => { setVisitCounts(data.ads || {}); setWeekCounts(data.ads_week || {}); }).catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slug]);
  const visits = Object.entries(visitCounts).sort((x, y) => y[1] - x[1]);
  const designName = (k) => {
    const [lay, lk] = k.split('-');
    const row = designs.find(([key]) => key === lay);
    return row ? (lk ? `${row[1]} (${t(`ads.look.${lk}`, lk)})` : row[1]) : k;
  };
  const shown = designs.filter(([, , ok]) => ok)
    .sort(([a], [b]) => FAMILIES.flatMap(([, keys]) => keys).indexOf(a) - FAMILIES.flatMap(([, keys]) => keys).indexOf(b));
  const layout = design.split(':')[0];
  const themed = !!THEMED[layout];
  const lookFor = (l) => (holidayFull ? holidayPick : '') || lookBy[l] || START_LOOK[l] || 'cream';
  const look = lookFor(layout);
  const customHex = customBy[layout] || '';
  const setLook = (k) => { if (holidayFull) setHolidayPick(''); setLookBy((m) => ({ ...m, [layout]: k })); };
  const setCustomHex = (v) => { if (holidayFull) setHolidayPick(''); setCustomBy((m) => ({ ...m, [layout]: v })); };
  const brandHex = customHex || target.brand_color || null;
  const lookNow = customHex ? 'brand' : look;
  const fontPair = FONTS[fontIdx] || FONTS[0];
  const fontCss = `"${rtl ? fontPair[1] : fontPair[0]}", system-ui, sans-serif`;
  const moveKey = `${design}|${format}`;
  // The picked design may not be drawable yet (the cut-outs come a moment
  // after the words): fall back to the first one that is.
  const okKeys = designs.filter(([, , ok]) => ok).map(([k]) => k).join(',');
  useEffect(() => {
    const ok = okKeys.split(',');
    if (wantDesign.current && ok.includes(wantDesign.current)) {
      setDesignRaw(wantDesign.current);
      wantDesign.current = '';
      savedPending.current = '';
      return;
    }
    if (okKeys && !ok.includes(design)) setDesignRaw(ok.includes('behind') ? 'behind' : ok[0]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [okKeys]);
  // The button names the thing in the picture when the name is short (the pros' "Shop pineapple coconut").
  const autoCta = (it) => (targetType === 'business' && it?.name && it.price && it.name.length <= 20
    ? lt('ads.ctaItem', 'Order {{item}}', { item: it.name }) : cta);
  const args = (d) => {
    const review = reviews.length ? reviews[reviewIdx % reviews.length] : null;
    const l = d.split(':')[0];
    const it0 = itemFor(d);
    const it = it0 && !priceOn && !PRICE_ON.has(l) ? { ...it0, priceText: '' } : it0;
    const hex = customBy[l] || '';
    const lk = hex ? 'brand' : lookFor(l);
    // A fixed design's colour, only when the owner picked one for it.
    let col = null;
    if (COLOUR_FIXED.includes(l)) {
      if (hex) col = hexRgb(hex);
      else if (DARK_RGB[lookBy[l]]) col = DARK_RGB[lookBy[l]];
    }
    // The owner's own words or none (Tzvi, 26 Nov 2026); left empty, ours come back.
    const btnText = ctaOff ? '' : (ctaWords || '').trim() || autoCta(it);
    const today = new Date().toISOString().slice(0, 10);
    const dealOn = deal.text.trim() && deal.until && deal.until >= today;
    // The holiday's own set behind the product; the product photo design is photographed in it already.
    const sets = !hex && THEMED[l] && l !== 'custom' && l !== 'shoot' && holidayFull ? SCENES[holidayPick] : null;
    const setName = sets && sets[LIGHT_SCENE.has(l) && sets[1] ? 1 : 0];
    const shape = d === 'native' ? 'story' : format;
    const sceneImg = setName && (sceneImgs[`${setName}-${shape}`] || sceneImgs[`${setName}-feed`]);
    return {
      shot: l === 'shoot' ? shotOf(it) : null,
      scene: sceneImg ? { img: sceneImg, light: /light/.test(setName), lights: holidayPick === 'chanukah',
        floor: (FLOOR[setName] || {})[sceneImgs[`${setName}-${shape}`] ? shape : 'feed'] || 0 } : null,
      strips, reviewChip: withReview && review ? review : null, logo: logoOn ? logoImg : null,
      deal: dealOn ? `${deal.text.trim()} · ${lt('ads.dealUntil', 'until {{date}}', { date: new Date(`${deal.until}T12:00`).toLocaleDateString(rtl ? 'he-IL' : 'en-GB', { day: 'numeric', month: 'short' }) })}` : '',
      // A deal takes the business name's place at the top: the name is in the link and the eyebrow sits where the deal goes.
      format: d === 'native' ? 'story' : format, words: wordsFor(l), eyebrow: dealOn ? '' : eyebrow, price: priceOf(it), cta: btnText, shortUrl, rtl, imgs: imgsOf(it), items, pool: poolFor(l), qr: qrRef.current,
      photo: l === 'custom' ? null : photoBy[l]?.img || null, col, grain: !hex,
      item: it, fromWord: lt('ads.fromWord', 'from'), addLabel: lt('ads.addToOrder', 'Add to order'),
      callingLabel: lt('ads.isCalling', 'is calling…'), acceptLabel: lt('ads.callAccept', 'Order'),
      todayLabel: lt('ads.today', 'Today'), brand: hex || target.brand_color || null, look: lk, bg,
      font: fontIdx ? fontCss : null, ink: ink || null,
      festive: decorOn ? holidayPick : '', decor: decorOn ? decorImgs : null,
      greeting: HOLIDAYS.includes(lk) ? lt(`ads.greeting.${lk}`) : '', searchKicker: lt('ads.searchKicker', 'Someone near you is searching for:'),
      review, faq: faqs.length ? faqs[faqIdx % faqs.length] : null,
      sourceLabel: review?.source === 'google' ? lt('ads.googleReview', 'Google review') : '',
      name: targetType === 'property' ? (target.title || '') : target.name,
      nowLabel: lt('ads.now', 'now'),
      situation: (() => { const all = lineList(words?.situations); return all.length ? all[situationIdx % all.length] : ''; })(),
    };
  };

  // The Hebrew and English faces, and the marker hands of the sticky note,
  // load only when a page uses them; canvas text drawn before then falls
  // back to a system font.
  const fontsReady = async () => {
    if (!document.getElementById('ad-hand-fonts')) {
      const link = document.createElement('link');
      link.id = 'ad-hand-fonts';
      link.rel = 'stylesheet';
      link.href = 'https://fonts.googleapis.com/css2?family=Amatic+SC:wght@700&family=Caveat:wght@700&family=Anton&family=Playfair+Display:ital,wght@1,600&family=Secular+One&display=swap';
      document.head.appendChild(link);
      await new Promise((r) => { link.onload = r; link.onerror = r; });
    }
    if (fontIdx && !document.getElementById('ad-pick-fonts')) {
      const link = document.createElement('link');
      link.id = 'ad-pick-fonts';
      link.rel = 'stylesheet';
      link.href = FONT_URL;
      document.head.appendChild(link);
      await new Promise((r) => { link.onload = r; link.onerror = r; });
    }
    const head = rtl ? 'Frank Ruhl Libre' : 'Playfair Display';
    const body = rtl ? 'Assistant' : 'Manrope';
    const hand = rtl ? 'Amatic SC' : 'Caveat';
    const picked = rtl ? fontPair[1] : fontPair[0];
    await Promise.all([`600 64px "${head}"`, `700 64px "${head}"`, `600 30px "${body}"`, `700 34px "${body}"`,
      `800 90px "${body}"`, `700 60px "${hand}"`, rtl ? '400 90px "Secular One"' : '400 90px Anton', rtl ? '600 60px "Frank Ruhl Libre"' : 'italic 600 60px "Playfair Display"', `800 60px "${picked}"`, `500 30px "${picked}"`]
      .map((f) => document.fonts?.load(f, rtl ? 'אב' : 'ab').catch(() => null)));
  };

  useEffect(() => {
    if (!words || !canvasRef.current) return;
    let cancelled = false;
    (async () => {
      await fontsReady();
      if (cancelled) return;
      const on = designs.find(([k]) => k === design)?.[2];
      const got = {};
      const stats = {};
      render(canvasRef.current, on ? design : 'clean', { ...args(design), moves: moves[moveKey] || {}, boxes: got, stats });
      setCanStrip(!!stats.strips);
      setBoxes(got);
      setLost(ink ? lostWords(canvasRef.current, got, ink) : null);
      setPreview('drawn');
      // The ad changed, so a video made from it is out of date.
      setVideo(null);
    })();
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [words, format, design, imgs, itemImgs, cutItems, pickBy, rtl, eyebrow, cta, ctaWords, ctaOff, shortUrl, reviews, reviewIdx, faqs, faqIdx,
    lookBy, holidayPick, holidayStyle, decorImgs, customBy, photoBy, fontIdx, ink, bg, moves, situationIdx, strips, withReview, logoOn, logoImg, priceOn, deal, sceneImgs, shotImgs, shots]);

  // Every design at once, small, so the owner picks one by eye (rules 9b).
  // A moment after typing stops: each preview is a full drawing.
  useEffect(() => {
    if (!words) return undefined;
    let cancelled = false;
    const timer = setTimeout(async () => {
      await fontsReady();
      const big = document.createElement('canvas');
      const small = document.createElement('canvas');
      const out = {};
      const todo = designs.filter(([, , ok]) => ok).map(([k]) => k);
      // A few at a time, so the window stays responsive while some forty
      // full-size drawings are made.
      for (let i = 0; i < todo.length; i += 1) {
        if (cancelled) return;
        render(big, todo[i], args(todo[i]));
        small.width = 240;
        small.height = Math.round((240 * big.height) / big.width);
        small.getContext('2d').drawImage(big, 0, 0, small.width, small.height);
        out[todo[i]] = small.toDataURL('image/jpeg', 0.72);
        if (i % 4 === 3 || i === todo.length - 1) {
          setThumbs({ ...out });
          await new Promise((r) => { setTimeout(r, 0); });
        }
      }
    }, 300);
    return () => { cancelled = true; clearTimeout(timer); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [words, format, imgs, itemImgs, cutItems, pickBy, rtl, eyebrow, cta, ctaWords, ctaOff, shortUrl, reviews, reviewIdx, faqs, faqIdx,
    lookBy, holidayPick, holidayStyle, decorImgs, customBy, photoBy, fontIdx, ink, bg, sceneImgs, shotImgs, shots]);

  // The QR code and the post's link name the design (/p/{slug}/{design}),
  // so the owner can see which design brought visits (borrowed from the ad
  // tools that score designs, but counted from real visits). The short
  // link printed on the picture stays short.
  const adName = themed && layout !== 'custom' ? `${layout}-${lookNow}` : layout;
  const adUrl = ad ? `${base}${ad.link.path}/${adName}` : shortUrl;
  // The QR uses the short random slug: fewer squares scan better. People read the name.
  // Always our address: a printed code outlives a lapsed own address, and it still lands there while it works.
  const qrUrl = ad ? `${SITE}/p/${ad.link.slug}/${adName}` : shortUrl;
  const postText = words ? `${words.caption}\n\n${adUrl}` : '';
  const copyText = async () => {
    try { await navigator.clipboard.writeText(postText); toast.success(t('ads.copied', 'Post text copied')); } catch { /* shown in the box */ }
  };
  const sharePicture = () => { saveAd(true); adCanvas(format).toBlob(async (blob) => {
    const file = new File([blob], `ad-${format}.jpg`, { type: 'image/jpeg' });
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      await navigator.share({ files: [file], text: postText }).catch((e) => { if (e?.name !== 'AbortError') saveFile(file); });
    } else {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(file);
      a.download = file.name;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 5000);
      copyText();
    }
  }, 'image/jpeg', 0.95); };

  // Every shape of the picked design in one tap (Canva's "resize"): the
  // square post, the feed post and the status, shared or saved together.
  const allShapes = async () => {
    saveAd(true);
    const files = [];
    for (const f of (design === 'native' ? ['story'] : ['square', 'feed', 'story'])) {
      const c = adCanvas(f);
      // eslint-disable-next-line no-await-in-loop
      const blob = await new Promise((r) => { c.toBlob(r, 'image/jpeg', 0.95); });
      files.push(new File([blob], `ad-${f}.jpg`, { type: 'image/jpeg' }));
    }
    if (navigator.canShare && navigator.canShare({ files })) {
      await navigator.share({ files, text: postText }).catch((e) => { if (e?.name !== 'AbortError') files.forEach(saveFile); });
      return;
    }
    files.forEach((file, i) => setTimeout(() => {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(file);
      a.download = file.name;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 5000);
    }, i * 400));
  };
  // Saving: the choices and words, and a small preview for the list. The
  // posting, printing and sharing buttons save quietly too, so every ad
  // that went out is in "Your ads" with its visits.
  // kept: the page keeping its first ad so a revisit does not pay for words again; the owner never saved it (Tzvi, 7 Nov 2026).
  const saveAd = async (quiet = false, asNew = false, kept = false) => {
    if (!words || !canvasRef.current) return;
    // Its design cannot be drawn yet (the cut-outs): a quiet save would overwrite it with the stand-in.
    if (quiet && savedPending.current && savedPending.current !== design) return;
    const c = document.createElement('canvas');
    c.width = 240;
    c.height = Math.round((240 * canvasRef.current.height) / canvasRef.current.width);
    c.getContext('2d').drawImage(canvasRef.current, 0, 0, c.width, c.height);
    try {
      const { data } = await axios.post(`${API}/ads/saved`, {
        target_type: targetType, target_id: target.id, id: asNew ? null : (savedId || null), lang, design, kept,
        item: featured?.name || '', words: { ...wordsFor(layout), picked: true }, thumb: c.toDataURL('image/jpeg', 0.7),
        settings: { format, look, festive: decorOn ? holidayPick : '', ctaWords, ctaOff, customHex, fontIdx, ink, strips, withReview, logo: logoOn, price: priceOn, deal, moves, adName, bg: bg.src ? { src: bg.src } : { id: bg.id || 'sand' }, photo: photoBy[layout]?.src || null, reviewIdx, faqIdx, situationIdx },
      }, auth);
      setSavedId(data.id);
      loadSaved();
      if (!quiet) toast.success(t('ads.saved', 'Saved to your ads'));
    } catch (err) {
      if (!quiet) toast.error(err?.response?.data?.detail || t('ads.saveFailed', 'Could not save the ad. Try again.'));
    }
  };
  // On the page, the first ad is kept as soon as it is drawn: the page opens
  // with it next time, so just visiting never pays for the words again.
  const keptFirst = useRef('');
  useEffect(() => {
    if (!inline || !cutsDone || preview !== 'drawn' || busy || !words || savedId || !saved || saved.some((r) => r.lang === lang) || keptFirst.current === lang) return undefined;
    // After the cut-outs and photos are on the canvas, or it would keep the wrong design and a blank picture.
    const timer = setTimeout(() => { keptFirst.current = lang; saveAd(true, false, true); }, 1500);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [inline, cutsDone, preview, busy, words, savedId, saved, lang, design, imgs, itemImgs, cutItems]);
  const removeSaved = async (id) => {
    await axios.delete(`${API}/ads/saved/${id}`, auth).catch(() => {});
    if (id === savedId) setSavedId('');
    loadSaved();
  };

  const adCanvas = (f) => {
    const c = document.createElement('canvas');
    render(c, design, { ...args(design), format: f, moves: moves[`${design}|${f}`] || moves[moveKey] || {}, scale: 2 });
    return c;
  };
  // The same ad, moving: its last frame is the picture above, with no paid generation.
  const makeVideo = async () => {
    saveAd(true);
    setVideoPct(0);
    try {
      const f = design === 'native' ? 'story' : format;
      const c = document.createElement('canvas');
      // Stays in one drawing mode: a browser switching modes mid-video shifted the grain, and the whole ad dimmed for two seconds.
      c.getContext('2d', { willReadFrequently: true });
      const a = { ...args(design), format: f, moves: moves[`${design}|${f}`] || moves[moveKey] || {} };
      // Where the product stands, measured once rather than on every frame.
      const probe = {};
      if (a.scene?.floor) { render(c, design, { ...a, boxes: probe, sceneMeasure: true }); if (probe.product) a.sceneAt = probe.product[1] + probe.product[3] * 0.975; }
      const anim = { t: Infinity, n: 0, cover: 0 };
      render(c, design, { ...a, anim }); // counts the words and sizes the canvas
      // The opening word sits on the ad's own colour, read from its top corner.
      const [r, g, b] = c.getContext('2d').getImageData(12, 12, 1, 1).data;
      anim.ground = `rgb(${r},${g},${b})`;
      anim.groundLight = lum([r, g, b]) > 0.4;
      let still = false;
      const blob = await adVideo(c, (s) => {
        if (s < HOOK + MOVE_ENDS) {
          anim.t = s - HOOK;
          anim.cover = 1 - progress(s, HOOK * 0.75, HOOK * 0.4);
          render(c, design, { ...a, anim });
        } else if (!still) { render(c, design, a); still = true; }
      }, VIDEO_SECONDS, setVideoPct);
      const file = new File([blob], `ad-${f}.mp4`, { type: 'video/mp4' });
      setVideo({ url: URL.createObjectURL(file), file });
    } catch {
      toast.error(t('ads.videoFailed', 'This browser cannot make a video. Try Chrome or Safari.'));
    } finally {
      setVideoPct(null);
    }
  };
  const sendVideo = async () => {
    if (navigator.canShare && navigator.canShare({ files: [video.file] })) {
      await navigator.share({ files: [video.file], text: postText }).catch((e) => { if (e?.name !== 'AbortError') saveFile(video.file); });
    } else {
      saveFile(video.file);
      copyText();
    }
  };
  const saveFile = (file) => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(file);
    a.download = file.name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  };
  // One tap to WhatsApp Status (Buffer's and Later's "post now"): the tall
  // shape, handed to the phone's share sheet with the post text.
  const shareStatus = async () => {
    saveAd(true);
    const blob = await new Promise((r) => { adCanvas('story').toBlob(r, 'image/jpeg', 0.95); });
    const file = new File([blob], 'ad-status.jpg', { type: 'image/jpeg' });
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      await navigator.share({ files: [file], text: postText }).catch((e) => { if (e?.name !== 'AbortError') saveFile(file); });
    } else {
      saveFile(file);
      copyText();
    }
  };

  // Things to print (Vistaprint's range), each an A4 page at 150 dpi made
  // from the same ad, link and code.
  const PW = 1240;
  const PH = 1754;
  const page = () => {
    const c = document.createElement('canvas');
    c.width = PW;
    c.height = PH;
    const ctx = c.getContext('2d');
    ctx.imageSmoothingQuality = 'high';
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, PW, PH);
    return [c, ctx];
  };
  const dashed = (ctx, draw) => {
    ctx.save();
    ctx.setLineDash([12, 10]);
    ctx.strokeStyle = '#B8B8B8';
    ctx.lineWidth = 2;
    ctx.beginPath();
    draw();
    ctx.stroke();
    ctx.restore();
  };
  const PRINTS = {
    // The feed ad across the page, the name once under it. The ad's own
    // code is about 3cm wide on paper, enough to scan from a noticeboard.
    flyer: () => {
      const [c, ctx] = page();
      const ad = adCanvas('feed');
      const adH = Math.round((PW * ad.height) / ad.width);
      ctx.drawImage(ad, 0, 0, PW, adH);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.direction = rtl ? 'rtl' : 'ltr';
      ctx.fillStyle = INK;
      ctx.font = `800 64px ${fontIdx ? fontCss : bodyFont(rtl)}`;
      ctx.fillText(wrap(ctx, args(design).name || '', PW - 120, 1)[0] || '', PW / 2, adH + (PH - adH) / 2);
      return c;
    },
    // Folded across the middle to stand on a table: the top half upside
    // down, so it reads from both sides.
    table: () => {
      const [c, ctx] = page();
      const ad = adCanvas('square');
      const half = PH / 2;
      const sz = half - 80;
      ctx.drawImage(ad, (PW - sz) / 2, half + 40, sz, sz);
      ctx.save();
      ctx.translate(PW / 2, half / 2);
      ctx.rotate(Math.PI);
      ctx.drawImage(ad, -sz / 2, -sz / 2, sz, sz);
      ctx.restore();
      dashed(ctx, () => { ctx.moveTo(0, half); ctx.lineTo(PW, half); });
      return c;
    },
    // Ten 85 x 55mm cards: the name, what to do, the code and the link.
    cards: () => {
      const [c, ctx] = page();
      const cw = 502;
      const ch = 325;
      const x0 = (PW - cw * 2) / 2;
      const y0 = (PH - ch * 5) / 2;
      const font = fontIdx ? fontCss : bodyFont(rtl);
      const name = args(design).name || '';
      const q = 160;
      ctx.direction = rtl ? 'rtl' : 'ltr';
      ctx.textAlign = rtl ? 'right' : 'left';
      for (let i = 0; i < 10; i += 1) {
        const x = x0 + (i % 2) * cw;
        const y = y0 + Math.floor(i / 2) * ch;
        ctx.fillStyle = brandHex || ACCENT;
        ctx.fillRect(x, y, cw, 10);
        if (qrRef.current) ctx.drawImage(qrRef.current, rtl ? x + 24 : x + cw - 24 - q, y + 34, q, q);
        const tx = rtl ? x + cw - 28 : x + 28;
        const tw = cw - q - 80;
        ctx.fillStyle = INK;
        ctx.font = `800 34px ${font}`;
        wrap(ctx, name, tw, 2).forEach((l, j) => ctx.fillText(l, tx, y + 76 + j * 40));
        ctx.fillStyle = '#666666';
        ctx.font = `500 22px ${font}`;
        wrap(ctx, cta, tw, 2).forEach((l, j) => ctx.fillText(l, tx, y + 172 + j * 28));
        ctx.fillStyle = ACCENT;
        ctx.font = `600 22px ${font}`;
        ctx.fillText(shortUrl.replace(/^https?:\/\//, ''), tx, y + ch - 34);
        ctx.strokeStyle = '#D0D0D0';
        ctx.lineWidth = 1;
        ctx.strokeRect(x, y, cw, ch);
      }
      return c;
    },
    // The square ad 18.6cm wide with a line to cut along, for a window.
    sticker: () => {
      const [c, ctx] = page();
      const sz = 1100;
      const x = (PW - sz) / 2;
      const y = (PH - sz) / 2;
      ctx.drawImage(adCanvas('square'), x, y, sz, sz);
      dashed(ctx, () => ctx.rect(x - 20, y - 20, sz + 40, sz + 40));
      return c;
    },
  };
  const printIt = (kind) => {
    saveAd(true);
    const c = PRINTS[kind]();
    const frame = document.createElement('iframe');
    frame.style.cssText = 'position:fixed;width:0;height:0;border:0;';
    document.body.appendChild(frame);
    const doc = frame.contentDocument;
    doc.open();
    doc.write(`<!doctype html><title>${kind}</title><style>@page{size:A4;margin:0}html,body{margin:0}img{display:block;width:100vw;height:100vh;object-fit:contain}</style><img src="${c.toDataURL('image/jpeg', 0.95)}">`);
    doc.close();
    const img = doc.querySelector('img');
    const go = () => { frame.contentWindow.focus(); frame.contentWindow.print(); setTimeout(() => frame.remove(), 60000); };
    if (img.complete) go(); else img.onload = go;
  };
  // Real ads running now in the same field, from Meta's public Ad Library.
  const adLibraryUrl = `https://www.facebook.com/ads/library/?active_status=active&ad_type=all&country=IL&q=${encodeURIComponent((words?.search || target.name || '').slice(0, 60))}`;

  // Dragging a piece on the preview. The boxes are in the picture's own
  // pixels; the preview is shown smaller, so a move is scaled back up.
  const drag = useRef(null);
  const onDown = (name, mode) => (e) => {
    e.preventDefault();
    e.stopPropagation();
    setSel(name);
    const rect = canvasRef.current.getBoundingClientRect();
    const b = boxes[name] || [];
    const cur = { x: b[4] || 0, y: b[5] || 0, s: b[6] || 1 };
    setEditing('');
    drag.current = { name, mode, sx: e.clientX, sy: e.clientY, k: canvasRef.current.width / rect.width, cur, box: boxes[name] };
    e.currentTarget.setPointerCapture?.(e.pointerId);
  };
  const onMove = (e) => {
    const d = drag.current;
    if (!d) return;
    // A tap is not a drag: a finger wobbles a few pixels, and that wobble must not count as a move.
    if (!d.moved && Math.hypot(e.clientX - d.sx, e.clientY - d.sy) < 6) return;
    d.moved = true;
    let dx = (e.clientX - d.sx) * d.k;
    let dy = (e.clientY - d.sy) * d.k;
    if (d.mode === 'move') {
      // Snaps like Canva (Tzvi, 6 Nov 2026): the piece's edges and middle to the
      // middle of the ad and to the other pieces, with a line to show it.
      const others = Object.entries(boxes).filter(([n]) => n !== d.name).map(([, b]) => b);
      const snap = (start, size, delta, lines) => {
        let best = null;
        [0, size / 2, size].forEach((off) => lines.forEach((line) => {
          const gap = line - (start + delta + off);
          if (Math.abs(gap) <= 8 * d.k && (!best || Math.abs(gap) < Math.abs(best.gap))) best = { gap, line };
        }));
        return best;
      };
      const sx = snap(d.box[0], d.box[2], dx, [W0 / 2, ...others.flatMap((b) => [b[0], b[0] + b[2] / 2, b[0] + b[2]])]);
      const sy = snap(d.box[1], d.box[3], dy, [H0 / 2, ...others.flatMap((b) => [b[1], b[1] + b[3] / 2, b[1] + b[3]])]);
      if (sx) dx += sx.gap;
      if (sy) dy += sy.gap;
      setGuides({ x: sx ? sx.line : null, y: sy ? sy.line : null });
    }
    const next = d.mode === 'size'
      ? { ...d.cur, s: Math.max(0.3, Math.min(3, d.cur.s * (1 + (dx + dy) / (d.box[2] + d.box[3])))) }
      : { ...d.cur, x: d.cur.x + dx, y: d.cur.y + dy };
    setMoves((m) => ({ ...m, [moveKey]: { ...(m[moveKey] || {}), [d.name]: next } }));
  };
  // Which of the owner's words each piece shows, so a tap on it opens those words to type over.
  const fieldOf = (name) => (name === 'extra' ? 'extra' : name === 'word' ? 'big_word'
    : name === 'words' && layout !== 'question' ? FIELD_OF[layout] || { calling: 'caller', checklist: 'checklist' }[layout] || 'headline' : '');
  const onUp = () => {
    const d = drag.current;
    drag.current = null;
    setGuides({});
    if (!d || d.moved || d.mode !== 'move') return;
    // A tap opens that piece's options, as in Canva, and rings the control it leads to.
    const [toTab, ring] = TAB_OF_PIECE[d.name] || [];
    if (toTab) setTab(toTab);
    if (ring) { setFlash(ring); setTimeout(() => setFlash(''), 1600); }
    if (fieldOf(d.name)) {
      // Rendered now and focused inside the tap, or a phone does not open its keyboard.
      flushSync(() => setEditing(d.name));
      editRef.current?.focus();
      editRef.current?.select();
    }
  };
  const ringed = (k) => (flash === k ? 'ring-2 ring-offset-2 ring-[#167AB8] rounded-lg' : '');
  // Bigger or smaller, from the bar over the words being typed: the same scale the blue dot pulls.
  const resize = (name, f) => setMoves((m) => {
    const cur = (m[moveKey] || {})[name] || { x: boxes[name]?.[4] || 0, y: boxes[name]?.[5] || 0, s: boxes[name]?.[6] || 1 };
    return { ...m, [moveKey]: { ...(m[moveKey] || {}), [name]: { ...cur, s: Math.max(0.3, Math.min(3, cur.s * f)) } } };
  });
  // A tap anywhere outside the text box and its bar, or outside an open drop-down, closes it.
  useEffect(() => {
    if (!editing && !menu) return undefined;
    const away = (e) => {
      if (editing && !e.target.closest('[data-ad-editor]')) setEditing('');
      if (menu && !e.target.closest('[data-ad-menu]')) setMenu('');
    };
    document.addEventListener('pointerdown', away);
    return () => document.removeEventListener('pointerdown', away);
  }, [editing, menu]);
  // Undo: the words and the moves as they were before each change. Typing or a drag in one go is one step.
  const hist = useRef({ stack: [], last: null, at: 0, skip: false });
  useEffect(() => {
    const h = hist.current;
    const now = { words, moves };
    if (h.skip) { h.skip = false; h.last = now; return; }
    if (h.last?.words && words && Date.now() - h.at > 800) {
      h.stack.push(h.last);
      if (h.stack.length > 30) h.stack.shift();
    }
    h.at = Date.now();
    h.last = now;
    setCanUndo(h.stack.length > 0);
  }, [words, moves]);
  const undo = () => {
    const h = hist.current;
    const back = h.stack.pop();
    if (!back) return;
    h.skip = true;
    setEditing('');
    setWords(back.words);
    setMoves(back.moves);
    setCanUndo(h.stack.length > 0);
  };
  const editValue = editing ? (fieldOf(editing) === 'headline' ? wordsFor(layout)?.headline : words?.[fieldOf(editing)]) || '' : '';
  const setEditValue = (v) => {
    const f = fieldOf(editing);
    if (f === 'headline') setWords({ ...wordsFor(layout), headline: v, picked: true });
    else setWords({ ...words, [f]: v });
  };
  const resetMoves = () => { setMoves((m) => ({ ...m, [moveKey]: {} })); setSel(''); };
  const W0 = canvasRef.current?.width || 1080;
  const H0 = canvasRef.current?.height || 1350;

  // A photo from the gallery goes behind "Make your own", whichever design
  // the owner was looking at when they picked it.
  const pickBackground = async (url) => {
    const img = await loadImage(url);
    if (!img) return;
    if (layout === 'custom') setBg({ img, src: url });
    else setPhotoBy((m) => ({ ...m, [layout]: { img, src: url } }));
  };
  // Tzvi, 5 Nov 2026: "it sticks with channuka doesnt let me change it". The
  // holiday is its own named choice, any chag or none, not one more colour.
  const holidayNow = holidayFull && customHex ? '' : holidayPick;
  const holidays = holiday ? [holiday, ...HOLIDAYS.filter((h) => h !== holiday)] : HOLIDAYS;
  const pickHoliday = (k) => {
    setHolidayPick(k === 'noholiday' ? '' : k);
    // Decorated, the owner's colour stays; the full holiday look brings its own.
    if (k !== 'noholiday' && (holidayStyle === 'full' || !DECOR[k])) setCustomBy((m) => ({ ...m, [layout]: '' }));
  };
  const swatch = (name) => {
    const L = lookOf(name, brandHex, featured?.cut || featured?.img);
    return L ? L.bg : '#ccc';
  };

  const chip = (on) => `px-3 py-1.5 rounded-full text-xs font-semibold border ${on ? 'text-white border-transparent' : ''}`;
  const chipStyle = (on) => (on ? { background: '#000' } : { borderColor: 'var(--brand-border)', color: 'var(--ink)' });
  // Called as a function, not used as <Chips />: a component defined inside this one is a new type on every
  // render, so React threw the buttons away and made new ones each time, and a click could land on none.
  const chips = (value, set, options) => (
    <div className="flex flex-wrap gap-1.5">
      {options.map(([k, label, disabled]) => (
        <button key={k} type="button" disabled={disabled} onClick={() => set(k)} aria-pressed={value === k}
          className={`${chip(value === k)} disabled:opacity-40`} style={chipStyle(value === k)} data-testid={`ad-${k}`}>
          {label}
        </button>
      ))}
    </div>
  );
  const field = 'w-full rounded-lg border px-3 py-2 text-sm';

  // A portal: the listing card it opens from lifts on hover with a
  // transform, and a fixed overlay inside a transform is drawn inside the card.
  const panel = (
      <div className={inline ? 'bg-white w-full' : 'bg-white w-full sm:max-w-4xl max-h-[95vh] overflow-y-auto rounded-t-2xl sm:rounded-2xl p-4 sm:p-6'} onClick={(e) => e.stopPropagation()}>
        {!inline && (
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-semibold" style={{ fontFamily: 'var(--font-head)', color: 'var(--ink)' }}>{t('ads.title', 'Make an ad')}</h2>
          <button type="button" onClick={onClose} aria-label={t('common.close', 'Close')} className="p-3 rounded-full hover:bg-[#F9FAFB]"><X size={18} /></button>
        </div>
        )}
        {saved?.some((r) => r.lang === lang && !r.kept) && (
          <div className="mb-4" data-testid="ad-saved">
            <p className="text-xs font-semibold mb-2" style={{ color: 'var(--ink)' }}>{t('ads.savedTitle', 'Your saved ads')}</p>
            <div className="flex gap-2 overflow-x-auto pb-1">
              {saved.filter((r) => r.lang === lang && !r.kept).map((r) => (
                <div key={r.id} className="relative shrink-0 w-[84px]">
                  <button type="button" onClick={() => write(r)} disabled={busy} aria-pressed={r.id === savedId}
                    className="block w-full rounded-lg overflow-hidden border-2" style={{ borderColor: r.id === savedId ? '#000' : 'var(--brand-border)' }} data-testid={`ad-saved-${r.id}`}>
                    <img src={r.thumb} alt={designName(r.settings?.adName || r.design)} className="w-full block" />
                  </button>
                  <span className="block mt-1 text-[10px] leading-tight text-center" style={{ color: 'var(--brand-muted)' }}>
                    {t('ads.weekVisits', 'Visits this week: {{count}}', { count: weekCounts[r.settings?.adName] || 0 })}
                  </span>
                  <button type="button" onClick={() => removeSaved(r.id)} aria-label={t('ads.deleteSaved', 'Delete this ad')}
                    className="absolute top-1 end-1 rounded-full bg-white/90 p-1" data-testid={`ad-saved-delete-${r.id}`}>
                    <X size={12} />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
        {(() => {
          const used = new Set((saved || []).map((r) => (r.design || '').split(':')[0]));
          const next = used.size ? shown.find(([k]) => !used.has(k) && k !== design && k !== 'custom') : null;
          return next ? (
            <p className="text-xs mb-3" style={{ color: 'var(--brand-muted)' }} data-testid="ad-try-next">
              {t('ads.tryNextWhy', 'Different-looking ads reach more people than the same one again.')}{' '}
              <button type="button" onClick={() => setDesign(next[0])} className="font-semibold underline" style={{ color: 'var(--brand-primary)' }}>
                {t('ads.tryNext', 'Try {{name}}', { name: next[1] })}
              </button>
            </p>
          ) : null;
        })()}
        {targetType === 'business' && itemFor('shoot') && (() => {
          const it = itemFor('shoot');
          const have = !!shotOf(it);
          const making = shots.some((x) => x.status === 'making' && sameShot(x, it, format));
          return (
            <div className="rounded-xl border p-3 mb-4 flex flex-wrap items-center gap-3" style={{ borderColor: 'var(--brand-border)' }} data-testid="ad-shot">
              <div className="flex-1 min-w-[200px]">
                <p className="text-sm font-semibold" style={{ color: 'var(--ink)' }}>{t('ads.shotTitle', 'Product photo')}</p>
                <p className="text-xs" style={{ color: 'var(--brand-muted)' }}>
                  {making ? t('ads.shotMaking', 'Photographing {{item}}. About a minute; you can keep working.', { item: it.name })
                    : have ? t('ads.shotHave', '{{item}} is photographed for this shape. Pick "Product photo" below.', { item: it.name })
                      : t('ads.shotWhy', 'We photograph your own {{item}} on a set that suits your business, like a product shoot.', { item: it.name })}
                  {shotsLeft != null && !have && !making ? ` ${t('ads.shotLeft', '{{n}} left today.', { n: shotsLeft })}` : ''}
                </p>
                {shotError && <p className="text-xs mt-1" role="alert" style={{ color: '#B42318' }}>{shotError}</p>}
                <div className="flex flex-wrap gap-1.5 mt-2" role="group" aria-label={t('ads.shotIdeaLabel', 'The picture')} data-testid="ad-shot-ideas">
                  {[['', t('ads.shotPlain', 'Product shoot')], ['tiny', t('ads.shotTiny', 'Tiny people at work')],
                    // food only: the server refuses it for other kinds; an unknown kind is left to the server to read
                    ...(!shotKind || WRAP_KINDS.includes(shotKind) ? [['wrap', t('ads.shotWrap', 'Wrapped round your word')]] : [])].map(([k, label]) => (
                    <button key={k || 'plain'} type="button" onClick={() => setShotIdea(k)} aria-pressed={shotIdea === k}
                      className={chip(shotIdea === k)} style={chipStyle(shotIdea === k)} data-testid={`ad-shot-idea-${k || 'plain'}`}>{label}</button>
                  ))}
                </div>
              </div>
              {making ? <Loader2 className="animate-spin" size={20} aria-label={t('ads.shotMakingShort', 'Making the photo')} />
                : have ? (
                  <button type="button" onClick={() => setDesign('shoot')} className="px-4 py-2 rounded-lg text-sm font-semibold"
                    style={{ background: 'rgba(36,175,235,.33)', color: 'var(--ink)' }} data-testid="ad-shot-open">{t('ads.shotOpen', 'Open it')}</button>
                ) : (
                  <button type="button" onClick={makeShot} disabled={shotsLeft === 0} className="px-4 py-2 rounded-lg text-sm font-semibold text-white disabled:opacity-50"
                    style={{ background: '#000' }} data-testid="ad-shot-make">{t('ads.shotMake', 'Photograph it')}</button>
                )}
            </div>
          );
        })()}
        {/* The gallery: every design, already made from this business. */}
        <p className="text-xs font-semibold mb-2" style={{ color: 'var(--ink)' }}>{t('ads.galleryTitle', 'Pick a look. Every ad is made from your own product, name and price.')}</p>
        <div className="grid grid-cols-3 sm:grid-cols-7 gap-2 max-h-[36vh] overflow-y-auto mb-5 pe-1" data-testid="ad-gallery">
          {shown.map(([k, label], at) => {
            const fam = FAMILIES.find(([, keys]) => keys.includes(k))?.[0];
            const newFam = !at || FAMILIES.find(([, keys]) => keys.includes(shown[at - 1][0]))?.[0] !== fam;
            return (
            <React.Fragment key={k}>
            {newFam && <p className="col-span-full text-xs font-semibold mt-1" style={{ color: 'var(--brand-muted)' }}>{t(`ads.family.${fam}`)}</p>}
            <button type="button" onClick={() => setDesign(k)} aria-pressed={design === k}
              className="text-center min-w-0" data-testid={`ad-g-${k}`}>
              <span className={`block rounded-lg overflow-hidden border-2 bg-[#F9FAFB] flex items-center justify-center ${format === 'square' ? 'aspect-square' : format === 'story' ? 'aspect-[9/16]' : 'aspect-[4/5]'}`}
                style={{ borderColor: design === k ? '#000' : 'var(--brand-border)' }}>
                {thumbs[k] ? <img src={thumbs[k]} alt={label} className="max-h-full max-w-full" />
                  : <Loader2 className="animate-spin" size={16} aria-hidden="true" />}
              </span>
              <span className="block mt-1 text-[11px] leading-tight font-semibold truncate" style={{ color: 'var(--ink)' }}>{label}</span>
            </button>
            </React.Fragment>
            );
          })}
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          {/* Stays in view while the options beside or under it scroll (Tzvi, 5 Nov 2026). */}
          <div className={`min-w-0 space-y-2 sticky z-10 bg-white self-start ${inline ? 'top-24 sm:top-20' : 'top-0'}`} data-testid="ad-preview-column">
            <div className={`bg-[#F9FAFB] rounded-xl flex items-center justify-center p-2 sm:p-3 ${typing ? "min-h-0" : "min-h-[180px]"} sm:min-h-[280px]`} onPointerDown={() => setSel('')}>
              {failed && (
                <div className="text-center text-sm space-y-2" role="alert" data-testid="ad-failed">
                  <p style={{ color: 'var(--ink)' }}>{t('ads.failed', 'Could not write the ad. Try again.')}</p>
                  <button type="button" onClick={() => { wroteFor.current = ''; setFailed(false); setRetry((n) => n + 1); }}
                    className="px-4 py-2 rounded-lg text-sm font-semibold text-white" style={{ background: '#000' }} data-testid="ad-retry">
                    {t('ads.tryAgain', 'Try again')}
                  </button>
                </div>
              )}
              {!failed && (!preview || busy) && <Loader2 className="animate-spin" size={28} aria-label={t('ads.writing', 'Writing your ad…')} />}
              <div className={`relative ${!preview || busy ? 'hidden' : 'inline-block'}`} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp}>
                {guides.x != null && <div aria-hidden="true" data-testid="ad-guide-x" className="absolute top-0 bottom-0 z-10 pointer-events-none" style={{ left: `${(guides.x / W0) * 100}%`, width: 1, background: '#167AB8', boxShadow: '0 0 0 1px rgba(255,255,255,.7)' }} />}
                {guides.y != null && <div aria-hidden="true" data-testid="ad-guide-y" className="absolute left-0 right-0 z-10 pointer-events-none" style={{ top: `${(guides.y / H0) * 100}%`, height: 1, background: '#167AB8', boxShadow: '0 0 0 1px rgba(255,255,255,.7)' }} />}
                <canvas ref={canvasRef} className={`block ${typing ? 'max-h-[14vh]' : 'max-h-[36vh]'} sm:max-h-[66vh] transition-[max-height] duration-200 max-w-full w-auto h-auto rounded-lg shadow`} role="img"
                  aria-label={t('ads.previewAlt', 'Your ad')} data-testid="ad-preview" />
                {video && (
                  <div className="absolute inset-0 z-20" onPointerDown={(e) => e.stopPropagation()}>
                    <video src={video.url} className="w-full h-full rounded-lg" autoPlay muted loop playsInline aria-label={t('ads.previewAlt', 'Your ad')} data-testid="ad-video-preview" />
                    <button type="button" onClick={() => setVideo(null)} aria-label={t('common.close', 'Close')} className="absolute top-2 end-2 p-2 rounded-full bg-white shadow" data-testid="ad-video-close"><X size={16} /></button>
                  </div>
                )}
                {Object.entries(boxes).sort(([a], [b]) => ['qr', 'link'].includes(a) - ['qr', 'link'].includes(b)).map(([name, [x, y, w, h]]) => (
                  <div key={name} onPointerDown={onDown(name, 'move')} data-testid={`ad-piece-${name}`}
                    className="absolute cursor-move" style={{ left: `${(x / W0) * 100}%`, top: `${(y / H0) * 100}%`, width: `${(w / W0) * 100}%`,
                      height: `${(h / H0) * 100}%`, touchAction: 'none', outline: sel === name ? '2px dashed #167AB8' : 'none' }}>
                    {sel === name && (
                      <span onPointerDown={onDown(name, 'size')} data-testid={`ad-size-${name}`}
                        className="absolute -bottom-2 -end-2 w-5 h-5 rounded-full border-2 border-white cursor-nwse-resize" style={{ background: '#167AB8', touchAction: 'none' }} />
                    )}
                  </div>
                ))}
                {editing && boxes[editing] && (() => {
                  const [, y, , h] = boxes[editing];
                  const below = (y + h) / H0 < 0.6;
                  const f = fieldOf(editing);
                  const oneLine = ['headline', 'extra', 'big_word', 'caller'].includes(f);
                  // A small bar over the box, like Canva's text bar: the font, the word colour and the size, right
                  // where the owner is looking, so changing the words never sends them to the side panel.
                  const barBtn = 'inline-flex items-center justify-center w-8 h-8 rounded-md border bg-white';
                  return (
                    <div data-ad-editor="" onPointerDown={(e) => e.stopPropagation()} data-testid="ad-edit-box"
                      className={`absolute z-30 left-1/2 -translate-x-1/2 w-[min(340px,calc(100vw-56px))] flex ${below ? 'flex-col' : 'flex-col-reverse'} gap-1.5`}
                      style={{ [below ? 'top' : 'bottom']: `${below ? ((y + h) / H0) * 100 : 100 - (y / H0) * 100}%`, marginTop: below ? 6 : 0, marginBottom: below ? 0 : 6 }}>
                      <textarea ref={editRef} dir="auto" value={editValue} rows={oneLine ? 2 : 4}
                        maxLength={{ headline: 60, extra: 70, big_word: 12, caller: 24 }[f]}
                        onChange={(e) => setEditValue(e.target.value)}
                        onKeyDown={(e) => { if (e.key === 'Escape' || (oneLine && e.key === 'Enter')) { e.preventDefault(); setEditing(''); } }}
                        aria-label={t('ads.editWords', 'Edit the words')} data-testid="ad-edit-words"
                        className="w-full rounded-lg border-2 bg-white px-2 py-1.5 shadow-lg resize-none" style={{ borderColor: '#167AB8', color: 'var(--ink)', fontSize: 16 }} />
                      <div className="flex flex-wrap items-center gap-1.5 rounded-lg bg-white p-1.5 shadow-lg text-xs" style={{ color: 'var(--ink)' }} data-testid="ad-text-bar">
                        {themed && (
                          <select value={fontIdx} onChange={(e) => setFontIdx(Number(e.target.value))} aria-label={t('ads.fontTitle', 'Font')}
                            className="h-8 w-20 shrink-0 rounded-md border px-1" style={{ fontSize: 16 }} data-testid="ad-bar-font">
                            {FONTS.map(([en, he], i) => <option key={en} value={i}>{rtl ? he : en}</option>)}
                          </select>
                        )}
                        {themed && (
                          <input type="color" value={ink || '#FFFFFF'} onChange={(e) => setInk(e.target.value.toUpperCase())} aria-label={t('ads.inkTitle', 'Word colour')}
                            className="w-8 h-8 shrink-0 rounded-md border p-0.5 bg-white cursor-pointer" data-testid="ad-bar-ink" />
                        )}
                        <button type="button" onClick={() => resize(editing, 1 / 1.1)} aria-label={t('ads.smaller', 'Smaller')} className={`${barBtn} shrink-0`} data-testid="ad-bar-smaller"><Minus size={14} /></button>
                        <button type="button" onClick={() => resize(editing, 1.1)} aria-label={t('ads.bigger', 'Bigger')} className={`${barBtn} shrink-0`} data-testid="ad-bar-bigger"><Plus size={14} /></button>
                        <button type="button" onClick={() => setEditing('')} className="ms-auto shrink-0 h-8 px-2.5 rounded-md font-semibold text-white" style={{ background: '#000' }} data-testid="ad-bar-done">
                          {t('ads.done', 'Done')}
                        </button>
                      </div>
                    </div>
                  );
                })()}
              </div>
            </div>
            {(
              <div className="flex items-center justify-between gap-2 text-xs" style={{ color: 'var(--brand-muted)' }}>
                <span className="hidden sm:inline">{t('ads.dragHint', 'Drag the product, the words, the price, the QR code or the link to move them. Tap the words to change them. Pull the blue dot to resize.')}</span>
                <span className="flex items-center gap-3 ms-auto shrink-0">
                  {canUndo && (
                    <button type="button" onClick={undo} className="inline-flex items-center gap-1 font-semibold" style={{ color: 'var(--brand-primary)' }} data-testid="ad-undo">
                      <Undo2 size={13} /> {t('ads.undo', 'Undo')}
                    </button>
                  )}
                  {Object.keys(moves[moveKey] || {}).length > 0 && (
                    <button type="button" onClick={resetMoves} className="font-semibold" style={{ color: 'var(--brand-primary)' }} data-testid="ad-reset-moves">
                      {t('ads.resetMoves', 'Put back')}
                    </button>
                  )}
                </span>
              </div>
            )}
          </div>
          {/* On a phone the preview above stays pinned over ~40% of the screen, so a
              field tapped or focused would scroll in under it and the tap hit the ad
              (18 Nov 2026). The margin keeps scrolled-to controls below the preview. */}
          <div className={`space-y-4 ${typing ? 'max-sm:[&_:is(input,textarea,select,button)]:scroll-mt-[220px]' : 'max-sm:[&_:is(input,textarea,select,button)]:scroll-mt-[440px]'}`}
            onFocus={(e) => { if (e.target.matches('input:not([type=checkbox]):not([type=radio]):not([type=color]):not([type=date]), textarea')) { clearTimeout(typingTimer.current); setTyping(true); } }}
            onBlur={() => { typingTimer.current = setTimeout(() => setTyping(false), 400); }}>
            {/* The four tabs. A dot marks a tab with something to fix in it, so a warning is never hidden behind one. */}
            <div role="tablist" aria-label={t('ads.tabsLabel', 'Ad options')} className="grid grid-cols-4 gap-1 rounded-xl p-1" style={{ background: '#F9FAFB' }} data-testid="ad-tabs">
              {[['words', t('ads.tabWords', 'Words'), issues.length > 0 || headlineWords > 9],
                ['look', t('ads.tabLook', 'Look'), !!lost],
                ['extras', t('ads.tabExtras', 'Extras'), (logoImg && logoOn && !logoReads(logoImg)) || (deal.text.trim() && !deal.until)],
                ['share', t('ads.tabShare', 'Share'), false]].map(([k, label, warn]) => (
                <button key={k} type="button" role="tab" aria-selected={tab === k} onClick={() => setTab(k)} data-testid={`ad-tab-${k}`}
                  className="relative py-2 rounded-lg text-sm font-semibold" style={tab === k ? { background: '#fff', color: 'var(--ink)', boxShadow: '0 1px 3px rgba(17,24,39,.12)' } : { color: 'var(--brand-muted)' }}>
                  {label}
                  {warn && <span className="absolute top-1.5 end-2 w-2 h-2 rounded-full" style={{ background: '#D97706' }} aria-label={t('ads.tabNeedsLook', 'Something to fix here')} data-testid={`ad-tab-warn-${k}`} />}
                </button>
              ))}
            </div>
            <div className={tab === 'look' ? 'space-y-4' : 'hidden'} role="tabpanel" data-testid="ad-panel-look">
            <div className="space-y-1.5" data-testid="ad-holidays">
              <p className="text-xs font-semibold" style={{ color: 'var(--ink)' }}>{t('ads.holidayTitle', 'Holiday')}</p>
              {chips(holidayNow || 'noholiday', pickHoliday, [
                ['noholiday', t('ads.noHoliday', 'No holiday')], ...holidays.map((h) => [h, t(`ads.look.${h}`)])])}
              {holidayPick && DECOR[holidayPick] && (
                <div data-testid="ad-holiday-style">
                  {chips(holidayStyle, (k) => { setHolidayStyle(k); if (k === 'full') setCustomBy((m) => ({ ...m, [layout]: '' })); }, [
                    ['decor', t('ads.holidayDecor', 'My design, decorated')], ['full', t('ads.holidayFull', 'Holiday colours')]])}
                </div>
              )}
            </div>
            {((themed && layout !== 'custom' && layout !== 'fullphoto' && layout !== 'shoot') || COLOUR_FIXED.includes(layout)) && (
              <div className="space-y-1.5">
                <p className="text-xs font-semibold" style={{ color: 'var(--ink)' }}>{t('ads.colourTitle', 'Background colour')}</p>
                <div className="flex flex-wrap items-center gap-2" data-testid="ad-colours">
                  {(COLOUR_FIXED.includes(layout) ? ['own', 'night', 'navy'] : baseLooks).map((k) => (
                    <button key={k} type="button" onClick={() => { setLook(k); setCustomHex(''); }} aria-pressed={!customHex && look === k}
                      title={t(`ads.look.${k}`)} aria-label={t(`ads.look.${k}`)} data-testid={`ad-colour-${k}`}
                      className="w-8 h-8 rounded-full border-2" style={{ background: swatch(k), borderColor: !customHex && look === k ? '#000' : 'var(--brand-border)' }} />
                  ))}
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold" style={{ color: 'var(--ink)' }}>
                    {t('ads.anyColour', 'Any colour')}
                    <HexPicker value={customHex} fallback="#167AB8" onChange={setCustomHex} testid="ad-colour-custom" label={t('ads.anyColour', 'Any colour')} />
                  </span>
                </div>
              </div>
            )}
            {layout === 'custom' && (
              <div className="space-y-2" data-testid="ad-backgrounds">
                <p className="text-xs font-semibold" style={{ color: 'var(--ink)' }}>{t('ads.bgTitle', 'Background')}</p>
                <div className="flex flex-wrap gap-2">
                  {BACKDROPS.map(([k, [c1, c2]]) => (
                    <button key={k} type="button" onClick={() => setBg({ id: k })} aria-pressed={bg.id === k} aria-label={k} data-testid={`ad-bg-${k}`}
                      className="w-9 h-9 rounded-lg border-2" style={{ background: `linear-gradient(135deg, ${c1}, ${c2})`, borderColor: bg.id === k ? '#000' : 'var(--brand-border)' }} />
                  ))}
                  {imgs.slice(0, 4).map((im) => (
                    <button key={im.src} type="button" onClick={() => setBg({ img: im, src: im.src })} aria-pressed={bg.src === im.src}
                      className="w-9 h-9 rounded-lg border-2 overflow-hidden" style={{ borderColor: bg.src === im.src ? '#000' : 'var(--brand-border)' }}>
                      <img src={im.src} alt="" className="w-full h-full object-cover" />
                    </button>
                  ))}
                </div>
              </div>
            )}
            {targetType !== 'property' && layout !== 'fullphoto' && (
              <div className="space-y-1.5">
                {photoBy[layout] && (
                  <button type="button" onClick={() => setPhotoBy((m) => ({ ...m, [layout]: null }))} className="text-xs font-semibold" style={{ color: 'var(--brand-primary)' }} data-testid="ad-bg-none">
                    {t('ads.bgNone', 'No photo')}
                  </button>
                )}
                <button type="button" onClick={() => setBgOpen((o) => !o)} aria-expanded={bgOpen} data-testid="ad-bg-open"
                  className="w-full flex items-center justify-between rounded-lg border px-3 py-2 text-sm font-semibold" style={{ borderColor: 'var(--brand-border)', color: 'var(--ink)' }}>
                  {t('ads.bgSearchOpen', 'Search free photos for the background')}
                  <ChevronDown size={16} className={`transition-transform ${bgOpen ? 'rotate-180' : ''}`} aria-hidden="true" />
                </button>
                {bgOpen && <BackgroundGallery API={API} token={token} lang={lang} onPick={pickBackground} />}
              </div>
            )}
            {themed && (
              <div className="grid grid-cols-2 gap-2">
                <label className="block text-xs font-semibold" style={{ color: 'var(--ink)' }}>
                  {t('ads.fontTitle', 'Font')}
                  <select className={`${field} mt-1`} value={fontIdx} onChange={(e) => setFontIdx(Number(e.target.value))} data-testid="ad-font">
                    {FONTS.map(([en, he], i) => <option key={en} value={i} style={{ fontFamily: `"${rtl ? he : en}"` }}>{rtl ? he : en}</option>)}
                  </select>
                </label>
                <div className="text-xs font-semibold" style={{ color: 'var(--ink)' }}>
                  {t('ads.inkTitle', 'Word colour')}
                  <div className="flex items-center gap-2 mt-1">
                    <HexPicker value={ink} fallback="#FFFFFF" onChange={setInk} testid="ad-ink" label={t('ads.inkTitle', 'Word colour')} />
                    {ink && <button type="button" onClick={() => setInk('')} className="font-semibold" style={{ color: 'var(--brand-primary)' }}>{t('ads.inkAuto', 'Automatic')}</button>}
                  </div>
                </div>
                {lost && (
                  <p className="col-span-2 text-xs font-semibold rounded-lg px-2.5 py-2" style={{ background: '#FFF4E5', color: '#7A4100' }} role="status" data-testid="ad-ink-warning">
                    {t('ads.inkWarning', 'Your words are hard to see on this background.')}{' '}
                    <button type="button" onClick={() => setInk(lost)} className="underline" data-testid="ad-ink-fix">{t('ads.inkFix', 'Fix it')}</button>
                  </p>
                )}
              </div>
            )}
            </div>
            <div className={tab === 'extras' ? 'space-y-3' : 'hidden'} role="tabpanel" data-testid="ad-extras">
              <div className="flex flex-col gap-2.5 text-sm font-semibold" style={{ color: 'var(--ink)' }}>
                {canStrip && (
                  <label className="inline-flex items-center gap-2">
                    <input type="checkbox" checked={strips} onChange={(e) => setStrips(e.target.checked)} data-testid="ad-strips" />
                    {t('ads.strips', 'Headline on strips')}
                  </label>
                )}
                {targetType === 'business' && !PRICE_ON.has(layout) && featured?.price ? (
                  <label className={`inline-flex items-center gap-2 ${ringed('price')}`}>
                    <input type="checkbox" checked={priceOn} onChange={(e) => setPriceOn(e.target.checked)} data-testid="ad-price" />
                    {t('ads.withPrice', 'Show the price')}
                  </label>
                ) : null}
                {logoImg && (
                  <label className={`inline-flex items-center gap-2 ${ringed('logo')}`}>
                    <input type="checkbox" checked={logoOn} onChange={(e) => setLogoOn(e.target.checked)} data-testid="ad-logo" />
                    {t('ads.withLogo', 'Show my logo')}
                  </label>
                )}
                {logoImg && logoOn && !logoReads(logoImg) && (
                  <p className="basis-full rounded-lg px-2.5 py-2" style={{ background: '#FFF4E5', color: '#7A4100' }} role="status" data-testid="ad-logo-unclear">
                    {t('ads.logoUnclear', 'The letters in your logo are too small to read on a phone. Open your business details: we can make a version with just your name for your ads.')}
                  </p>
                )}
                {reviews.length > 0 && design !== 'review' && (
                  <label className={`inline-flex items-center gap-2 ${ringed('review')}`}>
                    <input type="checkbox" checked={withReview} onChange={(e) => setWithReview(e.target.checked)} data-testid="ad-with-review" />
                    {t('ads.withReview', 'Add a customer review')}
                  </label>
                )}
              </div>
              {targetType !== 'site' && (
                <div className={`grid grid-cols-[1fr_auto] gap-2 items-end ${ringed('deal')}`}>
                  <label className="block text-xs font-semibold" style={{ color: 'var(--ink)' }}>
                    {t('ads.deal', 'A real deal you are running (optional)')}
                    <input className={`${field} mt-1`} maxLength={30} value={deal.text} placeholder={t('ads.dealHint', 'Buy 2, get 1 free')}
                      onChange={(e) => setDeal((d) => ({ ...d, text: e.target.value }))} data-testid="ad-deal" />
                  </label>
                  <label className="block text-xs font-semibold" style={{ color: 'var(--ink)' }}>
                    {t('ads.dealEnds', 'Ends on')}
                    <input type="date" className={`${field} mt-1`} value={deal.until} min={new Date().toISOString().slice(0, 10)}
                      onChange={(e) => setDeal((d) => ({ ...d, until: e.target.value }))} data-testid="ad-deal-until" />
                  </label>
                  {deal.text.trim() && !deal.until && <p className="col-span-2 text-xs" style={{ color: 'var(--brand-muted)' }}>{t('ads.dealNeedsDate', 'A deal shows on the ad once it has an end date.')}</p>}
                </div>
              )}
            </div>
            <div className={tab === 'words' ? 'space-y-4' : 'hidden'} role="tabpanel" data-testid="ad-panel-words">
            {words && (
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-semibold" style={{ color: 'var(--ink)' }}>{t('ads.words', 'The words (change anything)')}</p>
                  <button type="button" onClick={() => write(null, forWhom)} disabled={busy} className="inline-flex items-center gap-1 text-xs font-semibold" style={{ color: 'var(--brand-primary)' }} data-testid="ad-rewrite">
                    <RefreshCw size={12} /> {t('ads.rewrite', 'Write again')}
                  </button>
                </div>
                {poolFor(layout).length > 1 && (
                  <div className={`space-y-1 ${ringed('products')}`}>
                    <p className="text-xs" style={{ color: 'var(--brand-muted)' }}>{t('ads.whichProduct', 'Which product is in the ad (its own price comes with it)')}</p>
                    <div className="flex gap-2 overflow-x-auto pb-1" data-testid="ad-products">
                      {poolFor(layout).map((it, i) => (
                        <button key={it.name} type="button" onClick={() => setPickBy((m) => ({ ...m, [layout]: it.name }))} aria-pressed={featured?.name === it.name}
                          className="shrink-0 w-[72px] text-center" data-testid={`ad-product-${i}`}>
                          <img src={(it.cut || it.img).src} alt="" className="h-12 w-full object-contain rounded border-2"
                            style={{ borderColor: featured?.name === it.name ? '#000' : 'var(--brand-border)' }} />
                          <span className="block text-[10px] leading-tight truncate" dir="auto">{it.name}</span>
                          {it.price > 0 && <span className="block text-[10px] font-semibold">{money(it.price, it.currency)}</span>}
                        </button>
                      ))}
                    </div>
                    {/* Picking a product with no photo of its own on the Product photo design shows a plain photo
                        instead: say so where it was picked, with the button to photograph it (18 Nov 2026). */}
                    {layout === 'shoot' && targetType === 'business' && featured && !shotOf(featured)
                      && !shots.some((x) => x.status === 'making' && sameShot(x, featured, format)) && (
                      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-xs" style={{ background: '#F9FAFB', color: 'var(--ink)' }} data-testid="ad-shot-this">
                        <span dir="auto">{t('ads.shotThis', '{{item}} has no product photo yet, so a plain photo shows.', { item: featured.name })}</span>
                        <button type="button" onClick={makeShot} disabled={shotsLeft === 0} className="px-3 py-1.5 rounded-lg font-semibold text-white disabled:opacity-50"
                          style={{ background: '#000' }} data-testid="ad-shot-this-make">{t('ads.shotThisMake', 'Photograph this one')}</button>
                      </div>
                    )}
                  </div>
                )}
                {(words.ideas || []).length > 0 && (
                  <div className="space-y-1" data-testid="ad-ideas">
                    <p className="text-xs" style={{ color: 'var(--brand-muted)' }}>{t('ads.ideasTitle', 'Pick a headline, or write your own')}</p>
                    <div className="flex flex-wrap gap-1.5">
                      {[...words.ideas, ...(words.plain ? [{ text: words.plain, key: words.plainKey || '', item: words.plainItem || '' }] : [])].map((o, i) => (
                        <button key={o.text} type="button" dir="auto" onClick={() => { setWords({ ...words, headline: o.text, key: o.key, item: o.item || '', picked: true }); if (o.item) setPickBy({}); }} aria-pressed={wordsFor(layout).headline === o.text}
                          className={`${chip(wordsFor(layout).headline === o.text)} text-start`} style={chipStyle(wordsFor(layout).headline === o.text)} data-testid={`ad-idea-${i}`}>
                          {o.text}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
                <label className="block text-xs font-semibold" style={{ color: 'var(--ink)' }}>
                  {t('ads.headline', 'Headline')}
                  <input dir="auto" className={`${field} mt-1 font-normal`} value={wordsFor(layout).headline} maxLength={60} onChange={(e) => setWords({ ...wordsFor(layout), headline: e.target.value, picked: true })} data-testid="ad-headline" />
                </label>
                <div className="text-xs font-semibold" style={{ color: 'var(--ink)' }} data-testid="ad-button">
                  <label htmlFor="ad-cta-words">{t('ads.buttonWords', 'Button words')}</label>
                  <input id="ad-cta-words" dir="auto" className={`${field} mt-1 font-normal`} maxLength={28} disabled={ctaOff}
                    value={ctaWords ?? autoCta(featured)} onChange={(e) => setCtaWords(e.target.value)} data-testid="ad-cta-words" />
                  <label className="inline-flex items-center gap-2 mt-1.5 font-normal">
                    <input type="checkbox" checked={!ctaOff} onChange={(e) => setCtaOff(!e.target.checked)} data-testid="ad-cta-on" />
                    {t('ads.showButton', 'Show the button')}
                  </label>
                </div>
                {headlineWords > 9 && (
                  <p className="text-xs font-semibold rounded-lg px-2.5 py-2" style={{ background: '#FFF4E5', color: '#7A4100' }} data-testid="ad-one-message">
                    {t('ads.oneMessage', 'One idea per ad works best: try 9 words or fewer in the headline.')}
                  </p>
                )}
                {FIELD_OF[layout] && (
                  <textarea dir="auto" className={field} rows={FIELD_OF[layout] === 'post' || FIELD_OF[layout] === 'moment' ? 2 : 4} value={words[FIELD_OF[layout]] || ''}
                    onChange={(e) => setWords({ ...words, [FIELD_OF[layout]]: e.target.value })}
                    aria-label={t(`ads.${FIELD_OF[layout]}Field`)} placeholder={t(`ads.${FIELD_OF[layout]}Field`)} data-testid={`ad-field-${FIELD_OF[layout]}`} />
                )}
                {layout === 'situation' && lineList(words.situations).length > 1 && (
                  <button type="button" onClick={() => setSituationIdx((i) => i + 1)} className="text-xs font-semibold" style={{ color: 'var(--brand-primary)' }} data-testid="ad-next-situation">
                    {t('ads.anotherMoment', 'Another moment')}
                  </button>
                )}
                {layout === 'behind' && (
                  <input dir="auto" className={field} value={words.big_word} maxLength={12} onChange={(e) => setWords({ ...words, big_word: e.target.value })}
                    aria-label={t('ads.bigWordField', 'The big word')} placeholder={t('ads.bigWordField', 'The big word')} />
                )}
                {layout === 'search' && (
                  <input dir="auto" className={field} value={words.search} maxLength={60} onChange={(e) => setWords({ ...words, search: e.target.value })}
                    aria-label={t('ads.searchField', 'What they search for')} placeholder={t('ads.searchField', 'What they search for')} data-testid="ad-search-words" />
                )}
                {layout === 'toggle' && (
                  <textarea dir="auto" className={field} rows={3} value={words.switches} onChange={(e) => setWords({ ...words, switches: e.target.value })}
                    aria-label={t('ads.switchesField', 'Switches')} placeholder={t('ads.switchesField', 'Switches')} />
                )}
                {layout === 'checklist' && (
                  <textarea dir="auto" className={field} rows={4} value={words.checklist} onChange={(e) => setWords({ ...words, checklist: e.target.value })}
                    aria-label={t('ads.checklistField', 'The list')} placeholder={t('ads.checklistField', 'The list')} />
                )}
                {layout === 'calling' && (
                  <div className="grid grid-cols-2 gap-2">
                    <input dir="auto" className={field} value={words.caller} maxLength={24} onChange={(e) => setWords({ ...words, caller: e.target.value })}
                      aria-label={t('ads.callerField', 'Who is calling')} placeholder={t('ads.callerField', 'Who is calling')} />
                    <input dir="auto" className={field} value={words.decline} maxLength={16} onChange={(e) => setWords({ ...words, decline: e.target.value })}
                      aria-label={t('ads.declineField', 'Under the red button')} placeholder={t('ads.declineField', 'Under the red button')} />
                  </div>
                )}
                {issues.length > 0 && (
                  <p className="text-xs font-semibold" style={{ color: '#B42318' }} role="alert" data-testid="ad-issue">
                    {t('ads.issuePrice', 'Take the price out of the words: the ad already shows the price of the product you picked, and two prices confuse people.')}
                  </p>
                )}
                {/* The selling points as one labelled, numbered group, and the owner's own line after them as a
                    button of its own: in one pile of look-alike boxes it was missed (Tzvi, 23 Nov 2026). */}
                {words.points.length > 0 && (
                  <div className="space-y-1.5" data-testid="ad-points">
                    <p className="text-xs font-semibold" style={{ color: 'var(--ink)' }}>{t('ads.pointsTitle', 'Selling points')}</p>
                    {words.points.map((p, i) => (
                      <div key={i} className="flex items-center gap-2">
                        <span className="shrink-0 w-6 h-6 rounded-full text-xs font-semibold inline-flex items-center justify-center" style={{ background: '#F9FAFB', color: 'var(--brand-muted)' }} aria-hidden="true">{i + 1}</span>
                        <input dir="auto" className={field} value={p} maxLength={40} aria-label={`${t('ads.point', 'Selling point')} ${i + 1}`}
                          onChange={(e) => setWords({ ...words, points: words.points.map((q, j) => (j === i ? e.target.value : q)) })} />
                      </div>
                    ))}
                  </div>
                )}
                {addLine || words.extra ? (
                  <label className="block text-xs font-semibold" style={{ color: 'var(--ink)' }}>
                    {t('ads.extraTitle', 'Your own line')}
                    <input dir="auto" className={`${field} mt-1 font-normal`} value={words.extra || ''} maxLength={70} autoFocus={addLine && !words.extra}
                      onChange={(e) => setWords({ ...words, extra: e.target.value })} placeholder={t('ads.extraHint', 'Anything you want to add, like "Open on Fridays"')} data-testid="ad-extra" />
                  </label>
                ) : (
                  <button type="button" onClick={() => setAddLine(true)} data-testid="ad-add-line"
                    className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg border-2 border-dashed px-3 py-2.5 text-sm font-semibold"
                    style={{ borderColor: '#167AB8', color: '#167AB8' }}>
                    <Plus size={15} aria-hidden="true" /> {t('ads.addLine', 'Add your own line')}
                  </button>
                )}
              </div>
            )}
            <div className="space-y-1.5">
              {design === 'question' && faqs.length > 0 && (
                <div className="flex items-center justify-between gap-2 text-xs" style={{ color: 'var(--brand-muted)' }}>
                  <span>{t('ads.questionNote', 'A question from your page, with your own answer')}</span>
                  {faqs.length > 1 && (
                    <button type="button" onClick={() => setFaqIdx((i) => i + 1)} className="font-semibold shrink-0" style={{ color: 'var(--brand-primary)' }} data-testid="ad-next-question">
                      {t('ads.anotherQuestion', 'Another question')}
                    </button>
                  )}
                </div>
              )}
              {design === 'review' && reviews.length > 0 && (
                <div className="flex items-center justify-between gap-2 text-xs" style={{ color: 'var(--brand-muted)' }} data-testid="ad-review-note">
                  <span>{t('ads.reviewBy', 'A review by {{name}}, in their own words', { name: reviews[reviewIdx % reviews.length].name || '?' })}</span>
                  {reviews.length > 1 && (
                    <button type="button" onClick={() => setReviewIdx((i) => i + 1)} className="font-semibold shrink-0" style={{ color: 'var(--brand-primary)' }} data-testid="ad-next-review">
                      {t('ads.anotherReview', 'Another review')}
                    </button>
                  )}
                </div>
              )}
            </div>
            <div className="space-y-1.5">
              <p className="text-xs font-semibold" style={{ color: 'var(--ink)' }}>{t('ads.language', 'Language of the ad')}</p>
              {chips(lang, setLang, [['en', 'English'], ['he', 'עברית']])}
            </div>
            {lineList(words?.people).length > 0 && (
              <div className="space-y-1.5" data-testid="ad-who">
                <p className="text-xs font-semibold" style={{ color: 'var(--ink)' }}>{t('ads.whoTitle', 'Who is this ad for?')}</p>
                <div className="flex flex-wrap gap-1.5">
                  {[['', t('ads.whoAll', 'Everyone')], ...lineList(words.people).map((x) => [x, x])].map(([k, label]) => (
                    <button key={k || 'all'} type="button" disabled={busy} aria-pressed={forWhom === k}
                      onClick={() => { setForWhom(k); write(null, k); }} className={`${chip(forWhom === k)} disabled:opacity-40`} style={chipStyle(forWhom === k)}
                      data-testid={`ad-who-${k ? 'p' : 'all'}`}>
                      {label}
                    </button>
                  ))}
                </div>
              </div>
            )}
            </div>
            {tab !== 'share' && (
              <button type="button" onClick={() => setTab('share')} className="w-full py-2.5 rounded-lg text-sm font-semibold" style={{ background: 'rgba(36,175,235,.33)', color: 'var(--ink)' }} data-testid="ad-to-share">
                {t('ads.toShare', 'Ready? Share or download it')}
              </button>
            )}
            <div className={tab === 'share' ? 'space-y-4' : 'hidden'} role="tabpanel" data-testid="ad-panel-share">
            <div className="space-y-1.5">
              <p className="text-xs font-semibold" style={{ color: 'var(--ink)' }}>{t('ads.shape', 'Where will you post it?')}</p>
              {chips(format, pickFormat, [
                ['square', t('ads.square', 'Square post')], ['feed', t('ads.feed', 'Facebook / Instagram')], ['story', t('ads.story', 'WhatsApp status / story')]])}
            </div>
            {words && (
              <label className="block text-xs font-semibold" style={{ color: 'var(--ink)' }}>
                {t('ads.captionLabel', 'Post text, for under the picture when you post')}
                <textarea dir="auto" className={`${field} mt-1 font-normal`} rows={4} value={words.caption} onChange={(e) => setWords({ ...words, caption: e.target.value })} data-testid="ad-caption" />
              </label>
            )}
            {/* One main action; the rest in three drop-downs, as Canva keeps sharing behind one button. */}
            <button type="button" onClick={shareStatus} disabled={!preview || busy || issues.length > 0}
              className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-3 rounded-lg text-sm font-semibold text-white disabled:opacity-60" style={{ background: '#000' }} data-testid="ad-status">
              <Share2 size={15} /> {t('ads.status', 'Share to WhatsApp Status')}
            </button>
            {(() => {
              const off = !preview || busy || issues.length > 0;
              const btn = 'inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-lg text-sm font-semibold border disabled:opacity-60';
              const btnStyle = { borderColor: 'var(--brand-border)', color: 'var(--ink)' };
              const item = 'w-full flex items-center gap-2 px-3 py-2.5 text-sm text-start hover:bg-[#F9FAFB] disabled:opacity-40';
              const dropdown = (k, label, icon, items) => (
                <div className="relative" data-ad-menu="">
                  <button type="button" onClick={() => setMenu((m) => (m === k ? '' : k))} aria-expanded={menu === k} className={`${btn} w-full`} style={btnStyle} data-testid={`ad-menu-${k}`}>
                    {icon} {label} <ChevronDown size={14} aria-hidden="true" />
                  </button>
                  {menu === k && (
                    <div role="menu" className="absolute z-30 mt-1 min-w-[200px] end-0 rounded-lg border bg-white shadow-lg py-1" style={{ borderColor: 'var(--brand-border)', color: 'var(--ink)' }}>
                      {items.filter(Boolean).map(([id, text, ic, run, disabled]) => (
                        <button key={id} type="button" role="menuitem" disabled={disabled} onClick={() => { setMenu(''); run(); }} className={item} data-testid={id}>
                          {ic} {text}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              );
              return (
                <div className="grid grid-cols-2 gap-2">
                  <button type="button" onClick={video ? sendVideo : makeVideo} disabled={off || videoPct !== null} className={btn} style={btnStyle} data-testid="ad-video">
                    {videoPct !== null ? <Loader2 className="animate-spin" size={15} /> : <Film size={15} />}
                    {videoPct !== null ? `${t('ads.videoBusy', 'Making your video')} ${videoPct}%`
                      : video ? (navigator.canShare ? t('ads.videoSend', 'Send the video') : t('ads.videoSave', 'Download the video')) : t('ads.videoMake', 'Make it move')}
                  </button>
                  {savedId ? dropdown('save', t('ads.save', 'Save'), <Save size={15} />, [
                    ['ad-save', t('ads.saveChanges', 'Save the changes'), <Save size={15} />, () => saveAd(), !preview || busy],
                    ['ad-save-new', t('ads.saveNew', 'Save as a new ad'), <Plus size={15} />, () => saveAd(false, true), !preview || busy],
                  ]) : (
                    <button type="button" onClick={() => saveAd()} disabled={!preview || busy} className={btn} style={btnStyle} data-testid="ad-save">
                      <Save size={15} /> {t('ads.save', 'Save')}
                    </button>
                  )}
                  {dropdown('download', t('ads.downloadMenu', 'Download'), <Download size={15} />, [
                    ['ad-share', t('ads.share', 'Post the picture'), navigator.canShare ? <Share2 size={15} /> : <Download size={15} />, sharePicture, off],
                    ['ad-all-shapes', t('ads.allShapes', 'All three shapes'), <Layers size={15} />, allShapes, off],
                    ['ad-copy', t('ads.copy', 'Copy the post text'), <Copy size={15} />, copyText, !words],
                  ])}
                  {design !== 'native' && dropdown('print', t('ads.printTitle', 'Print'), <Printer size={15} />,
                    [['flyer', t('ads.printFlyer', 'A4 flyer')], ['table', t('ads.printTable', 'Table card')],
                      ['cards', t('ads.printCards', 'Business cards')], ['sticker', t('ads.printSticker', 'Window sticker')]]
                      .map(([k, label]) => [`ad-print-${k}`, label, null, () => printIt(k), off]))}
                </div>
              );
            })()}
            {targetType === 'business' && (
              <a href={adLibraryUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-xs font-semibold"
                style={{ color: 'var(--brand-primary)' }} data-testid="ad-library-link">
                <ExternalLink size={12} /> {t('ads.adLibrary', 'See real ads others in your field are running')}
              </a>
            )}
            {visits.length > 0 && (
              <div className="text-xs rounded-lg p-2.5" style={{ background: '#F9FAFB', color: 'var(--ink)' }} data-testid="ad-visits">
                <p className="flex justify-between gap-2 font-semibold mb-1">
                  <span>{t('ads.visitsTitle', 'Visits from your ads so far')}</span>
                  <span className="font-normal" style={{ color: 'var(--brand-muted)' }}>{t('ads.visitsWeekAll', 'this week · in all')}</span>
                </p>
                {visits.slice(0, 4).map(([k, n]) => (
                  <p key={k} className="flex justify-between gap-2"><span>{designName(k)}</span><span className="font-semibold">{weekCounts[k] || 0} · {n}</span></p>
                ))}
              </div>
            )}
            <p className="text-[11px] text-gray-600">{t('ads.hint', 'The link on the ad is your own short link, so you can see how many people opened it under "Share & QR code".')}</p>
            </div>
          </div>
        </div>
        <div className="hidden"><QRCodeCanvas ref={qrRef} value={qrUrl} size={380} marginSize={2} level="M" fgColor={INK} /></div>
      </div>
  );
  // On the Advertising page the whole maker sits on the page itself (Tzvi, 5 Nov 2026).
  if (inline) return <div data-testid="ad-maker">{panel}</div>;
  return createPortal(
    <div className="fixed inset-0 z-[60] bg-black/50 flex items-end sm:items-center justify-center" role="dialog" aria-modal="true"
      aria-label={t('ads.title', 'Make an ad')} onClick={onClose} data-testid="ad-maker">
      {panel}
    </div>,
    document.body,
  );
}
