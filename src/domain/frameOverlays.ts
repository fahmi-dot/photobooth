import type { FrameOverlayId } from './types';

export type FrameOverlayMeta = {
  id: FrameOverlayId;
  label: string;
  description: string;
};

export const FRAME_OVERLAYS: FrameOverlayMeta[] = [
  { id: 'none', label: 'Tanpa Overlay', description: 'Foto bersih tanpa komponen menimpa' },
  { id: 'filmstrip', label: 'Rol Film 35mm', description: 'Lubang sproket & kode rol film di tepi foto' },
  { id: 'tape', label: 'Washi Tape', description: 'Selotip motif menempel di sudut foto' },
  { id: 'stamp', label: 'Cap Perangko', description: 'Tepi perangko & stempel pos di atas foto' },
  { id: 'magazine', label: 'Cover Majalah', description: 'Judul editorial, badge & barcode di atas foto' },
  { id: 'viewfinder', label: 'Lensa REC', description: 'Reticle kamera, ● REC & info ISO di foto' },
  { id: 'floral', label: 'Garland Bunga', description: 'Rangkaian bunga & daun di sudut foto' },
  { id: 'kawaii', label: 'Pita Kawaii', description: 'Pita manis, hati & kilau di sudut foto' },
  { id: 'arcade', label: 'Retro Arcade', description: 'Bingkai piksel, skor & hati game retro' },
  { id: 'collage', label: 'Klip & Pin', description: 'Klip kertas, pin & catatan menimpa foto' },
];

export type OverlayDrawOptions = {
  slotIndex?: number;
  roundedCorners?: boolean;
  accentColor?: string;
};

function drawMiniHeart(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number, color: string) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, r * 0.85);
  ctx.bezierCurveTo(-r * 1.1, r * 0.15, -r * 1.15, -r * 0.8, -r * 0.45, -r * 0.8);
  ctx.bezierCurveTo(-r * 0.15, -r * 0.8, 0, -r * 0.5, 0, -r * 0.4);
  ctx.bezierCurveTo(0, -r * 0.5, r * 0.15, -r * 0.8, r * 0.45, -r * 0.8);
  ctx.bezierCurveTo(r * 1.15, -r * 0.8, r * 1.1, r * 0.15, 0, r * 0.85);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawSparkle(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number, fill: string, stroke?: string) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.moveTo(0, -r);
  ctx.quadraticCurveTo(r * 0.16, -r * 0.16, r, 0);
  ctx.quadraticCurveTo(r * 0.16, r * 0.16, 0, r);
  ctx.quadraticCurveTo(-r * 0.16, r * 0.16, -r, 0);
  ctx.quadraticCurveTo(-r * 0.16, -r * 0.16, 0, -r);
  ctx.closePath();
  ctx.fill();
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = Math.max(1.5, r * 0.12);
    ctx.stroke();
  }
  ctx.restore();
}

function drawBlossom(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  petalColor: string,
  centerColor: string,
) {
  ctx.save();
  ctx.translate(cx, cy);
  for (let i = 0; i < 5; i++) {
    const a = (i * Math.PI * 2) / 5;
    ctx.beginPath();
    ctx.arc(Math.cos(a) * radius * 0.55, Math.sin(a) * radius * 0.55, radius * 0.48, 0, Math.PI * 2);
    ctx.fillStyle = petalColor;
    ctx.fill();
    ctx.strokeStyle = 'rgba(131, 24, 67, 0.32)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.arc(0, 0, radius * 0.36, 0, Math.PI * 2);
  ctx.fillStyle = centerColor;
  ctx.fill();
  ctx.restore();
}

function drawLeaf(ctx: CanvasRenderingContext2D, cx: number, cy: number, len: number, angleRad: number, color: string) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(angleRad);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(len * 0.5, -len * 0.38, len, 0);
  ctx.quadraticCurveTo(len * 0.5, len * 0.38, 0, 0);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawWashiTape(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  length: number,
  thickness: number,
  angleRad: number,
  baseColor: string,
  stripeColor: string,
) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(angleRad);

  const hw = length / 2;
  const hh = thickness / 2;

  ctx.shadowColor = 'rgba(15, 23, 42, 0.16)';
  ctx.shadowBlur = 8;
  ctx.shadowOffsetY = 3;

  // Jagged tape path
  ctx.beginPath();
  ctx.moveTo(-hw, -hh);
  ctx.lineTo(hw, -hh);
  for (let y = -hh; y <= hh; y += thickness / 4) {
    ctx.lineTo(hw + (Math.round(y) % 2 === 0 ? 3 : -2), y);
  }
  ctx.lineTo(hw, hh);
  ctx.lineTo(-hw, hh);
  for (let y = hh; y >= -hh; y -= thickness / 4) {
    ctx.lineTo(-hw + (Math.round(y) % 2 === 0 ? -3 : 2), y);
  }
  ctx.closePath();

  ctx.fillStyle = baseColor;
  ctx.fill();
  ctx.shadowColor = 'transparent';

  // Diagonal pattern inside tape
  ctx.save();
  ctx.clip();
  ctx.strokeStyle = stripeColor;
  ctx.lineWidth = 4;
  for (let x = -hw - thickness; x < hw + thickness; x += 14) {
    ctx.beginPath();
    ctx.moveTo(x, -hh);
    ctx.lineTo(x + thickness, hh);
    ctx.stroke();
  }
  ctx.restore();

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.45)';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.restore();
}

/**
 * Draws a foreground frame component overlapping on top of a photo slot.
 */
export function drawFrameOverlay(
  ctx: CanvasRenderingContext2D,
  overlay: FrameOverlayId,
  x: number,
  y: number,
  w: number,
  h: number,
  options: OverlayDrawOptions = {},
): void {
  if (!overlay || overlay === 'none') return;

  const slotIndex = options.slotIndex ?? 0;
  const u = Math.min(w, h) / 500; // responsive unit relative to photo size

  ctx.save();

  switch (overlay) {
    case 'filmstrip': {
      const railW = Math.round(w * 0.085);
      ctx.fillStyle = 'rgba(15, 17, 21, 0.92)';
      ctx.fillRect(x, y, railW, h);
      ctx.fillRect(x + w - railW, y, railW, h);

      // Sprocket holes
      const holeW = railW * 0.52;
      const holeH = holeW * 1.28;
      const step = holeH * 1.85;
      ctx.fillStyle = '#F8FAFC';
      for (let py = y + 18 * u; py < y + h - holeH - 12 * u; py += step) {
        ctx.beginPath();
        ctx.roundRect(x + (railW - holeW) / 2, py, holeW, holeH, 4 * u);
        ctx.fill();

        ctx.beginPath();
        ctx.roundRect(x + w - railW + (railW - holeW) / 2, py, holeW, holeH, 4 * u);
        ctx.fill();
      }

      // Film edge markings
      ctx.fillStyle = '#F59E0B';
      ctx.font = `700 ${Math.round(11 * u)}px ui-monospace, SFMono-Regular, monospace`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      ctx.save();
      ctx.translate(x + railW * 0.5, y + h * 0.5);
      ctx.rotate(-Math.PI / 2);
      ctx.fillText(`PORTRA 400  •  ${String(slotIndex + 1).padStart(2, '0')}A`, 0, 0);
      ctx.restore();

      ctx.save();
      ctx.translate(x + w - railW * 0.5, y + h * 0.5);
      ctx.rotate(Math.PI / 2);
      ctx.fillText(`SAFETY FILM  •  ${String(slotIndex + 1).padStart(2, '0')}`, 0, 0);
      ctx.restore();
      break;
    }

    case 'tape': {
      const tapeLen = 118 * u;
      const tapeThick = 30 * u;
      drawWashiTape(
        ctx,
        x + 28 * u,
        y + 18 * u,
        tapeLen,
        tapeThick,
        -0.58,
        'rgba(253, 224, 71, 0.88)',
        'rgba(245, 158, 11, 0.38)',
      );
      drawWashiTape(
        ctx,
        x + w - 28 * u,
        y + 18 * u,
        tapeLen,
        tapeThick,
        0.55,
        'rgba(244, 114, 182, 0.85)',
        'rgba(255, 255, 255, 0.42)',
      );
      drawWashiTape(
        ctx,
        x + w - 26 * u,
        y + h - 18 * u,
        tapeLen * 0.85,
        tapeThick * 0.9,
        -0.52,
        'rgba(103, 232, 249, 0.86)',
        'rgba(14, 165, 233, 0.35)',
      );
      break;
    }

    case 'stamp': {
      // Perforated inner white stamp border overlapping photo perimeter
      const inset = 10 * u;
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.94)';
      ctx.lineWidth = 8 * u;
      ctx.strokeRect(x + inset * 0.5, y + inset * 0.5, w - inset, h - inset);

      ctx.fillStyle = 'rgba(255, 255, 255, 0.94)';
      const toothStep = 22 * u;
      for (let px = x + toothStep / 2; px < x + w; px += toothStep) {
        ctx.beginPath();
        ctx.arc(px, y + inset * 0.9, 5.5 * u, 0, Math.PI * 2);
        ctx.arc(px, y + h - inset * 0.9, 5.5 * u, 0, Math.PI * 2);
        ctx.fill();
      }
      for (let py = y + toothStep / 2; py < y + h; py += toothStep) {
        ctx.beginPath();
        ctx.arc(x + inset * 0.9, py, 5.5 * u, 0, Math.PI * 2);
        ctx.arc(x + w - inset * 0.9, py, 5.5 * u, 0, Math.PI * 2);
        ctx.fill();
      }

      // Postal cancellation ink stamp overlapping bottom-right corner
      const scx = x + w - 68 * u;
      const scy = y + h - 62 * u;
      ctx.save();
      ctx.translate(scx, scy);
      ctx.rotate(-0.24);
      ctx.strokeStyle = 'rgba(190, 18, 60, 0.78)';
      ctx.fillStyle = 'rgba(190, 18, 60, 0.78)';
      ctx.lineWidth = 2.5 * u;
      ctx.beginPath();
      ctx.arc(0, 0, 40 * u, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 0, 29 * u, 0, Math.PI * 2);
      ctx.stroke();

      ctx.font = `800 ${Math.round(9 * u)}px system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('CEKREK', 0, -9 * u);
      ctx.fillText('★ 2026 ★', 0, 10 * u);

      // Wavy cancel lines
      ctx.lineWidth = 2 * u;
      for (let i = -1; i <= 1; i++) {
        ctx.beginPath();
        ctx.moveTo(-64 * u, i * 8 * u);
        ctx.quadraticCurveTo(-50 * u, i * 8 * u - 5 * u, -38 * u, i * 8 * u);
        ctx.stroke();
      }
      ctx.restore();
      break;
    }

    case 'magazine': {
      // Subtle top gradient scrim so editorial title pops over any photo
      const grad = ctx.createLinearGradient(x, y, x, y + 110 * u);
      grad.addColorStop(0, 'rgba(15, 23, 42, 0.58)');
      grad.addColorStop(1, 'rgba(15, 23, 42, 0)');
      ctx.fillStyle = grad;
      ctx.fillRect(x, y, w, 110 * u);

      // Editorial Masthead
      ctx.fillStyle = '#FFFFFF';
      ctx.font = `900 ${Math.round(52 * u)}px Georgia, "Times New Roman", serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillText('STUDIO', x + w / 2, y + 14 * u);

      // Thin rule + subheadline
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.75)';
      ctx.lineWidth = 1.5 * u;
      ctx.beginPath();
      ctx.moveTo(x + 24 * u, y + 72 * u);
      ctx.lineTo(x + w - 24 * u, y + 72 * u);
      ctx.stroke();

      ctx.font = `700 ${Math.round(12 * u)}px system-ui, sans-serif`;
      ctx.textAlign = 'left';
      ctx.fillText(`EDISI #0${slotIndex + 1}`, x + 24 * u, y + 78 * u);
      ctx.textAlign = 'right';
      ctx.fillText('SPECIAL EDITION', x + w - 24 * u, y + 78 * u);

      // Bottom-left cover pill
      ctx.fillStyle = '#EF476F';
      ctx.beginPath();
      ctx.roundRect(x + 20 * u, y + h - 48 * u, 134 * u, 28 * u, 6 * u);
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.font = `800 ${Math.round(12 * u)}px system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('COVER STAR ★', x + 87 * u, y + h - 34 * u);

      // Bottom-right barcode card
      const bx = x + w - 84 * u;
      const by = y + h - 54 * u;
      ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
      ctx.fillRect(bx, by, 64 * u, 36 * u);
      ctx.fillStyle = '#0F172A';
      const bars = [2, 4, 1, 3, 2, 1, 4, 2, 1, 3, 2, 3];
      let curX = bx + 6 * u;
      for (let i = 0; i < bars.length; i++) {
        const bw = bars[i] * 1.4 * u;
        if (i % 2 === 0) {
          ctx.fillRect(curX, by + 5 * u, bw, 22 * u);
        }
        curX += bw + 1.8 * u;
      }
      break;
    }

    case 'viewfinder': {
      const m = 22 * u;
      const arm = 34 * u;
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.9)';
      ctx.lineWidth = 3.5 * u;

      // 4 corner L-brackets
      const corners: [number, number, number, number][] = [
        [x + m, y + m, 1, 1],
        [x + w - m, y + m, -1, 1],
        [x + m, y + h - m, 1, -1],
        [x + w - m, y + h - m, -1, -1],
      ];
      corners.forEach(([cx, cy, sx, sy]) => {
        ctx.beginPath();
        ctx.moveTo(cx + sx * arm, cy);
        ctx.lineTo(cx, cy);
        ctx.lineTo(cx, cy + sy * arm);
        ctx.stroke();
      });

      // Center focus reticle
      const midX = x + w / 2;
      const midY = y + h / 2;
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
      ctx.lineWidth = 2 * u;
      ctx.beginPath();
      ctx.moveTo(midX - 16 * u, midY);
      ctx.lineTo(midX - 6 * u, midY);
      ctx.moveTo(midX + 6 * u, midY);
      ctx.lineTo(midX + 16 * u, midY);
      ctx.moveTo(midX, midY - 16 * u);
      ctx.lineTo(midX, midY - 6 * u);
      ctx.moveTo(midX, midY + 6 * u);
      ctx.lineTo(midX, midY + 16 * u);
      ctx.stroke();

      // Top-left REC pill
      ctx.fillStyle = 'rgba(15, 23, 42, 0.6)';
      ctx.beginPath();
      ctx.roundRect(x + m + 8 * u, y + m + 8 * u, 68 * u, 24 * u, 999);
      ctx.fill();

      ctx.fillStyle = '#EF4444';
      ctx.beginPath();
      ctx.arc(x + m + 22 * u, y + m + 20 * u, 5.5 * u, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#FFFFFF';
      ctx.font = `800 ${Math.round(12 * u)}px ui-monospace, SFMono-Regular, monospace`;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText('REC', x + m + 33 * u, y + m + 20 * u);

      // Top-right battery icon
      const batX = x + w - m - 44 * u;
      const batY = y + m + 12 * u;
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 2 * u;
      ctx.strokeRect(batX, batY, 30 * u, 16 * u);
      ctx.fillStyle = '#22C55E';
      ctx.fillRect(batX + 3 * u, batY + 3 * u, 20 * u, 10 * u);
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(batX + 30 * u, batY + 4 * u, 3 * u, 8 * u);

      // Bottom camera telemetry
      ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
      ctx.font = `700 ${Math.round(12 * u)}px ui-monospace, SFMono-Regular, monospace`;
      ctx.textAlign = 'center';
      ctx.fillText('AF-C   ISO 400   1/125s   F1.8', midX, y + h - m - 14 * u);
      break;
    }

    case 'floral': {
      // Top-right flower cluster overlapping edge
      drawLeaf(ctx, x + w - 58 * u, y + 18 * u, 42 * u, 2.5, '#4ADE80');
      drawLeaf(ctx, x + w - 22 * u, y + 62 * u, 40 * u, 1.2, '#22C55E');
      drawLeaf(ctx, x + w - 82 * u, y + 12 * u, 34 * u, 3.0, '#16A34A');
      drawBlossom(ctx, x + w - 24 * u, y + 26 * u, 26 * u, '#FDA4AF', '#FACC15');
      drawBlossom(ctx, x + w - 64 * u, y + 20 * u, 19 * u, '#FDE047', '#F97316');
      drawBlossom(ctx, x + w - 20 * u, y + 66 * u, 18 * u, '#C4B5FD', '#FEF08A');

      // Bottom-left flower cluster overlapping edge
      drawLeaf(ctx, x + 56 * u, y + h - 18 * u, 42 * u, -0.5, '#4ADE80');
      drawLeaf(ctx, x + 20 * u, y + h - 62 * u, 40 * u, -1.9, '#22C55E');
      drawBlossom(ctx, x + 26 * u, y + h - 24 * u, 26 * u, '#F9A8D4', '#FACC15');
      drawBlossom(ctx, x + 66 * u, y + h - 18 * u, 18 * u, '#93C5FD', '#FEF08A');
      drawBlossom(ctx, x + 18 * u, y + h - 64 * u, 18 * u, '#FDBA74', '#FDE047');
      break;
    }

    case 'kawaii': {
      // Top-left bow + sparkles
      ctx.save();
      ctx.translate(x + 34 * u, y + 24 * u);
      ctx.rotate(-0.32);
      ctx.fillStyle = '#F472B6';
      ctx.strokeStyle = '#9D174D';
      ctx.lineWidth = 2.5 * u;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.bezierCurveTo(-24 * u, -20 * u, -28 * u, 12 * u, 0, 4 * u);
      ctx.bezierCurveTo(28 * u, 12 * u, 24 * u, -20 * u, 0, 0);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 2 * u, 5.5 * u, 0, Math.PI * 2);
      ctx.fillStyle = '#FBCFE8';
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      // Bottom-right bow
      ctx.save();
      ctx.translate(x + w - 34 * u, y + h - 24 * u);
      ctx.rotate(-0.28);
      ctx.fillStyle = '#F472B6';
      ctx.strokeStyle = '#9D174D';
      ctx.lineWidth = 2.5 * u;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.bezierCurveTo(-22 * u, -18 * u, -26 * u, 11 * u, 0, 4 * u);
      ctx.bezierCurveTo(26 * u, 11 * u, 22 * u, -18 * u, 0, 0);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 2 * u, 5 * u, 0, Math.PI * 2);
      ctx.fillStyle = '#FBCFE8';
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      // Sparkles & hearts overlapping corners
      drawSparkle(ctx, x + w - 28 * u, y + 30 * u, 18 * u, '#FDE047', '#CA8A04');
      drawSparkle(ctx, x + w - 54 * u, y + 50 * u, 10 * u, '#FEF08A', '#CA8A04');
      drawMiniHeart(ctx, x + 28 * u, y + h - 28 * u, 14 * u, '#FB7185');
      drawMiniHeart(ctx, x + 52 * u, y + h - 42 * u, 9 * u, '#F43F5E');
      break;
    }

    case 'arcade': {
      const px = Math.max(5, Math.round(7 * u));
      ctx.fillStyle = '#22D3EE';
      // Pixel step corners
      const drawPixelCorner = (cx: number, cy: number, dx: number, dy: number) => {
        for (let i = 0; i < 4; i++) {
          ctx.fillRect(cx + dx * i * px, cy, px, px);
          ctx.fillRect(cx, cy + dy * i * px, px, px);
        }
      };
      drawPixelCorner(x + 8 * u, y + 8 * u, 1, 1);
      drawPixelCorner(x + w - 8 * u - px, y + 8 * u, -1, 1);
      drawPixelCorner(x + 8 * u, y + h - 8 * u - px, 1, -1);
      drawPixelCorner(x + w - 8 * u - px, y + h - 8 * u - px, -1, -1);

      // Top-left PLAYER 1 badge
      ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
      ctx.fillRect(x + 18 * u, y + 18 * u, 108 * u, 28 * u);
      ctx.strokeStyle = '#22D3EE';
      ctx.lineWidth = 2 * u;
      ctx.strokeRect(x + 18 * u, y + 18 * u, 108 * u, 28 * u);
      ctx.fillStyle = '#FACC15';
      ctx.font = `800 ${Math.round(13 * u)}px ui-monospace, SFMono-Regular, monospace`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`1UP • #${slotIndex + 1}`, x + 72 * u, y + 32 * u);

      // Bottom-right hearts & score
      drawMiniHeart(ctx, x + w - 102 * u, y + h - 30 * u, 10 * u, '#F43F5E');
      drawMiniHeart(ctx, x + w - 78 * u, y + h - 30 * u, 10 * u, '#F43F5E');
      drawMiniHeart(ctx, x + w - 54 * u, y + h - 30 * u, 10 * u, '#F43F5E');

      ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
      ctx.fillRect(x + w - 120 * u, y + h - 66 * u, 100 * u, 24 * u);
      ctx.fillStyle = '#4ADE80';
      ctx.font = `800 ${Math.round(12 * u)}px ui-monospace, SFMono-Regular, monospace`;
      ctx.fillText('9999 PTS', x + w - 70 * u, y + h - 54 * u);
      break;
    }

    case 'collage': {
      // Metallic paperclip gripping top edge & overlapping onto photo
      ctx.save();
      ctx.translate(x + w * 0.22, y + 6 * u);
      ctx.rotate(-0.1);
      ctx.strokeStyle = '#94A3B8';
      ctx.lineWidth = 4.5 * u;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.roundRect(-11 * u, -18 * u, 22 * u, 54 * u, 11 * u);
      ctx.stroke();
      ctx.strokeStyle = '#E2E8F0';
      ctx.lineWidth = 2 * u;
      ctx.beginPath();
      ctx.roundRect(-6 * u, -10 * u, 12 * u, 38 * u, 6 * u);
      ctx.stroke();
      ctx.restore();

      // Push pin top-right overlapping corner
      ctx.save();
      ctx.translate(x + w - 34 * u, y + 20 * u);
      ctx.shadowColor = 'rgba(15, 23, 42, 0.25)';
      ctx.shadowBlur = 6;
      ctx.shadowOffsetY = 3;
      ctx.fillStyle = '#EF4444';
      ctx.beginPath();
      ctx.arc(0, 0, 14 * u, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowColor = 'transparent';
      ctx.fillStyle = '#FCA5A5';
      ctx.beginPath();
      ctx.arc(-4 * u, -4 * u, 5 * u, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Rotated mini sticky label overlapping bottom-left
      ctx.save();
      ctx.translate(x + 76 * u, y + h - 22 * u);
      ctx.rotate(-0.06);
      ctx.shadowColor = 'rgba(15, 23, 42, 0.18)';
      ctx.shadowBlur = 8;
      ctx.shadowOffsetY = 3;
      ctx.fillStyle = '#FEF08A';
      ctx.fillRect(-58 * u, -16 * u, 116 * u, 32 * u);
      ctx.shadowColor = 'transparent';
      ctx.strokeStyle = '#EAB308';
      ctx.lineWidth = 1.5 * u;
      ctx.strokeRect(-58 * u, -16 * u, 116 * u, 32 * u);
      ctx.fillStyle = '#713F12';
      ctx.font = `700 ${Math.round(13 * u)}px system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`SNAP #0${slotIndex + 1} ★`, 0, 0);
      ctx.restore();
      break;
    }
  }

  ctx.restore();
}
