import bcrypt from 'bcryptjs';
import { z } from 'zod';

// the ONE place for the password rules (users module and "change my password" use the same)
export const MIN_PASSWORD_LENGTH = 10;
export const MAX_PASSWORD_BYTES = 72; // bcrypt only reads the first 72 bytes, so longer passwords would be cut silently

export const passwordSchema = z
  .string()
  .min(MIN_PASSWORD_LENGTH, `Use at least ${MIN_PASSWORD_LENGTH} characters.`)
  .refine((p) => Buffer.byteLength(p, 'utf8') <= MAX_PASSWORD_BYTES, {
    message: `The password is too long (${MAX_PASSWORD_BYTES} bytes at most).`,
  });

export const hashPassword = (password: string) => bcrypt.hash(password, 12);
