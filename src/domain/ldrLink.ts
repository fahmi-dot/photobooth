import type Peer from 'peerjs';
import type { DataConnection } from 'peerjs';
import type { LdrMessage } from './ldr';

type Handler = (msg: LdrMessage) => void;

/**
 * The open LDR data connection, kept outside React so it outlives the room screen: the pair keeps
 * talking (cursors, edits, screen changes) in the editor and on the result page.
 */
class LdrLink {
  private peer: Peer | null = null;
  private conn: DataConnection | null = null;
  private handlers = new Set<Handler>();
  private closeHandlers = new Set<() => void>();

  adopt(peer: Peer, conn: DataConnection) {
    if (this.conn === conn) return;
    this.peer = peer;
    this.conn = conn;
    conn.on('data', (raw) => {
      if (this.conn !== conn || !raw || typeof raw !== 'object') return;
      this.handlers.forEach((h) => h(raw as LdrMessage));
    });
    conn.on('close', () => {
      if (this.conn !== conn) return;
      this.conn = null;
      this.closeHandlers.forEach((h) => h());
    });
  }

  owns(conn: DataConnection | null) {
    return !!conn && this.conn === conn;
  }

  get open() {
    return !!this.conn?.open;
  }

  send(msg: LdrMessage) {
    if (this.conn?.open) this.conn.send(msg);
  }

  on(h: Handler) {
    this.handlers.add(h);
    return () => void this.handlers.delete(h);
  }

  onClose(h: () => void) {
    this.closeHandlers.add(h);
    return () => void this.closeHandlers.delete(h);
  }

  /** Ends the session for good: tells the partner, then drops the connection. */
  close() {
    const { conn, peer } = this;
    this.conn = null;
    this.peer = null;
    try {
      if (conn?.open) conn.send({ type: 'bye' } satisfies LdrMessage);
    } catch {
      // ignore
    }
    setTimeout(() => {
      try {
        conn?.close();
        peer?.destroy();
      } catch {
        // ignore
      }
    }, 200);
  }
}

export const ldrLink = new LdrLink();
