import { mkdir, unlink, writeFile } from 'node:fs/promises';
import path from 'node:path';

/*
  DEVELOPMENT STORAGE: files are saved in public/uploads.
  For production, replace the bodies of saveFile and removeFile with calls to
  Cloudflare R2, S3 or Vercel Blob. Nothing else in the project needs to change.
*/
const ROOT = path.join(process.cwd(), 'public', 'uploads');

// saves a file and returns the address to store in the database
export async function saveFile(key: string, data: Buffer): Promise<string> {
  const target = path.join(ROOT, key);
  if (!target.startsWith(ROOT)) throw new Error('Invalid file key');
  await mkdir(path.dirname(target), { recursive: true });
  await writeFile(target, data);
  return `/uploads/${key}`;
}

export async function removeFile(url: string) {
  if (!url.startsWith('/uploads/')) return; // not one of ours
  const target = path.join(ROOT, url.slice('/uploads/'.length));
  if (!target.startsWith(ROOT)) return;
  await unlink(target).catch(() => {}); // already gone is fine
}
