import { useState, type FormEvent } from 'react';
import { Button } from '@/components/ui/Button';
import { Icon, type IconName } from '@/components/ui/Icon';
import { useNotifications } from '@/features/notifications/NotificationProvider';
import { requestOtp, verifyOtp } from '@/lib/api/auth';
import { toUserMessage } from '@/lib/api/errors';
import { logger } from '@/lib/logger';
import { setCustomer } from './customerStore';
import styles from './LoginSheet.module.css';

const log = logger.child('auth:login');

const BENEFITS: { icon: IconName; text: string }[] = [
  { icon: 'receipt', text: 'Save your orders' },
  { icon: 'flash', text: 'Sync across devices' },
  { icon: 'ticket', text: '10% off your second order' },
];

interface LoginSheetProps {
  open: boolean;
  /** Called after "Maybe later" or the backdrop is tapped. */
  onDismiss: () => void;
  onSuccess?: () => void;
}

export function LoginSheet({ open, onDismiss, onSuccess }: LoginSheetProps) {
  const { notify } = useNotifications();
  const [step, setStep] = useState<'phone' | 'otp'>('phone');
  const [name, setName] = useState('');
  const [countryCode, setCountryCode] = useState('91');
  const [phone, setPhone] = useState('');
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!open) return null;

  const cleanPhone = phone.replace(/\D/g, '');
  const cleanCountry = countryCode.replace(/\D/g, '');
  const canSend = name.trim().length > 0 && cleanPhone.length >= 6 && cleanCountry.length > 0;
  const canVerify = /^\d{4,8}$/.test(code.trim());

  async function sendOtp() {
    if (!canSend || busy) return;
    setBusy(true);
    setError(null);
    try {
      await requestOtp({ name: name.trim(), phone: cleanPhone, countryCode: cleanCountry });
      setStep('otp');
      setCode('');
    } catch (err) {
      log.warn('Requesting OTP failed', undefined, err);
      setError(toUserMessage(err));
    } finally {
      setBusy(false);
    }
  }

  async function verify() {
    if (!canVerify || busy) return;
    setBusy(true);
    setError(null);
    try {
      const data = await verifyOtp({ phone: cleanPhone, countryCode: cleanCountry, code: code.trim() });
      const customerName = data.name || name.trim();
      setCustomer({ name: customerName, phone: cleanPhone, countryCode: cleanCountry, token: data.token });
      notify({ title: `Welcome, ${customerName}`, message: 'Your orders are saved.', tone: 'success', key: 'customer-login' });
      onSuccess?.();
    } catch (err) {
      log.warn('Verifying OTP failed', undefined, err);
      setError(toUserMessage(err));
    } finally {
      setBusy(false);
    }
  }

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    void (step === 'phone' ? sendOtp() : verify());
  }

  return (
    <div className={styles.backdrop} onClick={onDismiss}>
      <form
        className={styles.sheet}
        role="dialog"
        aria-modal="true"
        aria-labelledby="login-sheet-title"
        onClick={(event) => event.stopPropagation()}
        onSubmit={onSubmit}
      >
        <span className={styles.handle} aria-hidden="true" />
        <h2 id="login-sheet-title" className={styles.title}>
          {step === 'phone' ? 'Save your orders' : 'Enter the OTP'}
        </h2>

        {step === 'phone' ? (
          <>
            <ul className={styles.benefits}>
              {BENEFITS.map((b) => (
                <li key={b.text} className={styles.benefit}>
                  <span className={styles.tile} aria-hidden="true">
                    <Icon name={b.icon} size={16} />
                  </span>
                  {b.text}
                </li>
              ))}
            </ul>
            <label className={styles.field}>
              <span className={styles.label}>Name</span>
              <input
                className={styles.input}
                value={name}
                onChange={(e) => setName(e.target.value)}
                autoComplete="name"
                placeholder="Your name"
              />
            </label>
            <div className={styles.row}>
              <label className={`${styles.field} ${styles.code}`}>
                <span className={styles.label}>Code</span>
                <input
                  className={styles.input}
                  value={countryCode}
                  onChange={(e) => setCountryCode(e.target.value)}
                  inputMode="numeric"
                  autoComplete="tel-country-code"
                />
              </label>
              <label className={`${styles.field} ${styles.grow}`}>
                <span className={styles.label}>Phone</span>
                <input
                  className={styles.input}
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  inputMode="tel"
                  autoComplete="tel-national"
                  placeholder="Mobile number"
                />
              </label>
            </div>
          </>
        ) : (
          <>
            <p className={styles.hint}>
              We sent a code to +{cleanCountry} {cleanPhone}.
            </p>
            <label className={styles.field}>
              <span className={styles.label}>OTP</span>
              <input
                className={`${styles.input} ${styles.otp}`}
                value={code}
                onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 8))}
                inputMode="numeric"
                autoComplete="one-time-code"
                placeholder="6-digit code"
                autoFocus
              />
            </label>
            <div className={styles.links}>
              <button type="button" className={styles.link} disabled={busy} onClick={() => void sendOtp()}>
                Resend OTP
              </button>
              <button
                type="button"
                className={styles.link}
                disabled={busy}
                onClick={() => {
                  setStep('phone');
                  setError(null);
                }}
              >
                Change number
              </button>
            </div>
          </>
        )}

        {error ? (
          <p className={styles.error} role="alert">
            {error}
          </p>
        ) : null}

        <div className={styles.actions}>
          {step === 'phone' ? (
            <Button label="Send OTP" icon="arrow-right" onClick={() => void sendOtp()} disabled={!canSend} loading={busy} loadingLabel="Sending…" />
          ) : (
            <Button label="Verify" icon="check" onClick={() => void verify()} disabled={!canVerify} loading={busy} loadingLabel="Verifying…" />
          )}
          <Button label="Maybe later" variant="secondary" onClick={onDismiss} />
        </div>
      </form>
    </div>
  );
}
