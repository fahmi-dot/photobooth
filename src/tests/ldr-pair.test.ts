import { describe, it, expect, vi } from 'vitest';
import { createDecisionGate, isSyncedAction, withStickerUid } from '../domain/ldr';
import { ldrLink } from '../domain/ldrLink';
import { initialState, reducer } from '../domain/session';
import type { DataConnection } from 'peerjs';
import type Peer from 'peerjs';

describe('LDR shot review gate', () => {
  it('a decision made before this side reaches its review answers the wait at once', async () => {
    const gate = createDecisionGate();
    gate.decide(0, true);
    await expect(gate.wait(0)).resolves.toBe(true);
  });

  it('a waiting review resolves on the decision for its own shot only', async () => {
    const gate = createDecisionGate();
    let got: boolean | null = null;
    gate.wait(1).then((r) => (got = r));
    expect(gate.isWaiting(1)).toBe(true);
    gate.decide(0, true); // stale, for another shot
    await Promise.resolve();
    expect(got).toBeNull();
    gate.decide(1, false);
    await Promise.resolve();
    expect(got).toBe(false);
  });

  it('a retaken shot waits again for its next decision', async () => {
    const gate = createDecisionGate();
    gate.decide(2, true);
    expect(await gate.wait(2)).toBe(true);
    let again: boolean | null = null;
    gate.wait(2).then((r) => (again = r));
    await Promise.resolve();
    expect(again).toBeNull();
    gate.decide(2, false);
    await Promise.resolve();
    expect(again).toBe(false);
  });
});

describe('LDR edit sync', () => {
  it('shares look and sticker edits, keeps camera, format and navigation local', () => {
    expect(isSyncedAction({ type: 'theme', value: 'tkp' })).toBe(true);
    expect(isSyncedAction({ type: 'updateSticker', uid: 'a', patch: { x: 0.2 } })).toBe(true);
    expect(isSyncedAction({ type: 'ldrSeam', value: 'tape' })).toBe(true);
    expect(isSyncedAction({ type: 'mirror', on: true })).toBe(false);
    expect(isSyncedAction({ type: 'format', value: 'png' })).toBe(false);
    expect(isSyncedAction({ type: 'navigate', screen: 'result' })).toBe(false);
  });

  it('a sticker added on one side gets the same uid on the other, so later moves match', () => {
    const a = withStickerUid({ type: 'addSticker', stickerId: 'heart' }, () => 'stk-1');
    expect(a).toEqual({ type: 'addSticker', stickerId: 'heart', uid: 'stk-1' });
    const mine = reducer(initialState(), a);
    const theirs = reducer(initialState(), a);
    expect(mine.edits.stickers[0].uid).toBe('stk-1');
    expect(theirs.edits.stickers[0].uid).toBe('stk-1');
    const moved = reducer(theirs, { type: 'updateSticker', uid: 'stk-1', patch: { x: 0.3 } });
    expect(moved.edits.stickers[0].x).toBe(0.3);
  });

  it('takes over the partner edits when the pair opens the editor', () => {
    const edits = { ...initialState().edits, theme: 'kado', text: 'kita' };
    expect(reducer(initialState(), { type: 'syncEdits', edits }).edits).toEqual(edits);
  });

  it('the pair shares one session id, so a device holding both sides saves one photo, not two', () => {
    const host = initialState();
    const guest = reducer(initialState(), { type: 'syncEdits', edits: host.edits, sessionId: host.sessionId });
    expect(guest.sessionId).toBe(host.sessionId);
  });
});

describe('ldrLink', () => {
  function fakeConn() {
    const on: Record<string, (v?: unknown) => void> = {};
    const conn = {
      open: true,
      sent: [] as unknown[],
      on: (ev: string, fn: (v?: unknown) => void) => void (on[ev] = fn),
      send(m: unknown) {
        this.sent.push(m);
      },
      close: vi.fn(),
    };
    return { conn, fire: (ev: string, v?: unknown) => on[ev]?.(v) };
  }

  it('hands partner messages to listeners and says bye on close', () => {
    vi.useFakeTimers();
    const { conn, fire } = fakeConn();
    const peer = { destroy: vi.fn() };
    ldrLink.adopt(peer as unknown as Peer, conn as unknown as DataConnection);
    expect(ldrLink.open).toBe(true);
    const got: unknown[] = [];
    const off = ldrLink.on((m) => got.push(m));
    fire('data', { type: 'cursor', area: 'edit', x: 0.5, y: 0.5 });
    expect(got).toEqual([{ type: 'cursor', area: 'edit', x: 0.5, y: 0.5 }]);
    ldrLink.close();
    expect(conn.sent).toEqual([{ type: 'bye' }]);
    expect(ldrLink.open).toBe(false);
    vi.runAllTimers();
    expect(conn.close).toHaveBeenCalled();
    expect(peer.destroy).toHaveBeenCalled();
    off();
    vi.useRealTimers();
  });
});
