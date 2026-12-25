import { Suspense } from 'react';
import { NoticesPage } from '@/features/notices/NoticesPage';

export const metadata = { title: "Messages · VivaGrid" };

async function NoticesRouteInner({
  params,
}: {
  params: Promise<{ roundId: string }>;
}) {
  const { roundId } = await params;
  return <NoticesPage roundId={roundId} />;
}

export default function NoticesRoute({
  params,
}: {
  params: Promise<{ roundId: string }>;
}) {
  return (
    <Suspense fallback={null}>
      <NoticesRouteInner params={params} />
    </Suspense>
  );
}
