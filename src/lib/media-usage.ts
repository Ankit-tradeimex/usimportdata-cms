import { db } from '@/lib/db';

// where each image is used: Map<imageId, ["SEO", "Site Settings", ...]>
export async function getMediaUsage(ids: number[]) {
  const found = new Map<number, Set<string>>();
  if (ids.length === 0) return new Map<number, string[]>();

  const add = (id: number | null, label: string) => {
    if (id === null || !ids.includes(id)) return;
    if (!found.has(id)) found.set(id, new Set());
    found.get(id)!.add(label);
  };

  const [seo, settings, featured, clients] = await Promise.all([
    db.seo.findMany({ where: { ogImageId: { in: ids } }, select: { ogImageId: true } }),
    db.setting.findMany({
      where: {
        OR: [
          { logoLightId: { in: ids } },
          { logoDarkId: { in: ids } },
          { defaultOgImageId: { in: ids } },
        ],
      },
      select: { logoLightId: true, logoDarkId: true, defaultOgImageId: true },
    }),
    db.featured.findMany({
      where: { OR: [{ logoId: { in: ids } }, { imageId: { in: ids } }] },
      select: { logoId: true, imageId: true },
    }),
    db.client.findMany({ where: { logoId: { in: ids } }, select: { logoId: true } }),
  ]);

  seo.forEach((s) => add(s.ogImageId, 'SEO'));
  settings.forEach((s) =>
    [s.logoLightId, s.logoDarkId, s.defaultOgImageId].forEach((i) => add(i, 'Site Settings')),
  );
  featured.forEach((f) => [f.logoId, f.imageId].forEach((i) => add(i, 'As Featured')));
  clients.forEach((c) => add(c.logoId, 'Happy Clients'));

  return new Map([...found].map(([id, labels]) => [id, [...labels]]));
}
