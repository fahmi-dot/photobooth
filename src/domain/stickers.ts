import type { StickerId } from './types';

export type StickerMeta = {
  id: StickerId;
  label: string;
};

export const STICKERS: StickerMeta[] = [
  { id: 'sparkle', label: 'Kilau' },
  { id: 'heart', label: 'Hati' },
  { id: 'crown', label: 'Mahkota' },
  { id: 'glasses', label: 'Kacamata' },
  { id: 'party', label: 'Pesta' },
  { id: 'star', label: 'Bintang' },
  { id: 'ribbon', label: 'Pita' },
  { id: 'flower', label: 'Bunga' },
  { id: 'cekrek', label: 'Cekrek!' },
];

function drawStarPolygon(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  spikes: number,
  outerR: number,
  innerR: number,
) {
  let rot = (Math.PI / 2) * 3;
  const step = Math.PI / spikes;
  ctx.beginPath();
  ctx.moveTo(cx, cy - outerR);
  for (let i = 0; i < spikes; i++) {
    ctx.lineTo(cx + Math.cos(rot) * outerR, cy + Math.sin(rot) * outerR);
    rot += step;
    ctx.lineTo(cx + Math.cos(rot) * innerR, cy + Math.sin(rot) * innerR);
    rot += step;
  }
  ctx.closePath();
}

function drawFourPointSparkle(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(cx, cy - r);
  ctx.quadraticCurveTo(cx + r * 0.15, cy - r * 0.15, cx + r, cy);
  ctx.quadraticCurveTo(cx + r * 0.15, cy + r * 0.15, cx, cy + r);
  ctx.quadraticCurveTo(cx - r * 0.15, cy + r * 0.15, cx - r, cy);
  ctx.quadraticCurveTo(cx - r * 0.15, cy - r * 0.15, cx, cy - r);
  ctx.closePath();
}

/**
 * Draws a crisp vector sticker centered at (cx, cy) on a 2D canvas.
 */
export function drawSticker(
  ctx: CanvasRenderingContext2D,
  stickerId: StickerId,
  cx: number,
  cy: number,
  baseSize: number,
  scale = 1,
  rotationDeg = 0,
): void {
  const s = baseSize * scale;
  const u = s / 100; // maps 0..100 coordinates centered at (0,0) -> (-50..50)

  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate((rotationDeg * Math.PI) / 180);
  ctx.scale(u, u);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  switch (stickerId) {
    case 'sparkle': {
      ctx.fillStyle = '#FACC15';
      ctx.strokeStyle = '#B45309';
      ctx.lineWidth = 3;
      drawFourPointSparkle(ctx, -6, -4, 34);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#FDE047';
      drawFourPointSparkle(ctx, 26, -24, 16);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#FEF08A';
      drawFourPointSparkle(ctx, 24, 24, 13);
      ctx.fill();
      break;
    }

    case 'heart': {
      ctx.fillStyle = '#F43F5E';
      ctx.strokeStyle = '#9F1239';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(0, 34);
      ctx.bezierCurveTo(-44, 6, -46, -32, -18, -32);
      ctx.bezierCurveTo(-6, -32, 0, -20, 0, -16);
      ctx.bezierCurveTo(0, -20, 6, -32, 18, -32);
      ctx.bezierCurveTo(46, -32, 44, 6, 0, 34);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = 'rgba(255,255,255,0.45)';
      ctx.beginPath();
      ctx.ellipse(-18, -14, 7, 11, -0.5, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'crown': {
      ctx.fillStyle = '#FBBF24';
      ctx.strokeStyle = '#92400E';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(-36, 22);
      ctx.lineTo(-40, -16);
      ctx.lineTo(-18, 4);
      ctx.lineTo(0, -28);
      ctx.lineTo(18, 4);
      ctx.lineTo(40, -16);
      ctx.lineTo(36, 22);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#F59E0B';
      ctx.fillRect(-34, 22, 68, 10);
      ctx.strokeRect(-34, 22, 68, 10);

      // Gems
      const gems: [number, number, string][] = [
        [-40, -18, '#EF4444'],
        [0, -30, '#3B82F6'],
        [40, -18, '#10B981'],
      ];
      gems.forEach(([gx, gy, color]) => {
        ctx.beginPath();
        ctx.arc(gx, gy, 5.5, 0, Math.PI * 2);
        ctx.fillStyle = color;
        ctx.fill();
        ctx.stroke();
      });
      break;
    }

    case 'glasses': {
      ctx.fillStyle = '#17202A';
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 3.5;

      // Left lens
      ctx.beginPath();
      ctx.roundRect(-44, -14, 38, 26, 7);
      ctx.fill();
      ctx.stroke();

      // Right lens
      ctx.beginPath();
      ctx.roundRect(6, -14, 38, 26, 7);
      ctx.fill();
      ctx.stroke();

      // Bridge
      ctx.strokeStyle = '#17202A';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(-6, -4);
      ctx.lineTo(6, -4);
      ctx.stroke();

      // Glint
      ctx.strokeStyle = 'rgba(255,255,255,0.65)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-36, -6);
      ctx.lineTo(-26, 4);
      ctx.moveTo(14, -6);
      ctx.lineTo(24, 4);
      ctx.stroke();
      break;
    }

    case 'party': {
      // Cone hat
      ctx.fillStyle = '#8B5CF6';
      ctx.strokeStyle = '#4C1D95';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(0, -38);
      ctx.lineTo(30, 26);
      ctx.lineTo(-30, 26);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Stripes
      ctx.strokeStyle = '#FDE047';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(-14, -6);
      ctx.lineTo(14, -6);
      ctx.moveTo(-22, 12);
      ctx.lineTo(22, 12);
      ctx.stroke();

      // Pompom
      ctx.fillStyle = '#EC4899';
      ctx.strokeStyle = '#831843';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, -38, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      break;
    }

    case 'star': {
      ctx.fillStyle = '#F59E0B';
      ctx.strokeStyle = '#78350F';
      ctx.lineWidth = 4;
      drawStarPolygon(ctx, 0, 0, 5, 38, 17);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#FDE047';
      drawStarPolygon(ctx, 0, 0, 5, 22, 10);
      ctx.fill();
      break;
    }

    case 'ribbon': {
      ctx.fillStyle = '#EC4899';
      ctx.strokeStyle = '#831843';
      ctx.lineWidth = 3.5;

      // Left loop
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.bezierCurveTo(-36, -32, -44, 18, 0, 6);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Right loop
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.bezierCurveTo(36, -32, 44, 18, 0, 6);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Tails
      ctx.beginPath();
      ctx.moveTo(-4, 6);
      ctx.lineTo(-22, 34);
      ctx.lineTo(-8, 28);
      ctx.lineTo(0, 8);
      ctx.lineTo(8, 28);
      ctx.lineTo(22, 34);
      ctx.lineTo(4, 6);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Knot
      ctx.fillStyle = '#F472B6';
      ctx.beginPath();
      ctx.arc(0, 3, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      break;
    }

    case 'flower': {
      ctx.fillStyle = '#FB7185';
      ctx.strokeStyle = '#9F1239';
      ctx.lineWidth = 3;
      for (let i = 0; i < 6; i++) {
        const angle = (i * Math.PI) / 3;
        const px = Math.cos(angle) * 20;
        const py = Math.sin(angle) * 20;
        ctx.beginPath();
        ctx.arc(px, py, 14, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      ctx.fillStyle = '#FACC15';
      ctx.strokeStyle = '#B45309';
      ctx.beginPath();
      ctx.arc(0, 0, 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      break;
    }

    case 'cekrek': {
      ctx.fillStyle = '#6D28D9';
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.roundRect(-46, -24, 92, 42, 16);
      ctx.fill();
      ctx.stroke();

      // Speech tail
      ctx.beginPath();
      ctx.moveTo(-16, 18);
      ctx.lineTo(-26, 32);
      ctx.lineTo(-4, 18);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#FFFFFF';
      ctx.font = '800 18px system-ui, -apple-system, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('CEKREK!', 0, -2);
      break;
    }
  }

  ctx.restore();
}
