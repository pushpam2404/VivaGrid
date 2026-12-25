import { Suspense } from 'react';
import { LoadPage } from '@/features/load/LoadPage';

export const metadata = { title: "Each examiner’s share · VivaGrid" };

async function LoadRouteInner({
  params,
}: {
  params: Promise<{ roundId: string }>;
}) {
  const { roundId } = await params;
  return <LoadPage roundId={roundId} />;
}

export default function LoadRoute({
  params,
}: {
  params: Promise<{ roundId: string }>;
}) {
  return (
    <Suspense fallback={null}>
      <LoadRouteInner params={params} />
    </Suspense>
  );
}
