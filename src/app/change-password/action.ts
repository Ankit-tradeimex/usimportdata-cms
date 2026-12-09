'use server';

import bcrypt from 'bcryptjs';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { z } from 'zod';
import { defineAction } from '@/lib/action';
import { withAudit, writeAudit } from '@/lib/audit';
import { db } from '@/lib/db';
import { hashPassword, passwordSchema } from '@/lib/password';
import { getCurrentTokenHash } from '@/lib/session';

const MAX_FAILURES = 5;
const WINDOW_MS = 15 * 60 * 1000;
const FAILED_ENTITY = 'password_change_failed'; // wrong "current password" tries are logged under this name

const schema = z
  .object({
    currentPassword: z.string().min(1, 'Enter your current password.').max(200),
    newPassword: passwordSchema,
    confirmPassword: z.string(),
  })
  .refine((d) => d.newPassword === d.confirmPassword, {
    path: ['confirmPassword'],
    message: 'The two passwords are not the same.',
  });

const fix = (fieldErrors: Record<string, string>) =>
  ({ ok: false, message: 'Please fix the highlighted fields.', fieldErrors }) as const;

/*
  Every user (the owner too) changes their OWN password here.
  allowMustChange: this is the only action a user with a temporary password may run.
  A good change ends all the other sessions of the user. This browser stays logged in.
*/
export const changePasswordAction = defineAction(
  schema,
  async (input, user) => {
    // too many wrong tries in 15 minutes: stop (a stolen session could otherwise guess the current password)
    const failures = await db.auditLog.count({
      where: {
        userId: user.id,
        entity: FAILED_ENTITY,
        createdAt: { gte: new Date(Date.now() - WINDOW_MS) },
      },
    });
    if (failures >= MAX_FAILURES) {
      return { ok: false, message: 'Too many wrong attempts. Try again in 15 minutes.' };
    }

    const row = await db.user.findUnique({
      where: { id: user.id },
      select: { passwordHash: true },
    });
    if (!row) return { ok: false, message: 'Your session has expired. Please log in again.' };

    if (!(await bcrypt.compare(input.currentPassword, row.passwordHash))) {
      await writeAudit({
        userId: user.id,
        userName: user.name,
        userEmail: user.email,
        action: 'password_change',
        entity: FAILED_ENTITY,
        entityId: String(user.id),
        location: 'Change my password',
        changes: { reason: 'wrong_current_password' },
      });
      return fix({ currentPassword: 'The current password is not correct.' });
    }

    if (input.newPassword === input.currentPassword) {
      return fix({ newPassword: 'Choose a password that is different from the current one.' });
    }

    const passwordHash = await hashPassword(input.newPassword);
    const keep = await getCurrentTokenHash(); // this browser stays logged in

    await withAudit(
      async (tx) => {
        await tx.user.update({
          where: { id: user.id },
          data: { passwordHash, mustChangePassword: false },
        });
        const others = await tx.session.deleteMany({
          where: { userId: user.id, ...(keep ? { tokenHash: { not: keep } } : {}) },
        });
        return others.count;
      },
      {
        user,
        action: 'password_change',
        entity: 'user',
        entityId: String(user.id),
        location: 'Change my password',
        changes: (count) => ({ wasTemporary: user.mustChangePassword, otherSessionsEnded: count }),
      },
    );

    revalidatePath('/', 'layout');
    redirect('/');
  },
  { allowMustChange: true },
);
