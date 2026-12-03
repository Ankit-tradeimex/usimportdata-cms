import { db } from '@/lib/db';
import { mediaProblem, type MediaRules } from '@/lib/media-rules';

// null when fine (or when nothing was chosen), otherwise the message for the field
export async function checkMedia(
  id: number | undefined,
  rules: MediaRules,
): Promise<string | null> {
  if (id === undefined) return null;
  const media = await db.media.findFirst({ where: { id, deletedAt: null } });
  if (!media) return 'That image no longer exists';
  return mediaProblem(media, rules);
}

