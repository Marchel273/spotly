import { Suspense } from 'react';
import { WorkspaceSkeleton } from '@/components/SkeletonLoaders';
import TripWorkspaceClient from '@/components/workspace/TripWorkspaceClient';

async function TripWorkspaceLoader({
  params,
}: {
  params: Promise<{ inviteCode: string }>;
}) {
  const { inviteCode } = await params;
  return <TripWorkspaceClient inviteCode={inviteCode} />;
}

export default function TripWorkspacePage({
  params,
}: {
  params: Promise<{ inviteCode: string }>;
}) {
  return (
    <Suspense fallback={<WorkspaceSkeleton />}>
      <TripWorkspaceLoader params={params} />
    </Suspense>
  );
}
