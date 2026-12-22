import { Suspense } from "react";
import { TeamDetailManager } from "@/components/player/TeamDetailManager";

async function TeamContent({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  return (
    <div className="max-w-7xl mx-auto">
      <TeamDetailManager teamId={id} />
    </div>
  );
}

export default function TeamDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="max-w-7xl mx-auto p-8 text-muted-foreground animate-pulse">
          Chargement de l&apos;équipe...
        </div>
      }
    >
      <TeamContent params={params} />
    </Suspense>
  );
}
