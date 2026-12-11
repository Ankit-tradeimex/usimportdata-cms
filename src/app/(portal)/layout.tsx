import { redirect } from 'next/navigation';
import PortalShell from '@/components/layout/PortalShell';
import ProofKeeper from '@/components/layout/ProofKeeper';
import { getCurrentUser } from '@/lib/session';

// the real check: every page inside (portal) needs a valid session
export default async function PortalLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();
  if (!user) redirect('/login');

  // a user with a temporary password must choose their own before anything else
  if (user.mustChangePassword) redirect('/change-password');

  return (
    <PortalShell user={{ name: user.name, email: user.email, isOwner: user.isOwner }}>
      <ProofKeeper />
      {children}
    </PortalShell>
  );
}
