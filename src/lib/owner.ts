import { notFound, redirect } from 'next/navigation';
import { getCurrentUser } from '@/lib/session';

/*
  Who is the owner?  The user whose database row has isOwner = true. Never an email comparison.
  getCurrentUser() reads that row on every request, so a cookie can never claim to be the owner.

  Where the owner check lives (use ALL of them, the menu alone is not protection):
    1. Actions : defineAction(schema, handler, { ownerOnly: true })      -> lib/action.ts
    2. Pages   : const owner = await requireOwner();                      -> at the top of every users page
    3. Menu    : await isOwnerSession()                                   -> only decides if the link is shown
*/

// pages and layouts: not logged in -> login page; logged in but not the owner -> 404
// (a 404 and not "forbidden", so nobody learns that a users page exists)
export async function requireOwner() {
  const user = await getCurrentUser();
  if (!user) redirect('/login');
  if (!user.isOwner) notFound();
  return user;
}

// only for showing or hiding things such as the sidebar link; it is NOT a protection by itself
export async function isOwnerSession() {
  const user = await getCurrentUser();
  return user?.isOwner === true;
}
