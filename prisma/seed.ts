import 'dotenv/config';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { db } from '@/lib/db';
import { DEFAULT_FOLDERS } from '@/lib/media';
import { PAGE_DEFINITIONS, defaultValuesFor } from '../src/lib/page-definitions';
import type { Prisma } from '@/generated/prisma/client';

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
  { key: 'as-featured', path: '/as-featured' },
  { key: 'import', path: '/us-import-data' },
  { key: 'export', path: '/us-export-data' },
  { key: 'search-live-data', path: '/search-live-data' },
  { key: 'ai-search', path: '/ai-search' },
  { key: 'shared', path: '/shared-content' }, // not a real page: it holds content shared by many pages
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
        where: { pageId_key_locale: { pageId: page.id, key: 'content', locale: 'en' } },
        update: {},
        create: {
          pageId: page.id,
          key: 'content',
          locale: 'en',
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
      dashboardLoginUrl: 'https://dashboard.example.com/login', // change these in the CMS later
      dashboardSignupUrl: 'https://dashboard.example.com/signup',
      contactEmail: adminEmail,
      social: [],
    },
  });

  // the site-wide texts, one row per language (English first)
  await db.settingText.upsert({
    where: { locale: 'en' },
    update: {},
    create: {
      locale: 'en',
      status: 'published',
      siteName: 'USImportdata',
      defaultMetaTitle: 'USImportdata',
      defaultMetaDescription: 'US import and export data.',
    },
  });
}

const FEATURED = [
  {
    slug: 'qz',
    name: 'Quartz',
    title: 'Quartz (qz.com)',
    metaTitle: 'Quartz Highlights USImportData',
    sortOrder: 1,
  },
  { slug: 'forbes', name: 'Forbes', title: 'Forbes', metaTitle: null, sortOrder: 2 },
  {
    slug: 'investopedia',
    name: 'Investopedia',
    title: 'Investopedia',
    metaTitle: null,
    sortOrder: 3,
  },
];

async function seedFolders() {
  for (const f of DEFAULT_FOLDERS) {
    await db.mediaFolder.upsert({
      where: { slug: f.value },
      update: {},
      create: { slug: f.value, name: f.label },
    });
  }
}

async function seedPageContent() {
  for (const def of Object.values(PAGE_DEFINITIONS)) {
    const page = await db.page.findUnique({ where: { key: def.key } });
    if (!page) continue;
    for (const [order, s] of def.sections.entries()) {
      await db.section.upsert({
        where: { pageId_key_locale: { pageId: page.id, key: s.key, locale: 'en' } },
        update: {},
        create: {
          pageId: page.id,
          key: s.key,
          type: s.key,
          order,
          locale: 'en',
          content: defaultValuesFor(s) as Prisma.InputJsonValue,
          status: 'published',
        },
      });
    }
    await db.page.update({ where: { id: page.id }, data: { status: 'published' } });
  }
}

// sample entries as DRAFTS, so nothing shows on the live site until you edit and publish them
async function seedFeatured() {
  for (const f of FEATURED) {
    await db.featured.upsert({
      where: { slug: f.slug },
      update: {},
      create: {
        slug: f.slug,
        name: f.name,
        sortOrder: f.sortOrder,
        status: 'draft',
        texts: {
          create: {
            locale: 'en',
            title: f.title,
            summary: 'Sample summary. Replace it in the CMS.',
            metaTitle: f.metaTitle,
          },
        },
      },
    });
  }
}

// The owner is the ONE user who manages other users. The seed creates it only when no owner exists yet.
// It never changes an existing owner (email or password), and it never creates a second owner.
async function seedOwner(email: string) {
  // 1. an owner already exists: touch nothing
  const owner = await db.user.findFirst({ where: { isOwner: true }, select: { email: true } });
  if (owner) {
    console.log(`The owner already exists (${owner.email}). Nothing changed.`);
    return;
  }

  // 2. no owner yet, but a user with this email exists (your existing main user before the flag was set).
  //    The seed does not change it. Mark it as owner once, by hand, with the SQL line below.
  const sameEmail = await db.user.findUnique({ where: { email }, select: { id: true } });
  if (sameEmail) {
    console.log(
      `No owner is set, but a user with ${email} already exists. The seed did not change it.\n` +
        `To make this user the owner, run this once in the SQL editor:\n` +
        `  UPDATE users SET isOwner = true WHERE email = '${email}';`,
    );
    return;
  }

  // 3. no owner and no such user: create the owner
  const passwordHash = await bcrypt.hash(env.ADMIN_PASSWORD, 12);

  try {
    await db.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          name: env.ADMIN_NAME,
          email,
          passwordHash,
          isOwner: true,
          mustChangePassword: false,
        },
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
          changes: { name: user.name, email: user.email, isOwner: true },
        },
      });
    });
  } catch (error) {
    // the unique index on isOwner allows only one owner, even if two seeds run at the same time
    if ((error as { code?: string })?.code === 'P2002') {
      console.log(
        'An owner or a user with this email was created at the same moment. Nothing changed.',
      );
      return;
    }
    throw error;
  }

  console.log(`Created the owner: ${email}`);
}

async function main() {
  const email = env.ADMIN_EMAIL.toLowerCase();
  await seedSite(email);
  await seedPageContent();

  await seedFeatured();

  await seedOwner(email);
}

main()
  .then(() => db.$disconnect())
  .catch(async (error) => {
    console.error(error);
    await db.$disconnect();
    process.exit(1);
  });
