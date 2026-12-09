'use client';

import { useState } from 'react';
import { Check, Copy, Eye, EyeOff, Wand2 } from 'lucide-react';
import { useFormContext } from './Form';
import { inputClass } from './styles';

type Props = {
  name: string;
  label: string;
  hint?: string;
  required?: boolean;
  autoComplete?: 'new-password' | 'current-password';
  generate?: boolean; // adds a "Generate" button (for a temporary password you will tell to someone)
};

// letters and digits without look-alikes (no 0 O 1 l I)
const CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789';
function randomPassword(length = 16) {
  const bytes = new Uint32Array(length);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => CHARS[b % CHARS.length]).join('');
}

const small =
  'flex h-12 shrink-0 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 text-sm font-medium text-slate-700 transition hover:bg-slate-50';

export default function PasswordField({
  name,
  label,
  hint,
  required,
  autoComplete = 'new-password',
  generate,
}: Props) {
  const { errors } = useFormContext();
  const [value, setValue] = useState('');
  const [show, setShow] = useState(false);
  const [copied, setCopied] = useState(false);
  const error = errors[name];

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      /* clipboard blocked: nothing to do */
    }
  };

  return (
    <div>
      <label htmlFor={name} className="mb-1.5 block text-sm font-medium text-slate-700">
        {label}
        {required && <span className="text-brand-red"> *</span>}
      </label>

      <div className="flex gap-2">
        <input
          id={name}
          name={name}
          type={show ? 'text' : 'password'}
          value={value}
          onChange={(e) => setValue(e.target.value)}
          autoComplete={autoComplete}
          aria-invalid={!!error}
          aria-describedby={error ? `${name}-error` : undefined}
          className={`${inputClass} h-12 min-w-0 flex-1`}
        />
        <button
          type="button"
          onClick={() => setShow((s) => !s)}
          className={small}
          aria-label={show ? 'Hide password' : 'Show password'}
        >
          {show ? (
            <EyeOff className="h-4 w-4" aria-hidden="true" />
          ) : (
            <Eye className="h-4 w-4" aria-hidden="true" />
          )}
        </button>
        {generate && (
          <button
            type="button"
            onClick={() => {
              setValue(randomPassword());
              setShow(true);
            }}
            className={small}
          >
            <Wand2 className="h-4 w-4" aria-hidden="true" />
            Generate
          </button>
        )}
        {generate && value && (
          <button type="button" onClick={copy} className={small} aria-label="Copy password">
            {copied ? (
              <Check className="h-4 w-4 text-emerald-600" aria-hidden="true" />
            ) : (
              <Copy className="h-4 w-4" aria-hidden="true" />
            )}
          </button>
        )}
      </div>

      {error ? (
        <p id={`${name}-error`} role="alert" className="mt-1.5 text-sm text-brand-red">
          {error}
        </p>
      ) : hint ? (
        <p className="mt-1.5 text-xs text-slate-500">{hint}</p>
      ) : null}
    </div>
  );
}
