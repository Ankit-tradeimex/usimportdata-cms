import { db } from '@/lib/db';
import type { PickerImage } from '@/lib/media-rules';

export async function getPickerImages(): Promise<PickerImage[]> {
  return db.media.findMany({
    where: { deletedAt: null },
    orderBy: { createdAt: 'desc' },
    take: 300,
    select: {
      id: true,
      url: true,
      fileName: true,
      altText: true,
      mime: true,
      width: true,
      height: true,
      size: true,
      folder: true,
    },
  });
}
