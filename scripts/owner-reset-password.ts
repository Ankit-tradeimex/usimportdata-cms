/*
  Resets the OWNER's password. Run it on the server, in the project folder:

      npm run owner:reset-password

  You need server access and the project's .env (DATABASE_URL). There is no page for this on purpose.
  It asks for the new password (hidden), checks it, saves it, ends ALL of the owner's sessions
  and writes an audit entry (action: password_reset).
*/
import 'dotenv/config';
import os from 'node:os';
import bcrypt from 'bcryptjs';
import { db } from '@/lib/db';

const MIN_LENGTH = 10; // same rule as everywhere else
const MAX_BYTES = 72; // bcrypt only reads the first 72 bytes, so longer passwords would be cut silently

// asks a question and returns the typed answer; the typed characters are not shown when `hidden` is true
function ask(question: string, hidden: boolean): Promise<string> {
  return new Promise((resolve) => {
    const stdin = process.stdin;
    if (!stdin.isTTY) {
      console.error('Please run this command in a terminal (it needs to read what you type).');
      process.exit(1);
    }

    process.stdout.write(question);
    let value = '';
    stdin.setRawMode(true);
    stdin.resume();
    stdin.setEncoding('utf8');

    const onData = (chunk: string) => {
      for (const ch of chunk) {
        if (ch === '\r' || ch === '\n') {
          stdin.setRawMode(false);
          stdin.pause();
          stdin.removeListener('data', onData);
          process.stdout.write('\n');
          resolve(value);
          return;
        }
        if (ch === '\u0003') {
          // Ctrl+C
          process.stdout.write('\nCancelled. Nothing was changed.\n');
          process.exit(130);
        }
        if (ch === '\u007f' || ch === '\b') {
          value = value.slice(0, -1); // backspace
          continue;
        }
        value += ch;
        if (!hidden) process.stdout.write(ch);
      }
    };
    stdin.on('data', onData);
  });
}

async function main() {
  const owner = await db.user.findFirst({
    where: { isOwner: true },
    select: { id: true, name: true, email: true },
  });

  if (!owner) {
    console.error(
      'No owner found. Run "npx prisma db seed" to create one, or mark your main user with the SQL line:\n' +
        "  UPDATE users SET isOwner = true WHERE email = 'YOUR_ADMIN_EMAIL';",
    );
    process.exitCode = 1;
    return;
  }

  console.log(`Owner account: ${owner.name} <${owner.email}>`);
  const confirm = await ask('Type RESET to set a new password for this account: ', false);
  if (confirm.trim() !== 'RESET') {
    console.log('Cancelled. Nothing was changed.');
    return;
  }

  const password = await ask(`New password (at least ${MIN_LENGTH} characters): `, true);
  const again = await ask('Type the new password again: ', true);

  if (password !== again) {
    console.error('The two passwords are not the same. Nothing was changed.');
    process.exitCode = 1;
    return;
  }
  if (password.length < MIN_LENGTH) {
    console.error(`The password must have at least ${MIN_LENGTH} characters. Nothing was changed.`);
    process.exitCode = 1;
    return;
  }
  if (Buffer.byteLength(password, 'utf8') > MAX_BYTES) {
    console.error(`The password is too long (more than ${MAX_BYTES} bytes). Nothing was changed.`);
    process.exitCode = 1;
    return;
  }

  const passwordHash = await bcrypt.hash(password, 12);
  let serverUser = 'unknown';
  try {
    serverUser = os.userInfo().username;
  } catch {
    /* keep "unknown" */
  }

  // password, sessions and audit entry are saved together: all or nothing
  const ended = await db.$transaction(async (tx) => {
    await tx.user.update({
      where: { id: owner.id },
      // the owner chose this password on the server, so no forced change; active is set in case it was switched off by hand
      data: { passwordHash, mustChangePassword: false, active: true },
    });

    const sessions = await tx.session.deleteMany({ where: { userId: owner.id } });

    await tx.auditLog.create({
      data: {
        userId: owner.id,
        userName: owner.name,
        userEmail: owner.email,
        action: 'password_reset',
        entity: 'user',
        entityId: String(owner.id),
        location: `Script owner:reset-password (server user: ${serverUser})`,
        changes: { by: 'script', sessionsEnded: sessions.count },
        userAgent: 'cli: owner:reset-password',
      },
    });

    return sessions.count;
  });

  console.log(`Done. The owner password was changed and ${ended} session(s) were ended.`);
  console.log('Log in again with the new password.');
}

main()
  .then(() => db.$disconnect())
  .catch(async (error) => {
    console.error(error);
    await db.$disconnect();
    process.exit(1);
  });
