import React from 'react';
import { stickerUrl } from '../domain/stickers';
import type { StickerColor, StickerId } from '../domain/types';

export const StickerImage: React.FC<{ id: StickerId; color: StickerColor }> = ({ id, color }) => (
  <img src={stickerUrl(id, color)} alt="" aria-hidden="true" draggable={false} />
);
