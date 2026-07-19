// Displays account settings for the authenticated user.
import { getCurrentUser } from "@/lib/auth/getCurrentUser";
import { ProfileForm } from "@/components/profile/ProfileForm";
export default async function ProfilePage() { const user = await getCurrentUser(); return <ProfileForm user={user} />; }
