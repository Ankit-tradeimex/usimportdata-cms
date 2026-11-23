import 'dotenv/config';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { db } from '@/lib/db';

const env = z
  .object({
    ADMIN_NAME: z.string().min(1, 'ADMIN_NAME is required'),
    ADMIN_EMAIL: z.email('ADMIN_EMAIL must be a valid email'),
    ADMIN_PASSWORD: z.string().min(10, 'ADMIN_PASSWORD must be at least 10 characters'),
  })
  .parse(process.env);

const PAGES = [
  { key: 'home', path: '/' },
  { key: 'about', path: '/about' },
  { key: 'clients', path: '/clients' },
  { key: 'contact-us', path: '/contact-us' },
  { key: 'import', path: '/us-import-data' }, // check this path against your site
  { key: 'export', path: '/us-export-data' }, // check this path against your site
  { key: 'search-live-data', path: '/search-live-data' }, // check this path against your site
  { key: 'terms-of-use', path: '/terms-of-use' },
  { key: 'privacy-policy', path: '/privacy-policy' },
  { key: 'disclaimer', path: '/disclaimer' },
];
const LEGAL_PAGES = ['terms-of-use', 'privacy-policy', 'disclaimer'];

async function seedSite(adminEmail: string) {
  for (const p of PAGES) {
    const page = await db.page.upsert({ where: { key: p.key }, update: {}, create: p });
    // a legal page has one section holding its text
    if (LEGAL_PAGES.includes(p.key)) {
      await db.section.upsert({
        where: { pageId_key: { pageId: page.id, key: 'content' } },
        update: {},
        create: {
          pageId: page.id,
          key: 'content',
          type: 'legal',
          order: 1,
          content: { title: '', effectiveDate: null, intro: '', body: '' },
        },
      });
    }
  }

  await db.setting.upsert({
    where: { id: 1 },
    update: {},
    create: {
      siteName: 'USImportdata',
      defaultMetaTitle: 'USImportdata',
      defaultMetaDescription: 'US import and export data.',
      dashboardLoginUrl: 'https://dashboard.example.com/login', // change these in the CMS later
      dashboardSignupUrl: 'https://dashboard.example.com/signup',
      contactEmail: adminEmail,
      social: [],
    },
  });
}

async function main() {
  const email = env.ADMIN_EMAIL.toLowerCase();
  await seedSite(email);

  const existing = await db.user.findUnique({ where: { email } });

  if (existing) {
    console.log(`User ${email} already exists. Nothing changed.`);
    return;
  }

  const passwordHash = await bcrypt.hash(env.ADMIN_PASSWORD, 12);

  await db.$transaction(async (tx) => {
    const user = await tx.user.create({
      data: { name: env.ADMIN_NAME, email, passwordHash },
    });
    await tx.auditLog.create({
      data: {
        userId: user.id,
        userName: user.name,
        userEmail: user.email,
        action: 'create',
        entity: 'user',
        entityId: String(user.id),
        location: 'Seed script',
        changes: { name: user.name, email: user.email },
      },
    });
  });

  console.log(`Created the first user: ${email}`);
}

main()
  .then(() => db.$disconnect())
  .catch(async (error) => {
    console.error(error);
    await db.$disconnect();
    process.exit(1);
  });
