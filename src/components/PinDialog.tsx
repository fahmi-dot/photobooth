import React, { useEffect, useId, useRef, useState } from 'react';
import { isValidPin, setPin, verifyPin } from '../domain/gallery';

interface PinDialogProps {
  mode: 'set' | 'enter';
  onSuccess: () => void;
  onCancel: () => void;
}

export const PinDialog: React.FC<PinDialogProps> = ({ mode, onSuccess, onCancel }) => {
  const titleId = useId();
  const [pin, setPinValue] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const firstRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    firstRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCancel();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onCancel]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    if (!isValidPin(pin)) return setError('PIN harus 4–6 angka.');
    if (mode === 'set' && pin !== confirm) return setError('PIN tidak sama.');
    setBusy(true);
    try {
      if (mode === 'set') {
        await setPin(pin);
        onSuccess();
      } else if (await verifyPin(pin)) {
        onSuccess();
      } else {
        setError('PIN salah.');
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="dialog-backdrop" role="presentation" onClick={(e) => e.target === e.currentTarget && onCancel()}>
      <div className="dialog-card pin-dialog" role="dialog" aria-modal="true" aria-labelledby={titleId}>
        <h2 id={titleId}>Panel Operator</h2>
        <form onSubmit={submit}>
          <p>{mode === 'set' ? 'Buat PIN 4–6 angka untuk membuka panel operator.' : 'Masukkan PIN operator.'}</p>
          <label>
            <span>PIN</span>
            <input
              ref={firstRef}
              type="password"
              inputMode="numeric"
              autoComplete="off"
              maxLength={6}
              value={pin}
              onChange={(e) => setPinValue(e.target.value)}
            />
          </label>
          {mode === 'set' && (
            <label>
              <span>Ulangi PIN</span>
              <input
                type="password"
                inputMode="numeric"
                autoComplete="off"
                maxLength={6}
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
              />
            </label>
          )}
          {error && (
            <p className="pin-error" role="alert">
              {error}
            </p>
          )}
          <div className="dialog-actions">
            <button type="button" className="secondary" onClick={onCancel}>
              Batal
            </button>
            <button type="submit" className="primary" disabled={busy}>
              {mode === 'set' ? 'Simpan PIN' : 'Buka'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
