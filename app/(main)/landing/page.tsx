// Displays the post-authentication group and personal-space chooser.
import { getCurrentUser } from "@/lib/auth/getCurrentUser";
import { listMyGroups } from "@/lib/features/groups/group.service";
import { env } from "@/lib/config/env";
import { LandingClient } from "@/components/landing/LandingClient";

export default async function LandingPage() { const user = await getCurrentUser(); const groups = await listMyGroups(user.id); return <LandingClient username={user.username} initialGroups={groups} codeLength={env.GROUP_CODE_LENGTH} />; }
