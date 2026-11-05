import { useEffect, useRef, useState, type MouseEvent } from 'react';
import { InputOtp } from '@yewdiel21/motion-kit/react';
import { press, rollDigits } from '@yewdiel21/motion-kit';
import { useCustomize } from '../../lib/use-customize';
import '../_shared/ui-demo.css';
import './demo.css';

type Status = 'idle' | 'error' | 'success';
/** 123456 for six slots, 1234 for four… */
const testCode = (length: number) => Array.from({ length }, (_, i) => String((i + 1) % 10)).join('');
const isStatus = (value: unknown): value is Status => value === 'idle' || value === 'error' || value === 'success';

export default function Demo() {
  const c = useCustomize();
  const length = typeof c.length === 'number' ? c.length : 6;
  const expected = testCode(length);
  const [code, setCode] = useState('');
  const [status, setStatus] = useState<Status>('idle');
  const [checking, setChecking] = useState(false);
  const [verdict, setVerdict] = useState<'wrong' | 'resent' | null>(null);
  const [pin, setPin] = useState('');
  const [pinStatus, setPinStatus] = useState<Status>('idle');
  const timer = useRef<number | undefined>(undefined);
  const card = useRef<HTMLDivElement>(null);
  const count = useRef<HTMLSpanElement | null>(null);
  const counted = useRef(0);

  useEffect(() => () => window.clearTimeout(timer.current), []);
  // The "Personalizar" panel's status select drives the same state.
  useEffect(() => {
    if (isStatus(c.status)) setStatus(c.status);
  }, [c.status]);
  // The digit count rolls in the direction it moved.
  useEffect(() => {
    const before = counted.current;
    counted.current = code.length;
    if (before !== code.length) rollDigits(count.current, String(code.length), code.length > before ? 1 : -1);
  }, [code.length]);

  const verify = (value: string) => {
    window.clearTimeout(timer.current);
    setChecking(true);
    timer.current = window.setTimeout(() => {
      setChecking(false);
      setVerdict(value === expected ? null : 'wrong');
      setStatus(value === expected ? 'success' : 'error');
    }, 420);
  };
  const resend = (event: MouseEvent<HTMLButtonElement>) => {
    press(event.currentTarget);
    window.clearTimeout(timer.current);
    setChecking(false);
    setCode('');
    setStatus('idle');
    setVerdict('resent');
    card.current?.querySelector<HTMLInputElement>('[data-mk-otp-input]')?.focus();
  };

  const state = checking ? 'checking' : status === 'success' ? 'success' : verdict === 'wrong' ? 'error' : 'idle';
  const readout = checking ? (
    'Comprobando…'
  ) : status === 'success' ? (
    'Teléfono verificado'
  ) : verdict === 'wrong' ? (
    'Código incorrecto. Prueba otra vez.'
  ) : verdict === 'resent' && !code ? (
    'Te hemos enviado un código nuevo'
  ) : (
    <span>
      <span
        className="otp-demo__count"
        ref={(element) => {
          if (element && !element.textContent) element.textContent = String(code.length);
          count.current = element;
        }}
      />
      {` de ${length} dígitos`}
    </span>
  );

  return (
    <div className="otp-demo">
      <div className="ui-card otp-demo__card" ref={card}>
        <span className="otp-demo__badge" aria-hidden="true">
          <span className="mk-icon">sms</span>
        </span>
        <div className="otp-demo__head">
          <h3>Verifica tu teléfono</h3>
          <p>Enviamos un código de {length} dígitos al +34 600 ·· ·· 21.</p>
          <p>
            Código de prueba <kbd className="otp-demo__kbd">{expected}</kbd>
          </p>
        </div>
        <InputOtp
          data-customize-target=""
          length={length}
          value={code}
          status={status}
          name="code"
          mask={c.mask === true}
          caret={c.caret !== false}
          disabled={c.disabled === true}
          accentColor={c.accentColor as string | undefined}
          inkColor={c.inkColor as string | undefined}
          slotColor={c.slotColor as string | undefined}
          digitColor={c.digitColor as string | undefined}
          dangerColor={c.dangerColor as string | undefined}
          slotSize={c.slotSize as number | undefined}
          gap={c.gap as number | undefined}
          radius={c.radius as number | undefined}
          bounce={c.bounce as number | undefined}
          settle={c.settle as number | undefined}
          rise={c.rise as number | undefined}
          cascade={c.cascade as number | undefined}
          onChange={(value) => {
            setCode(value);
            // Every edit (also the clear at the end of a reject) puts the status back to idle.
            setStatus('idle');
            if (value) setVerdict(null);
            if (value.length < length) {
              window.clearTimeout(timer.current);
              setChecking(false);
            }
          }}
          onComplete={verify}
        />
        <div className="otp-demo__foot">
          <output className="otp-demo__readout" data-state={state} aria-live="polite">
            {readout}
          </output>
          <button type="button" className="mk-button mk-button--tonal mk-button--sm" onClick={resend}>
            <span className="mk-icon" aria-hidden="true">
              refresh
            </span>
            Reenviar código
          </button>
        </div>
      </div>
      <div className="ui-card otp-demo__pin">
        <div>
          <h3>PIN de la app</h3>
          <p className="otp-demo__pin-state" aria-live="polite">
            {pinStatus === 'success' ? (
              <>
                PIN guardado ·{' '}
                <button
                  type="button"
                  className="otp-demo__link"
                  onClick={(event) => {
                    press(event.currentTarget);
                    setPin('');
                    setPinStatus('idle');
                  }}
                >
                  Cambiar
                </button>
              </>
            ) : (
              `${pin.length} de 4 · oculto`
            )}
          </p>
        </div>
        <InputOtp
          length={4}
          mask
          label="PIN de 4 dígitos"
          value={pin}
          status={pinStatus}
          onChange={(value) => {
            setPin(value);
            setPinStatus('idle');
          }}
          onComplete={() => setPinStatus('success')}
        />
      </div>
    </div>
  );
}
