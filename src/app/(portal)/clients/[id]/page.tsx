import { notFound } from 'next/navigation';
import ClientEditorPage from '../ClientEditorPage';

export default async function EditClientPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ lang?: string }>;
}) {
  const id = Number((await params).id);
  if (!Number.isInteger(id) || id < 1) notFound();
  return <ClientEditorPage id={id} lang={(await searchParams).lang} />;
}
