import { redirect } from 'next/navigation';
import PortalShell from '@/components/layout/PortalShell';
import { getCurrentUser } from '@/lib/session';

// the real check: every page inside (portal) needs a valid session
export default async function PortalLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();
  if (!user) redirect('/login');
  return <PortalShell user={{ name: user.name, email: user.email }}>{children}</PortalShell>;
}
