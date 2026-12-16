import 'dotenv/config';
import { db } from '@/lib/db';
import { runCleanup } from '@/lib/cleanup';

// manual run: npm run db:cleanup
// The CMS also runs the same cleanup automatically, once a day, after a save.
runCleanup()
  .then(async (result) => {
    console.log('Cleanup done:', result);
    await db.$disconnect();
  })
  .catch(async (error) => {
    console.error(error);
    await db.$disconnect();
    process.exit(1);
  });
