import type { Facing, PhotoSlot } from './types';

export async function listCameras(): Promise<MediaDeviceInfo[]> {
  if (!navigator.mediaDevices?.enumerateDevices) return [];
  try {
    const devices = await navigator.mediaDevices.enumerateDevices();
    return devices.filter((d) => d.kind === 'videoinput');
  } catch {
    return [];
  }
}

export async function openCamera(facing: Facing): Promise<{ stream: MediaStream }> {
  if (!navigator.mediaDevices?.getUserMedia) {
    throw new DOMException('No camera', 'NotFoundError');
  }
  const stream = await navigator.mediaDevices.getUserMedia({
    video: { facingMode: { ideal: facing } },
    audio: false,
  });
  return { stream };
}

export function stopCamera(s: { stream: MediaStream } | null): void {
  s?.stream.getTracks().forEach((t) => t.stop());
}

export type CameraErrorKind = 'permission-denied' | 'no-camera' | 'camera-init' | 'unexpected';

export type CameraErrorState = {
  kind: CameraErrorKind;
  title: string;
  message: string;
};

export function mapCameraError(err: unknown): CameraErrorState {
  const name = err instanceof Error ? err.name : (err as { name?: string })?.name;
  if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
    return {
      kind: 'permission-denied',
      title: 'Izin kamera diperlukan',
      message: 'Kami perlu izin kamera untuk memotret. Izinkan kamera di pengaturan browser, lalu coba lagi.',
    };
  }
  if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
    return {
      kind: 'no-camera',
      title: 'Kamera tidak ditemukan',
      message: 'Kamera tidak ditemukan di perangkat ini.',
    };
  }
  if (name === 'NotReadableError' || name === 'TrackStartError') {
    return {
      kind: 'camera-init',
      title: 'Kamera sedang digunakan',
      message: 'Kamera sedang dipakai aplikasi lain. Tutup aplikasi tersebut, lalu coba lagi.',
    };
  }
  return {
    kind: 'unexpected',
    title: 'Kamera bermasalah',
    message: 'Terjadi masalah. Coba lagi atau kembali ke Beranda.',
  };
}

export async function captureFrame(video: HTMLVideoElement, mirror = false): Promise<PhotoSlot> {
  const c = document.createElement('canvas');
  c.width = video.videoWidth || 640;
  c.height = video.videoHeight || 480;
  const ctx = c.getContext('2d');
  if (!ctx) throw new Error('capture');

  if (mirror) {
    ctx.translate(c.width, 0);
    ctx.scale(-1, 1);
  }
  ctx.drawImage(video, 0, 0, c.width, c.height);

  const blob = await new Promise<Blob>((resolve, reject) =>
    c.toBlob((b) => (b ? resolve(b) : reject(new Error('capture'))), 'image/jpeg', 0.92),
  );
  return {
    id: crypto.randomUUID(),
    blob,
    capturedAt: Date.now(),
    width: c.width,
    height: c.height,
  };
}
