// Redirects the root route to the signed-in landing screen.
import { redirect } from "next/navigation";

export default function HomePage() { redirect("/landing"); }
