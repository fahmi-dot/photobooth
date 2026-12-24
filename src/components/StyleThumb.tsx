import React, { useEffect, useRef } from 'react';
import { getStyle, loadStyleArt } from '../domain/styles';
import { drawShapedPhoto } from '../domain/photoShapes';

const W = 360;
const H = 540;

/** Mini strip preview of a style: its background, 3 blank photo cells, its decorations. */
export const StyleThumb: React.FC<{ id: string }> = ({ id }) => {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const ctx = ref.current?.getContext('2d');
    if (!ctx) return; // no canvas (tests): the label alone still identifies the style
    let live = true;
    void loadStyleArt(id).then(() => live && draw(ctx));
    return () => {
      live = false;
    };
  }, [id]);

  const draw = (ctx: CanvasRenderingContext2D) => {
    const st = getStyle(id);
    ctx.clearRect(0, 0, W, H);
    ctx.save();
    st.background(ctx, W, H);
    ctx.restore();
    for (let i = 0; i < 3; i++) {
      const r = { x: 26, y: 26 + i * 150, w: W - 52, h: 136 };
      drawShapedPhoto(ctx, (c) => {
        c.fillStyle = '#B9B4AA';
        c.fillRect(r.x, r.y, r.w, r.h);
      }, r, st.photo, i, Math.min(st.photoRadius, 8));
    }
    ctx.save();
    st.decorate(ctx, W, H);
    ctx.restore();
  };
  return <canvas ref={ref} className="style-thumb" width={W} height={H} aria-hidden="true" />;
};
