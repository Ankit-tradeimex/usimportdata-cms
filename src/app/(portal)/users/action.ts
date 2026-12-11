'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { z } from 'zod';
import { defineAction } from '@/lib/action';
import { diffObjects, withAudit } from '@/lib/audit';
import { db } from '@/lib/db';
import { hashPassword, passwordSchema } from '@/lib/password';

/*
  Every action here is { ownerOnly: true }: defineAction refuses anyone who is not the owner.
  Create, reset password and deactivate / reactivate also need { confirmPassword: true }: the owner types their
  own password again, so a copied login cookie alone cannot take over accounts.
  NOTHING in this file ever writes isOwner. Never set it to false either: the column is unique,
  so only NULL (the default) can be shared by many users.
*/

const idSchema = z.coerce.number().int().positive();
const nameSchema = z
  .string()
  .trim()
  .min(2, 'Please enter the name.')
  .max(120, 'Use at most 120 characters.');
const emailSchema = z
  .string()
  .transform((s) => s.trim().toLowerCase())
  .pipe(z.email('Please enter a valid email address.').max(190, 'Use at most 190 characters.'));

const EMAIL_TAKEN = {
  ok: false,
  message: 'Please fix the highlighted fields.',
  fieldErrors: { email: 'This email is already used.' },
} as const;

const isUniqueError = (error: unknown) => (error as { code?: string })?.code === 'P2002';

/* ---------- add a user ---------- */
export const createUserAction = defineAction(
  z.object({ name: nameSchema, email: emailSchema, password: passwordSchema }),
  async (input, owner) => {
    const exists = await db.user.findUnique({
      where: { email: input.email },
      select: { id: true },
    });
    if (exists) return EMAIL_TAKEN;

    const passwordHash = await hashPassword(input.password);

    try {
      await withAudit(
        (tx) =>
          tx.user.create({
            // mustChangePassword: the person must choose their own password at the first login
            data: { name: input.name, email: input.email, passwordHash, mustChangePassword: true },
          }),
        {
          user: owner,
          action: 'create',
          entity: 'user',
          entityId: (u) => String(u.id),
          location: 'Users > Add user',
          changes: (u) => ({ name: u.name, email: u.email, mustChangePassword: true }),
        },
      );
    } catch (error) {
      if (isUniqueError(error)) return EMAIL_TAKEN; // two people added the same email at the same moment
      throw error;
    }

    revalidatePath('/users');
    redirect('/users');
  },
  { ownerOnly: true, confirmPassword: true },
);

/* ---------- edit name and email ---------- */
export const updateUserAction = defineAction(
  z.object({ id: idSchema, name: nameSchema, email: emailSchema }),
  async (input, owner) => {
    const target = await db.user.findUnique({ where: { id: input.id } });
    if (!target) return { ok: false, message: 'This user was not found.' };

    if (input.email !== target.email) {
      const taken = await db.user.findUnique({
        where: { email: input.email },
        select: { id: true },
      });
      if (taken && taken.id !== target.id) return EMAIL_TAKEN;
    }

    const changes = diffObjects(
      { name: target.name, email: target.email },
      { name: input.name, email: input.email },
    );
    if (Object.keys(changes).length === 0) return { message: 'Nothing to save. No changes.' };

    try {
      await withAudit(
        (tx) =>
          tx.user.update({
            where: { id: target.id },
            data: { name: input.name, email: input.email },
          }),
        {
          user: owner,
          action: 'update',
          entity: 'user',
          entityId: String(target.id),
          location: 'Users > Edit user',
          changes,
        },
      );
    } catch (error) {
      if (isUniqueError(error)) return EMAIL_TAKEN;
      throw error;
    }

    revalidatePath('/users');
    revalidatePath(`/users/${target.id}`);
    return { message: 'User saved.' };
  },
  { ownerOnly: true },
);

/* ---------- reset a password (the user must choose a new one at the next login) ---------- */
export const resetPasswordAction = defineAction(
  z.object({ id: idSchema, password: passwordSchema }),
  async (input, owner) => {
    const target = await db.user.findUnique({ where: { id: input.id } });
    if (!target) return { ok: false, message: 'This user was not found.' };
    if (target.isOwner === true) {
      return {
        ok: false,
        message:
          'The owner password is changed on the "Change my password" page, or with the owner:reset-password script.',
      };
    }

    const passwordHash = await hashPassword(input.password);

    // new password, forced change, all sessions ended and the audit row: all or nothing
    const ended = await withAudit(
      async (tx) => {
        await tx.user.update({
          where: { id: target.id },
          data: { passwordHash, mustChangePassword: true },
        });
        const sessions = await tx.session.deleteMany({ where: { userId: target.id } });
        return sessions.count;
      },
      {
        user: owner,
        action: 'password_reset',
        entity: 'user',
        entityId: String(target.id),
        location: 'Users > Reset password',
        changes: (count) => ({ mustChangePassword: true, sessionsEnded: count }),
      },
    );

    revalidatePath('/users');
    revalidatePath(`/users/${target.id}`);
    return {
      message: `Password reset. ${ended} session(s) ended. The user must choose a new password at the next login.`,
    };
  },
  { ownerOnly: true, confirmPassword: true },
);

/* ---------- deactivate / reactivate (users are never deleted) ---------- */
export const setActiveAction = defineAction(
  z.object({ id: idSchema, active: z.enum(['true', 'false']).transform((v) => v === 'true') }),
  async (input, owner) => {
    const target = await db.user.findUnique({ where: { id: input.id } });
    if (!target) return { ok: false, message: 'This user was not found.' };
    if (target.isOwner === true && !input.active) {
      return { ok: false, message: 'The owner cannot be deactivated.' };
    }
    if (target.active === input.active) return { message: 'Nothing to change.' };

    // deactivating also ends every session of that user, so they are logged out at once
    const ended = await withAudit(
      async (tx) => {
        await tx.user.update({ where: { id: target.id }, data: { active: input.active } });
        if (input.active) return 0;
        const sessions = await tx.session.deleteMany({ where: { userId: target.id } });
        return sessions.count;
      },
      {
        user: owner,
        action: input.active ? 'reactivate' : 'deactivate',
        entity: 'user',
        entityId: String(target.id),
        location: input.active ? 'Users > Reactivate' : 'Users > Deactivate',
        changes: (count) => ({
          active: { from: target.active, to: input.active },
          sessionsEnded: count,
        }),
      },
    );

    revalidatePath('/users');
    revalidatePath(`/users/${target.id}`);
    return {
      message: input.active
        ? 'User reactivated. They can log in again.'
        : `User deactivated. ${ended} session(s) ended.`,
    };
  },
  { ownerOnly: true, confirmPassword: true },
);
