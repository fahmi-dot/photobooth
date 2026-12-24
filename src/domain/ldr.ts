import type { PeerOptions } from 'peerjs';
import type { Action } from './session';
import type { EditState, PhotoSlot } from './types';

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
  | { type: 'start'; shots: 2 | 3 | 4; countdownSeconds: 3 | 5 }
  | { type: 'shot'; index: number; data: ArrayBuffer; width?: number; height?: number }
  | { type: 'hostShot'; index: number; data: ArrayBuffer; width?: number; height?: number }
  | { type: 'result'; data: ArrayBuffer }
  /** guest asks the host to keep (false) or retake (true) shot `index` */
  | { type: 'decideAsk'; index: number; retake: boolean }
  /** host's final word on shot `index`; both sides act on it */
  | { type: 'decide'; index: number; retake: boolean }
  /** partner's pointer on a shared area, 0..1 of its box; x < 0 = gone */
  | { type: 'cursor'; area: 'room' | 'edit'; x: number; y: number }
  /** one edit, applied on both sides */
  | { type: 'edit'; action: Action }
  /** go to this screen together; edits = the sender's, so both start the same */
  | { type: 'goto'; screen: 'preview' | 'result'; edits?: EditState; sessionId?: string }
  /** partner left the session */
  | { type: 'bye' };

/** Edits that both sides of an LDR pair share; anything else (camera, format, errors) stays local. */
const SYNCED: ReadonlySet<Action['type']> = new Set([
  'filter',
  'theme',
  'addSticker',
  'updateSticker',
  'removeSticker',
  'clearStickers',
  'addDrawing',
  'text',
  'fontStyle',
  'date',
  'ldrSeam',
  'resetEdits',
]);

export const isSyncedAction = (a: Action) => SYNCED.has(a.type);

/** New stickers get their uid before they are sent, so a later move or delete finds the same one. */
export function withStickerUid(a: Action, makeId: () => string): Action {
  if ((a.type === 'addSticker' || a.type === 'addDrawing') && !a.uid) return { ...a, uid: makeId() };
  return a;
}

/**
 * Keep-or-retake decisions per shot. A decision may arrive before this side reaches its review
 * (the other side was faster): it is kept and answers the wait at once.
 */
export function createDecisionGate() {
  const early = new Map<number, boolean>();
  let waiting: { index: number; resolve: (retake: boolean) => void } | null = null;
  return {
    wait(index: number): Promise<boolean> {
      if (early.has(index)) {
        const r = early.get(index)!;
        early.delete(index);
        return Promise.resolve(r);
      }
      return new Promise((resolve) => (waiting = { index, resolve }));
    },
    decide(index: number, retake: boolean) {
      if (waiting?.index === index) {
        const w = waiting;
        waiting = null;
        w.resolve(retake);
      } else early.set(index, retake);
    },
    /** is this side on its review of `index` right now */
    isWaiting: (index: number) => waiting?.index === index,
    reset() {
      early.clear();
      waiting = null;
    },
  };
}

/** What a guest dispatches on the host's result: both shot sets, host's as "mine". */
export function guestResultAction(
  own: PhotoSlot[],
  fromHost: Array<PhotoSlot | null>,
  expected: number,
): Action | null {
  if (expected <= 0 || fromHost.filter(Boolean).length !== expected) return null;
  const host = fromHost as PhotoSlot[];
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
