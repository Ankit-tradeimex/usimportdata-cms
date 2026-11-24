'use client';

import { useState } from 'react';
import { useFormContext } from './Form';
import { inputClass } from './styles';

type Base = { name: string; label: string; hint?: string; required?: boolean };

// label, the box, then the error (or the hint)
function Shell({
  name,
  label,
  hint,
  required,
  counter,
  children,
}: Base & { counter?: React.ReactNode; children: React.ReactNode }) {
  const { errors } = useFormContext();
  const error = errors[name];
  return (
    <div>
      <div className="mb-1.5 flex items-end justify-between gap-3">
        <label htmlFor={name} className="text-sm font-medium text-slate-700">
          {label}
          {required && <span className="text-brand-red"> *</span>}
        </label>
        {counter}
      </div>
      {children}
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

// "12/60", turns red past the limit. It only warns, it never blocks typing.
function Counter({ length, max }: { length: number; max: number }) {
  return (
    <span
      className={`text-xs tabular-nums ${length > max ? 'font-semibold text-brand-red' : 'text-slate-400'}`}
    >
      {length}/{max}
    </span>
  );
}

/* ---------- text (also email, url, number, date) ---------- */
type TextFieldProps = Base & {
  defaultValue?: string | null;
  type?: 'text' | 'email' | 'url' | 'number' | 'date';
  placeholder?: string;
  maxLength?: number;
};

export function TextField({
  name,
  label,
  hint,
  required,
  defaultValue,
  type = 'text',
  placeholder,
  maxLength,
}: TextFieldProps) {
  const { errors } = useFormContext();
  const [length, setLength] = useState(defaultValue?.length ?? 0);
  const error = errors[name];
  return (
    <Shell
      name={name}
      label={label}
      hint={hint}
      required={required}
      counter={maxLength ? <Counter length={length} max={maxLength} /> : undefined}
    >
      <input
        id={name}
        name={name}
        type={type}
        defaultValue={defaultValue ?? ''}
        placeholder={placeholder}
        onInput={(e) => setLength(e.currentTarget.value.length)}
        aria-invalid={!!error}
        aria-describedby={error ? `${name}-error` : undefined}
        className={`${inputClass} h-12`}
      />
    </Shell>
  );
}

/* ---------- long text ---------- */
type TextAreaFieldProps = Base & {
  defaultValue?: string | null;
  placeholder?: string;
  maxLength?: number;
  rows?: number;
};

export function TextAreaField({
  name,
  label,
  hint,
  required,
  defaultValue,
  placeholder,
  maxLength,
  rows = 4,
}: TextAreaFieldProps) {
  const { errors } = useFormContext();
  const [length, setLength] = useState(defaultValue?.length ?? 0);
  const error = errors[name];
  return (
    <Shell
      name={name}
      label={label}
      hint={hint}
      required={required}
      counter={maxLength ? <Counter length={length} max={maxLength} /> : undefined}
    >
      <textarea
        id={name}
        name={name}
        rows={rows}
        defaultValue={defaultValue ?? ''}
        placeholder={placeholder}
        onInput={(e) => setLength(e.currentTarget.value.length)}
        aria-invalid={!!error}
        aria-describedby={error ? `${name}-error` : undefined}
        className={`${inputClass} py-3 leading-relaxed`}
      />
    </Shell>
  );
}

/* ---------- select ---------- */
type SelectFieldProps = Base & {
  options: { value: string; label: string }[];
  defaultValue?: string | null;
  placeholder?: string; // adds an empty first choice
};

export function SelectField({
  name,
  label,
  hint,
  required,
  options,
  defaultValue,
  placeholder,
}: SelectFieldProps) {
  const { errors } = useFormContext();
  const error = errors[name];
  return (
    <Shell name={name} label={label} hint={hint} required={required}>
      <select
        id={name}
        name={name}
        defaultValue={defaultValue ?? ''}
        aria-invalid={!!error}
        aria-describedby={error ? `${name}-error` : undefined}
        className={`${inputClass} h-12`}
      >
        {placeholder && <option value="">{placeholder}</option>}
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </Shell>
  );
}

/* ---------- on / off switch ---------- */
type SwitchFieldProps = { name: string; label: string; hint?: string; defaultChecked?: boolean };

export function SwitchField({ name, label, hint, defaultChecked }: SwitchFieldProps) {
  return (
    <label className="flex cursor-pointer items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white px-4 py-3">
      <span>
        <span className="block text-sm font-medium text-slate-700">{label}</span>
        {hint && <span className="block text-xs text-slate-500">{hint}</span>}
      </span>
      <span className="relative inline-flex shrink-0">
        <input
          type="checkbox"
          name={name}
          defaultChecked={defaultChecked}
          className="peer sr-only"
        />
        <span className="h-6 w-11 rounded-full bg-slate-300 transition peer-checked:bg-brand-navy peer-focus-visible:ring-4 peer-focus-visible:ring-brand-navy/20" />
        <span className="absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-white shadow transition peer-checked:translate-x-5" />
      </span>
    </label>
  );
}
