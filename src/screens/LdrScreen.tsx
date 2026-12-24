import React, { useCallback, useEffect, useRef, useState } from 'react';
import { MirrorSwitch } from '../components/MirrorSwitch';
import Peer, { type DataConnection, type MediaConnection } from 'peerjs';
import { captureFrame, mapCameraError, openCamera, stopCamera } from '../domain/camera';
import { runCountdown } from '../domain/countdown';
import {
  createDecisionGate,
  genRoomCode,
  guestResultAction,
  mapPeerError,
  normalizeRoomCode,
  PEER_CONFIG,
  PEER_PREFIX,
  type LdrMessage,
} from '../domain/ldr';
import { canvasToBlob, renderLdrStrip, renderStrip } from '../domain/render';
import { complete, reducer, type Action } from '../domain/session';
import type { PhotoSlot, SessionState } from '../domain/types';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { SharedCursor } from '../components/SharedCursor';
import { ldrLink } from '../domain/ldrLink';
import { AlertIcon, CameraIcon, CopyIcon, DownloadIcon, UsersIcon } from '../components/Icons';

interface Props {
  s: SessionState;
  d: React.Dispatch<Action>;
  nav: (screen: SessionState['screen'], routeState?: SessionState) => void;
}

export const LdrScreen: React.FC<Props> = ({ s, d, nav }) => {
  const localVideoRef = useRef<HTMLVideoElement>(null);
  const remoteVideoRef = useRef<HTMLVideoElement>(null);
  const camRef = useRef<{ stream: MediaStream } | null>(null);
  const remoteStreamRef = useRef<MediaStream | null>(null);
  const peerRef = useRef<Peer | null>(null);
  const connRef = useRef<DataConnection | null>(null);
  const callRef = useRef<MediaConnection | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const mountedRef = useRef(true);

  const stateRef = useRef(s);
  stateRef.current = s;

  const isHostRef = useRef(false);
  const myShotsRef = useRef<PhotoSlot[]>([]);
  const theirShotsRef = useRef<Array<PhotoSlot | null>>([]);
  const expectedShotsRef = useRef(0);
  const composingRef = useRef(false);
  const gateRef = useRef(createDecisionGate());
  const roomRef = useRef<HTMLDivElement>(null);

  const [phase, setPhase] = useState<'lobby' | 'room'>('lobby');
  const [isHost, setIsHost] = useState(false);
  const [roomCode, setRoomCode] = useState('');
  const [joinCode, setJoinCode] = useState(s.roomCode || '');
  const [lobbyBusy, setLobbyBusy] = useState(false);
  const [lobbyError, setLobbyError] = useState<string | null>(null);
  const [status, setStatus] = useState('Siapkan room untuk mulai.');
  const [partnerConnected, setPartnerConnected] = useState(false);
  const [remoteVideoReady, setRemoteVideoReady] = useState(false);
  const [running, setRunning] = useState(false);
  const [countdown, setCountdown] = useState<number | string>('');
  const [flash, setFlash] = useState(false);
  const [resultBlob, setResultBlob] = useState<Blob | null>(null);
  const [resultUrl, setResultUrl] = useState('');
  const [copyStatus, setCopyStatus] = useState('');
  const [confirmLeave, setConfirmLeave] = useState(false);
  /** the shot just taken, waiting for Ulang or Lanjut (decided by either side, settled by the host) */
  const [review, setReview] = useState<{ index: number; total: number; url: string } | null>(null);
  const [askSent, setAskSent] = useState(false);

  const attachStreams = useCallback(() => {
    if (localVideoRef.current && camRef.current) {
      localVideoRef.current.srcObject = camRef.current.stream;
      localVideoRef.current.play().catch(() => {});
    }
    if (remoteVideoRef.current && remoteStreamRef.current) {
      remoteVideoRef.current.srcObject = remoteStreamRef.current;
      remoteVideoRef.current.play().catch(() => {});
    }
  }, []);

  useEffect(() => {
    if (s.roomCode) {
      setJoinCode(s.roomCode);
    }
  }, [s.roomCode]);

  useEffect(() => {
    if (phase === 'room') {
      attachStreams();
    }
  }, [phase, attachStreams]);

  useEffect(() => {
    if (!resultBlob) {
      setResultUrl('');
      return;
    }
    const url = URL.createObjectURL(resultBlob);
    setResultUrl(url);
    return () => {
      URL.revokeObjectURL(url);
    };
  }, [resultBlob]);

  /** Camera and video call off; the data link stays (it lives on into the editor). */
  const stopMedia = useCallback(() => {
    abortRef.current?.abort();
    abortRef.current = null;
    try {
      callRef.current?.close();
    } catch {
      // ignore
    }
    callRef.current = null;
    if (camRef.current) {
      stopCamera(camRef.current);
      camRef.current = null;
    }
    remoteStreamRef.current = null;
  }, []);

  const cleanupPeerAndCamera = useCallback(() => {
    stopMedia();
    // a link handed to the editor is closed by the app when the pair leaves, not here
    if (ldrLink.owns(connRef.current) && ldrLink.open) {
      connRef.current = null;
      peerRef.current = null;
      return;
    }
    try {
      connRef.current?.close();
    } catch {
      // ignore
    }
    connRef.current = null;
    try {
      peerRef.current?.destroy();
    } catch {
      // ignore
    }
    peerRef.current = null;
  }, [stopMedia]);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      cleanupPeerAndCamera();
    };
  }, [cleanupPeerAndCamera]);

  const finishAsHost = useCallback(async () => {
    const count = expectedShotsRef.current;
    const mine = myShotsRef.current;
    const theirs = theirShotsRef.current;
    if (
      composingRef.current ||
      mine.length !== count ||
      theirs.filter(Boolean).length !== count
    ) {
      return;
    }
    composingRef.current = true;
    try {
      const validTheirs = theirs as PhotoSlot[];
      const latest = stateRef.current;
      const ldrAction = { type: 'ldrComplete' as const, mine, theirs: validTheirs };
      const nextState = reducer(latest, ldrAction);
      d(ldrAction);
      const canvas = await renderLdrStrip(mine, validTheirs, nextState.edits, nextState.edits.theme);
      const blob = await canvasToBlob(canvas, 'jpeg');
      if (!mountedRef.current) return;

      setResultBlob(blob);
      setStatus('Selesai! Strip foto sudah siap.');

      if (connRef.current?.open) {
        for (let i = 0; i < mine.length; i++) {
          const shotBuffer = await mine[i].blob.arrayBuffer();
          connRef.current.send({
            type: 'hostShot',
            index: i,
            data: shotBuffer,
            width: mine[i].width,
            height: mine[i].height,
          } satisfies LdrMessage);
        }
        const buffer = await blob.arrayBuffer();
        connRef.current.send({ type: 'result', data: buffer } satisfies LdrMessage);
      }
    } catch {
      if (mountedRef.current) {
        setStatus('Gagal menggabungkan foto. Coba mulai ulang.');
      }
    } finally {
      composingRef.current = false;
      if (mountedRef.current) setRunning(false);
    }
  }, [d]);

  const decide = (retake: boolean) => {
    if (!review) return;
    if (isHostRef.current) gateRef.current.decide(review.index, retake);
    else {
      setAskSent(true);
      connRef.current?.send({ type: 'decideAsk', index: review.index, retake } satisfies LdrMessage);
    }
  };

  const runSession = useCallback(
    async (shots: 2 | 3 | 4, countdownSec: 3 | 5) => {
      if (!localVideoRef.current) return;
      setRunning(true);
      setResultBlob(null);
      myShotsRef.current = [];
      gateRef.current.reset();
      const controller = new AbortController();
      abortRef.current = controller;

      try {
        for (let i = 0; i < shots; i++) {
          if (controller.signal.aborted || !mountedRef.current) return;
          setStatus(`Foto ${i + 1} dari ${shots}`);
          setCountdown(countdownSec);

          await runCountdown(
            (e) => {
              if (!mountedRef.current) return;
              if (e === 'captured') {
                setCountdown('Cekrek!');
                setFlash(true);
                setTimeout(() => {
                  if (mountedRef.current) setFlash(false);
                }, 180);
              } else {
                setCountdown(e);
              }
            },
            controller.signal,
            countdownSec,
          );

          if (controller.signal.aborted || !mountedRef.current || !localVideoRef.current) return;

          const shot = await captureFrame(localVideoRef.current, stateRef.current.mirror);
          setCountdown('');

          // Review like a solo session: Ulang or Lanjut. The host's word is final, so both stay in step.
          const url = URL.createObjectURL(shot.blob);
          setAskSent(false);
          setReview({ index: i, total: shots, url });
          setStatus(`Cek foto ${i + 1}. Pilih Ulang atau Lanjut.`);
          let retake: boolean;
          try {
            retake = await new Promise<boolean>((resolve, reject) => {
              controller.signal.addEventListener('abort', () => reject(new Error('aborted')), { once: true });
              gateRef.current.wait(i).then(resolve);
            });
          } finally {
            URL.revokeObjectURL(url);
            if (mountedRef.current) setReview(null);
          }
          if (isHostRef.current) connRef.current?.send({ type: 'decide', index: i, retake } satisfies LdrMessage);
          if (retake) {
            i--;
            continue;
          }
          myShotsRef.current.push(shot);
        }

        if (controller.signal.aborted || !mountedRef.current) return;
        setStatus('Mengirim & menggabungkan foto…');

        if (!isHostRef.current) {
          for (let i = 0; i < myShotsRef.current.length; i++) {
            if (!connRef.current?.open) break;
            const shot = myShotsRef.current[i];
            const buffer = await shot.blob.arrayBuffer();
            connRef.current.send({
              type: 'shot',
              index: i,
              data: buffer,
              width: shot.width,
              height: shot.height,
            } satisfies LdrMessage);
          }
          setRunning(false);
        } else if (theirShotsRef.current.filter(Boolean).length === expectedShotsRef.current) {
          await finishAsHost();
        }
      } catch {
        if (mountedRef.current) {
          setCountdown('');
          setRunning(false);
          setStatus('Pengambilan foto terhenti. Coba lagi.');
        }
      }
    },
    [finishAsHost],
  );

  const wireConnection = useCallback(
    (conn: DataConnection) => {
      conn.on('open', () => {
        if (peerRef.current) ldrLink.adopt(peerRef.current, conn);
        if (!mountedRef.current) return;
        setPartnerConnected(true);
        setStatus(
          isHostRef.current
            ? 'Pasangan sudah masuk! Siap foto.'
            : 'Tersambung. Tunggu host menekan mulai.',
        );
      });

      conn.on('close', () => {
        if (!mountedRef.current) return;
        abortRef.current?.abort();
        setPartnerConnected(false);
        setRemoteVideoReady(false);
        remoteStreamRef.current = null;
        if (remoteVideoRef.current) {
          remoteVideoRef.current.srcObject = null;
        }
        setRunning(false);
        setStatus(
          isHostRef.current
            ? 'Koneksi dengan pasangan terputus. Menunggu pasangan masuk kembali…'
            : 'Koneksi dengan host terputus.',
        );
      });

      conn.on('error', () => {
        if (!mountedRef.current) return;
        setStatus('Terjadi gangguan koneksi data.');
      });

      conn.on('data', async (raw) => {
        const msg = raw as LdrMessage;
        if (!msg || typeof msg !== 'object') return;

        if (msg.type === 'decideAsk') {
          if (isHostRef.current) gateRef.current.decide(msg.index, msg.retake);
        } else if (msg.type === 'decide') {
          if (!isHostRef.current) gateRef.current.decide(msg.index, msg.retake);
        } else if (msg.type === 'start') {
          expectedShotsRef.current = msg.shots;
          theirShotsRef.current = [];
          await runSession(msg.shots, msg.countdownSeconds ?? 3);
        } else if (msg.type === 'shot' || msg.type === 'hostShot') {
          if (msg.index < 0 || msg.index >= expectedShotsRef.current) return;
          const blob = new Blob([msg.data], { type: 'image/jpeg' });
          theirShotsRef.current[msg.index] = {
            id: `partner-${msg.index}-${Date.now()}`,
            blob,
            capturedAt: Date.now(),
            width: msg.width ?? 640,
            height: msg.height ?? 480,
          };
          if (
            msg.type === 'shot' &&
            theirShotsRef.current.filter(Boolean).length === expectedShotsRef.current
          ) {
            await finishAsHost();
          }
        } else if (msg.type === 'result') {
          const blob = new Blob([msg.data], { type: 'image/jpeg' });
          const action = isHostRef.current
            ? null
            : guestResultAction(myShotsRef.current, theirShotsRef.current, expectedShotsRef.current);
          if (action) d(action);
          setResultBlob(blob);
          setRunning(false);
          setStatus('Selesai! Foto bersama sudah siap.');
        }
      });
    },
    [d, finishAsHost, runSession],
  );

  const initHostRoom = useCallback(
    async (attempt = 0) => {
      const code = genRoomCode();
      const peer = new Peer(PEER_PREFIX + code, PEER_CONFIG);
      peerRef.current = peer;

      peer.on('open', () => {
        if (!mountedRef.current) return;
        setLobbyBusy(false);
        setRoomCode(code);
        setPhase('room');
        setStatus('Menunggu pasangan masuk… kirim kode atau link ke dia.');
      });

      peer.on('error', (err) => {
        if (!mountedRef.current) return;
        if (err.type === 'unavailable-id' && attempt < 5) {
          peer.destroy();
          initHostRoom(attempt + 1);
          return;
        }
        const msg = mapPeerError(err.type);
        setLobbyBusy(false);
        setLobbyError(msg);
        setStatus(msg);
      });

      peer.on('connection', (c) => {
        if (connRef.current?.open) {
          c.close();
          return;
        }
        connRef.current = c;
        wireConnection(c);
      });

      peer.on('call', (call) => {
        callRef.current = call;
        call.answer(camRef.current?.stream);
        call.on('stream', (remoteStream) => {
          remoteStreamRef.current = remoteStream;
          setRemoteVideoReady(true);
          attachStreams();
        });
        call.on('close', () => {
          if (!mountedRef.current) return;
          setRemoteVideoReady(false);
          remoteStreamRef.current = null;
        });
      });
    },
    [attachStreams, wireConnection],
  );

  const handleCreateRoom = async () => {
    setLobbyError(null);
    setLobbyBusy(true);
    try {
      const c = await openCamera(s.facing);
      if (!mountedRef.current) {
        stopCamera(c);
        return;
      }
      camRef.current = c;
      isHostRef.current = true;
      setIsHost(true);
      await initHostRoom();
    } catch (e) {
      if (!mountedRef.current) return;
      setLobbyBusy(false);
      setLobbyError(mapCameraError(e).message);
    }
  };

  const handleJoinRoom = async (e?: React.FormEvent) => {
    e?.preventDefault();
    const clean = normalizeRoomCode(joinCode);
    if (clean.length !== 6) {
      setLobbyError('Kode harus 6 karakter.');
      return;
    }

    setLobbyError(null);
    setLobbyBusy(true);
    try {
      const c = await openCamera(s.facing);
      if (!mountedRef.current) {
        stopCamera(c);
        return;
      }
      camRef.current = c;
      isHostRef.current = false;
      setIsHost(false);

      const peer = new Peer(PEER_CONFIG);
      peerRef.current = peer;

      peer.on('error', (err) => {
        if (!mountedRef.current) return;
        const msg = mapPeerError(err.type);
        setLobbyBusy(false);
        setLobbyError(msg);
        setStatus(msg);
        if (err.type === 'peer-unavailable') {
          cleanupPeerAndCamera();
          setPhase('lobby');
          setPartnerConnected(false);
          setRemoteVideoReady(false);
        }
      });

      peer.on('open', () => {
        if (!mountedRef.current) return;
        const hostId = PEER_PREFIX + clean;
        setLobbyBusy(false);
        setRoomCode(clean);
        setPhase('room');
        setStatus('Menghubungkan ke room…');

        const conn = peer.connect(hostId, { reliable: true });
        connRef.current = conn;
        wireConnection(conn);

        if (camRef.current) {
          const call = peer.call(hostId, camRef.current.stream);
          callRef.current = call;
          call.on('stream', (remoteStream) => {
            remoteStreamRef.current = remoteStream;
            setRemoteVideoReady(true);
            attachStreams();
          });
          call.on('close', () => {
            if (!mountedRef.current) return;
            setRemoteVideoReady(false);
            remoteStreamRef.current = null;
          });
        }
      });
    } catch (err) {
      if (!mountedRef.current) return;
      setLobbyBusy(false);
      setLobbyError(mapCameraError(err).message);
    }
  };

  const handleCopyLink = async () => {
    const url = `${location.origin}/?room=${roomCode}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopyStatus('Link disalin ✔');
      setTimeout(() => {
        if (mountedRef.current) setCopyStatus('');
      }, 2500);
    } catch {
      window.prompt('Salin link ini:', url);
    }
  };

  const handleStartShot = async () => {
    if (!connRef.current?.open || running) return;
    const n = (s.shotCount === 2 || s.shotCount === 3 || s.shotCount === 4 ? s.shotCount : 4) as 2 | 3 | 4;
    expectedShotsRef.current = n;
    theirShotsRef.current = [];
    setResultBlob(null);
    connRef.current.send({
      type: 'start',
      shots: n,
      countdownSeconds: s.countdownSeconds,
    } satisfies LdrMessage);
    await runSession(n, s.countdownSeconds);
  };

  const handleOpenEditor = () => {
    const latest = stateRef.current;
    if (latest.mode === 'ldr' && latest.slots.every(Boolean) && latest.partnerSlots.every(Boolean)) {
      stopMedia();
      nav('preview', latest); // the app brings the partner along
    } else if (resultBlob) {
      // own photos missing: edit the joined picture alone
      ldrLink.close();
      cleanupPeerAndCamera();
      const slot: PhotoSlot = {
        id: `ldr-guest-${Date.now()}`,
        blob: resultBlob,
        capturedAt: Date.now(),
        width: 1140,
        height: 1620,
      };
      const singleState = reducer(reducer(latest, { type: 'mode', mode: 'single' }), {
        type: 'photo',
        slot: 0,
        photo: slot,
      });
      d({ type: 'mode', mode: 'single' });
      d({ type: 'photo', slot: 0, photo: slot });
      nav('preview', singleState);
    }
  };

  const handleLeave = () => {
    if (phase === 'room' && (partnerConnected || resultBlob || running)) {
      setConfirmLeave(true);
      return;
    }
    cleanupPeerAndCamera();
    nav('home');
  };

  return (
    <section className="ldr-view fade-in">
      <div className="top-bar">
        <button type="button" className="secondary" onClick={handleLeave}>
          🡰 Beranda
        </button>
        <div className="ldr-heading">
          <h1>Photobooth LDR</h1>
          <p className="ldr-sub">Foto bareng walau beda kota lewat PeerJS.</p>
        </div>
        <span className="ldr-pill" aria-hidden="true">
          <UsersIcon size={16} />
          <span>2 Orang</span>
        </span>
      </div>

      {phase === 'lobby' ? (
        <div className="card ldr-lobby-card">
          <div className="ldr-lobby-grid">
            <div className="ldr-lobby-box">
              <h2>Buat Room Baru</h2>
              <p>Buat kode room unik lalu bagikan ke pasangan atau temanmu.</p>
              <button
                type="button"
                className="primary big"
                disabled={lobbyBusy}
                onClick={handleCreateRoom}
              >
                <CameraIcon size={20} />
                <span>{lobbyBusy ? 'Menyiapkan room…' : 'Buat room'}</span>
              </button>
            </div>

            <form className="ldr-lobby-box" onSubmit={handleJoinRoom}>
              <h2>Gabung Room</h2>
              <p>Masukkan 6 karakter kode room dari host.</p>
              <div className="ldr-join-row">
                <input
                  type="text"
                  className="ldr-code-input"
                  value={joinCode}
                  maxLength={6}
                  placeholder="KODE"
                  aria-label="Kode room 6 karakter"
                  onChange={(e) => {
                    const val = normalizeRoomCode(e.target.value);
                    setJoinCode(val);
                    d({ type: 'roomCode', value: val });
                  }}
                />
                <button type="submit" className="secondary" disabled={lobbyBusy}>
                  Gabung
                </button>
              </div>
            </form>
          </div>

          {lobbyError && (
            <div className="inline-alert" role="alert">
              <span className="inline-alert-text">
                <AlertIcon size={18} />
                <span>{lobbyError}</span>
              </span>
              <button type="button" className="secondary" onClick={() => setLobbyError(null)}>
                Tutup
              </button>
            </div>
          )}
        </div>
      ) : (
        <div className="card ldr-room-card" ref={roomRef}>
          {partnerConnected && <SharedCursor area="room" target={roomRef} />}
          <div className="ldr-room-header">
            <div className="ldr-code-badge">
              <span>Kode room:</span>
              <code id="roomCode">{roomCode}</code>
            </div>
            <div className="top-actions">
              <span className={`status-badge ${partnerConnected ? 'ready' : ''}`}>
                <span className="status-dot" aria-hidden="true" />
                <span>{partnerConnected ? 'Pasangan terhubung' : 'Menunggu pasangan'}</span>
              </span>
              {isHost && (
                <button type="button" className="secondary" onClick={handleCopyLink}>
                  <CopyIcon size={18} />
                  <span>{copyStatus || 'Salin link'}</span>
                </button>
              )}
            </div>
          </div>

          <div className={`ldr-videos ${flash ? 'flash' : ''}`}>
            <div className="vwrap">
              <video
                ref={localVideoRef}
                className={s.mirror ? 'mirrored' : undefined}
                autoPlay
                muted
                playsInline
                aria-label="Kamera kamu"
              />
              <span className="video-label">Kamu</span>
            </div>

            <div className="vwrap">
              <video
                ref={remoteVideoRef}
                className={s.mirror ? 'mirrored' : undefined}
                autoPlay
                playsInline
                aria-label="Kamera pasangan"
              />
              {!remoteVideoReady && (
                <div className="remote-placeholder">
                  <UsersIcon size={32} />
                  <span>Menunggu video pasangan…</span>
                </div>
              )}
              <span className="video-label">Pasangan</span>
            </div>

            {countdown !== '' && (
              <div className="countdown-overlay" aria-live="assertive">
                <span>{countdown}</span>
              </div>
            )}

            {review && (
              <div className="shot-review" role="dialog" aria-label="Cek hasil foto">
                <img src={review.url} alt="Foto yang baru kamu ambil" />
                <div className="shot-review-actions">
                  <button type="button" className="secondary" disabled={askSent} onClick={() => decide(true)}>
                    Ulang
                  </button>
                  <button type="button" className="primary" disabled={askSent} onClick={() => decide(false)}>
                    {review.index + 1 < review.total ? `Lanjut foto ${review.index + 2}` : 'Selesai'}
                  </button>
                </div>
                <small className="shot-review-note">
                  {askSent ? 'Menunggu host…' : 'Pilihanmu berlaku untuk kalian berdua.'}
                </small>
              </div>
            )}
          </div>

          <div className="ldr-controls-bar">
            <MirrorSwitch on={s.mirror} disabled={running} onChange={(on) => d({ type: 'mirror', on })} />
            {isHost && (
              <label className="select-label ldr-shot-select">
                <span>Jumlah foto</span>
                <select
                  value={s.shotCount === 2 || s.shotCount === 3 || s.shotCount === 4 ? s.shotCount : 4}
                  disabled={running}
                  onChange={(e) => d({ type: 'count', count: Number(e.target.value) as 2 | 3 | 4 })}
                >
                  <option value={2}>2 foto</option>
                  <option value={3}>3 foto</option>
                  <option value={4}>4 foto</option>
                </select>
              </label>
            )}

            {isHost && (
              <button
                type="button"
                className="primary big ldr-start-btn"
                disabled={!partnerConnected || running}
                onClick={handleStartShot}
              >
                <CameraIcon size={20} />
                <span>{running ? 'Mengambil foto…' : 'Mulai foto'}</span>
              </button>
            )}
          </div>

          <p className="ldr-status" role="status" aria-live="polite">
            {status}
          </p>

          {resultUrl && (
            <div className="ldr-result-box">
              <h2>Hasil Foto LDR</h2>
              <img src={resultUrl} alt="Hasil photobooth LDR" className="ldr-result-img" />
              <div className="ldr-result-actions">
                <a href={resultUrl} download={`photobooth-ldr-${roomCode || 'hasil'}.jpg`} className="ldr-download-link">
                  <span className="primary-link-btn">
                    <DownloadIcon size={18} />
                    <span>Unduh foto</span>
                  </span>
                </a>
                <button type="button" className="secondary" onClick={handleOpenEditor}>
                  Edit Filter, Border &amp; Stiker →
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      <ConfirmDialog
        open={confirmLeave}
        title="Keluar dari room LDR?"
        description="Koneksi video dengan pasangan akan dihentikan."
        cancelLabel="Tetap di room"
        confirmLabel="Keluar"
        onCancel={() => setConfirmLeave(false)}
        onConfirm={() => {
          setConfirmLeave(false);
          cleanupPeerAndCamera();
          nav('home');
        }}
      />
    </section>
  );
};
