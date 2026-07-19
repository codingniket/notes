// Displays a member-only group note map.
import { getCurrentUser } from "@/lib/auth/getCurrentUser";
import { publicMapConfig } from "@/lib/config/env";
import { requireGroupMembership } from "@/lib/features/groups/group.service";
import { MapView } from "@/components/map/MapView";
import { Suspense } from "react";
export default async function GroupPage({ params }: { params: Promise<{ groupId: string }> }) { const user = await getCurrentUser(); const { groupId } = await params; const group = await requireGroupMembership(user.id, groupId); return <Suspense fallback={<div className="min-h-dvh bg-muted" />}><MapView config={publicMapConfig} scope="group" groupId={groupId} title={group.name} /></Suspense>; }
