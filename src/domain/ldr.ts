import type { PeerOptions } from 'peerjs';
import type { Action } from './session';
import type { PhotoSlot } from './types';

export const PEER_PREFIX = 'pbooth-ldr-';

export const PEER_CONFIG: PeerOptions = {
  config: {
    iceServers: [{ urls: 'stun:stun.l.google.com:19302' }],
  },
};

export const LDR_GAP_MS = 1200;

const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export function genRoomCode(): string {
  return Array.from({ length: 6 }, () => CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)]).join('');
}

export function normalizeRoomCode(raw: string): string {
  return raw.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
}

export type LdrMessage =
  | { type: 'start'; shots: 2 | 3 | 4; countdownSeconds: 3 | 5; merge?: boolean }
  | { type: 'shot'; index: number; data: ArrayBuffer; width?: number; height?: number }
  | { type: 'hostShot'; index: number; data: ArrayBuffer; width?: number; height?: number }
  | { type: 'result'; data: ArrayBuffer };

/** What a guest dispatches on the host's result: merged frames (Together) or both shot sets (classic). */
export function guestResultAction(
  merge: boolean,
  own: PhotoSlot[],
  fromHost: Array<PhotoSlot | null>,
  expected: number,
): Action | null {
  if (expected <= 0 || fromHost.filter(Boolean).length !== expected) return null;
  const host = fromHost as PhotoSlot[];
  if (merge) return { type: 'togetherComplete', merged: host };
  if (own.length !== expected) return null;
  return { type: 'ldrComplete', mine: host, theirs: own };
}

export function mapPeerError(errType?: string): string {
  switch (errType) {
    case 'peer-unavailable':
      return 'Room tidak ditemukan. Periksa kembali kode room.';
    case 'network':
    case 'server-error':
    case 'socket-error':
    case 'socket-closed':
      return 'Koneksi ke server PeerJS bermasalah. Periksa internet lalu coba lagi.';
    case 'browser-incompatible':
      return 'Browser ini tidak mendukung koneksi WebRTC/PeerJS.';
    default:
      return errType ? `Terjadi kesalahan koneksi (${errType}).` : 'Terjadi masalah koneksi.';
  }
}
