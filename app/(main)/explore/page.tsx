// Displays the authenticated user's private note map.
import { publicMapConfig } from "@/lib/config/env";
import { MapView } from "@/components/map/MapView";
import { Suspense } from "react";
export default function ExplorePage() { return <Suspense fallback={<div className="min-h-dvh bg-muted" />}><MapView config={publicMapConfig} scope="explore" title="My wandering map" /></Suspense>; }
