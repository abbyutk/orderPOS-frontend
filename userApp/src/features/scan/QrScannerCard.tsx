import { useCallback, useEffect, useRef, useState } from 'react';
import type QrScannerType from 'qr-scanner';
import { Icon } from '@/components/ui/Icon';
import { cx } from '@/lib/cx';
import { logger } from '@/lib/logger';
import { parseTableQr } from '@/lib/qr';
import styles from './QrScannerCard.module.css';

const log = logger.child('scanner');

type CameraState = 'starting' | 'live' | 'blocked' | 'unavailable';

const STATUS_LABEL: Record<CameraState, string> = {
  starting: 'STARTING CAMERA',
  live: 'CAMERA LIVE',
  blocked: 'CAMERA BLOCKED',
  unavailable: 'NO CAMERA',
};

const INSTRUCTION: Record<CameraState, string> = {
  starting: 'Align QR in the frame',
  live: 'Align QR in the frame',
  blocked: 'Allow camera access, then tap to retry',
  unavailable: 'Use your phone’s camera app to scan',
};

interface QrScannerCardProps {
  onToken: (qrToken: string) => void;
  onInvalidCode: () => void;
}

export function QrScannerCard({ onToken, onInvalidCode }: QrScannerCardProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const scannerRef = useRef<QrScannerType | null>(null);
  const handledRef = useRef(false);
  const lastInvalidRef = useRef<string | null>(null);
  const [state, setState] = useState<CameraState>('starting');
  const [hasFlash, setHasFlash] = useState(false);
  const [flashOn, setFlashOn] = useState(false);
  const [attempt, setAttempt] = useState(0);

  const callbacks = useRef({ onToken, onInvalidCode });
  useEffect(() => {
    callbacks.current = { onToken, onInvalidCode };
  });

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    let cancelled = false;
    let scanner: QrScannerType | null = null;

    void (async () => {
      try {
        const { default: QrScanner } = await import('qr-scanner');
        if (cancelled) return;
        if (!(await QrScanner.hasCamera())) {
          setState('unavailable');
          return;
        }
        scanner = new QrScanner(
          video,
          (result) => {
            if (handledRef.current) return;
            const token = parseTableQr(result.data);
            if (token) {
              handledRef.current = true;
              scanner?.stop();
              callbacks.current.onToken(token);
            } else if (lastInvalidRef.current !== result.data) {
              lastInvalidRef.current = result.data;
              log.info('Scanned a QR that is not a table code');
              callbacks.current.onInvalidCode();
            }
          },
          { returnDetailedScanResult: true, preferredCamera: 'environment', maxScansPerSecond: 5 },
        );
        scannerRef.current = scanner;
        await scanner.start();
        if (cancelled) return;
        setState('live');
        setHasFlash(await scanner.hasFlash());
      } catch (err) {
        if (cancelled) return;
        const name = err instanceof Error ? err.name : String(err);
        const blocked = name === 'NotAllowedError' || /permission|denied|not allowed/i.test(String(err));
        setState(blocked ? 'blocked' : 'unavailable');
        log.warn('Camera could not start', { blocked, name }, err);
      }
    })();

    return () => {
      cancelled = true;
      scanner?.destroy();
      scannerRef.current = null;
    };
  }, [attempt]);

  const retry = useCallback(() => {
    if (state !== 'blocked') return;
    handledRef.current = false;
    setState('starting');
    setAttempt((value) => value + 1);
  }, [state]);

  const toggleFlash = useCallback(async () => {
    const scanner = scannerRef.current;
    if (!scanner || !hasFlash) return;
    try {
      await scanner.toggleFlash();
      setFlashOn(scanner.isFlashOn());
    } catch (err) {
      log.warn('Flash toggle failed', undefined, err);
    }
  }, [hasFlash]);

  const live = state === 'live';

  return (
    <section className={styles.scanner} aria-label="Table QR scanner">
      <video ref={videoRef} className={cx(styles.video, live && styles.videoLive)} muted playsInline aria-hidden="true" />
      <span className={cx(styles.art, live && styles.artLive)} aria-hidden="true" />
      {state === 'blocked' ? (
        <button type="button" className={styles.retryArea} onClick={retry} aria-label="Retry camera access" />
      ) : null}
      <p className={styles.status} role="status">
        <span className={cx(styles.dot, !live && styles.dotOff)} aria-hidden="true" />
        {STATUS_LABEL[state]}
      </p>
      <button
        type="button"
        className={styles.flash}
        onClick={toggleFlash}
        disabled={!hasFlash}
        aria-pressed={flashOn}
        aria-label={hasFlash ? 'Toggle flashlight' : 'Flashlight not available'}
      >
        <Icon name="flash" size={18} />
      </button>
      <p className={styles.instruction}>{INSTRUCTION[state]}</p>
    </section>
  );
}
