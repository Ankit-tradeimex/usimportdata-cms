import { notFound } from 'next/navigation';
import FeaturedEditorPage from '../FeaturedEditorPage';

export default async function EditFeaturedPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ lang?: string }>;
}) {
  const id = Number((await params).id);
  if (!Number.isInteger(id) || id < 1) notFound();
  return <FeaturedEditorPage id={id} lang={(await searchParams).lang} />;
}
