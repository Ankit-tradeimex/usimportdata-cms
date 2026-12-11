import { unstable_rethrow } from 'next/navigation';
import { z } from 'zod';
import { confirmOwnPassword } from '@/lib/reauth';
import { getCurrentUser } from '@/lib/session';
import type { FormState } from '@/types/form';

type User = NonNullable<Awaited<ReturnType<typeof getCurrentUser>>>;

// FormData -> object. A name like "partners.0.country" becomes { partners: [{ country }] }.
// A plain name that appears more than once becomes an array.
function formToObject(formData: FormData) {
  const out: Record<string, unknown> = {};

  for (const key of new Set(formData.keys())) {
    const all = formData.getAll(key);
    const value = all.length > 1 ? all : all[0];

    const path = key.split('.');
    let node: Record<string, unknown> = out;
    for (let i = 0; i < path.length; i++) {
      const part = path[i];
      if (i === path.length - 1) {
        node[part] = value;
        break;
      }
      let child = node[part];
      if (typeof child !== 'object' || child === null) {
        child = /^\d+$/.test(path[i + 1]) ? [] : {}; // a number next means this level is a list
        node[part] = child;
      }
      node = child as Record<string, unknown>;
    }
  }
  return out;
}

// Zod issues -> { "title": "Title is required", "items.0.name": "..." } (first message per field)
function toFieldErrors(error: z.ZodError) {
  const out: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = issue.path.map(String).join('.') || '_form';
    if (!(key in out)) out[key] = issue.message;
  }
  return out;
}

/*
  Builds a server action for a form.

  export const saveThing = defineAction(schema, async (input, user) => {
    await withAudit(...);               // your change
    return { message: "Saved." };       // optional, "Saved." is the default
  });

  Options (third argument):
    { ownerOnly: true }        only the owner may run it (user management)
    { allowMustChange: true }  also allowed while the user still has a temporary password (change-password only)
    { confirmPassword: true }  the form must send the user's own password in a field named "confirmPassword"
                               (for dangerous actions: a valid login alone is not enough)
  Owner-only action (user management), pass { ownerOnly: true } as the third argument:
  export const addUser = defineAction(schema, async (input, user) => { ... }, { ownerOnly: true });
*/
export function defineAction<S extends z.ZodType>(
  schema: S,
  handler: (input: z.output<S>, user: User) => Promise<Partial<FormState> | void>,
  options: { ownerOnly?: boolean; allowMustChange?: boolean; confirmPassword?: boolean } = {},
) {
  return async (_prev: FormState, formData: FormData): Promise<FormState> => {
    // 1. who is calling? (every action must check this itself)
    const user = await getCurrentUser();
    if (!user) return { ok: false, message: 'Your session has expired. Please log in again.' };

    // 1a. a user with a temporary password must change it first. Only the change-password action is allowed.
    if (user.mustChangePassword && !options.allowMustChange) {
      return { ok: false, message: 'You must change your temporary password first.' };
    }

    // 1b. owner-only actions (user management): checked here on the server, before anything else happens
    if (options.ownerOnly && !user.isOwner) {
      console.warn(`Blocked: ${user.email} tried an owner-only action.`);
      return { ok: false, message: 'Only the owner can do this.' };
    }

    // 2. is the input valid?
    const parsed = schema.safeParse(formToObject(formData));
    if (!parsed.success) {
      return {
        ok: false,
        message: 'Please fix the highlighted fields.',
        fieldErrors: toFieldErrors(parsed.error),
      };
    }

    // 2a. dangerous actions: the person must type their own password again
    if (options.confirmPassword) {
      const check = await confirmOwnPassword(user, String(formData.get('confirmPassword') ?? ''));
      if (!check.ok) {
        return {
          ok: false,
          message: check.message,
          fieldErrors: { confirmPassword: check.message },
        };
      }
    }

    // 3. do the change
    try {
      const result = (await handler(parsed.data, user)) as Partial<FormState> | undefined;
      return { ok: true, message: 'Saved.', ...(result ?? {}) };
    } catch (error) {
      unstable_rethrow(error); // lets redirect() and notFound() work inside a handler
      console.error(error);
      return { ok: false, message: 'Something went wrong. Nothing was saved.' };
    }
  };
}
