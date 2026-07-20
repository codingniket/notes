// Renders live movement, synchronized exact-coordinate markers, and proximity checks.
"use client";

import "maplibre-gl/dist/maplibre-gl.css";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import Map, { Marker, NavigationControl, type MapLayerMouseEvent, type MapRef } from "react-map-gl/maplibre";
import { ArrowLeft, Crosshair, LocateFixed, MapPin, Navigation, Plus, StickyNote } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Joystick } from "@/components/map/Joystick";
import { ArrivalDialog } from "@/components/map/ArrivalDialog";
import { NoteForm } from "@/components/notes/NoteForm";
import { CoordinateNoteList } from "@/components/notes/CoordinateNoteList";
import { coordinatesMatch, movePositionMeters, type Coordinate } from "@/lib/utils/coordinates";
import { distanceMeters } from "@/lib/utils/distance";
import { OPEN_NOTE_COMPOSER_EVENT } from "@/lib/utils/ui-events";
import type { MapConfig, NoteGroup } from "@/types/app";

const POP_START_FREQUENCY_HZ = 520;
const POP_END_FREQUENCY_HZ = 1040;
const POP_DURATION_SECONDS = 0.24;
const POP_VOLUME = 0.28;
const NOTE_SYNC_INTERVAL_MS = 5_000;
const LOCATION_OPTIONS: PositionOptions = { enableHighAccuracy: true, maximumAge: 0, timeout: 15_000 };

function emitArrivalPop(context: AudioContext) {
  const oscillator = context.createOscillator();
  const gain = context.createGain();
  const now = context.currentTime;
  oscillator.type = "sine";
  oscillator.frequency.setValueAtTime(POP_START_FREQUENCY_HZ, now);
  oscillator.frequency.exponentialRampToValueAtTime(POP_END_FREQUENCY_HZ, now + POP_DURATION_SECONDS);
  gain.gain.setValueAtTime(POP_VOLUME, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + POP_DURATION_SECONDS);
  oscillator.connect(gain);
  gain.connect(context.destination);
  oscillator.start(now);
  oscillator.stop(now + POP_DURATION_SECONDS);
}

function locationErrorMessage(error: GeolocationPositionError) {
  if (error.code === 1) return "Location permission was denied. Allow it in the browser, then try again.";
  if (error.code === 2) return "Your location is temporarily unavailable. The last known position will stay on the map.";
  return "Finding your location took too long. Check your signal, then try again.";
}

export function MapView({ config, scope, groupId, title }: { config: MapConfig; scope: "group" | "explore"; groupId?: string; title: string }) {
  const searchParams = useSearchParams();
  const mapRef = useRef<MapRef | null>(null);
  const latestLivePosition = useRef<Coordinate | null>(null);
  const refreshController = useRef<AbortController | null>(null);
  const inside = useRef(new Set<string>());
  const audioContext = useRef<AudioContext | null>(null);
  const pendingPop = useRef(false);
  const [activePosition, setActivePosition] = useState<Coordinate | null>(null);
  const [livePosition, setLivePosition] = useState<Coordinate | null>(null);
  const [following, setFollowing] = useState(true);
  const [locationError, setLocationError] = useState("");
  const [groups, setGroups] = useState<NoteGroup[]>([]);
  const [compose, setCompose] = useState(searchParams.get("compose") === "1");
  const [allowDuplicate, setAllowDuplicate] = useState(false);
  const [selectedGroup, setSelectedGroup] = useState<NoteGroup | null>(null);
  const [arrival, setArrival] = useState<NoteGroup | null>(null);
  const query = useMemo(() => new URLSearchParams({ scope, ...(groupId ? { groupId } : {}) }).toString(), [scope, groupId]);

  const applyGpsPosition = useCallback((next: Coordinate, resetToGps = false) => {
    const previous = latestLivePosition.current;
    latestLivePosition.current = next;
    setLivePosition(next);
    setLocationError("");
    setActivePosition((current) => {
      if (resetToGps || !current || !previous) return next;
      return {
        latitude: current.latitude + next.latitude - previous.latitude,
        longitude: current.longitude + next.longitude - previous.longitude
      };
    });
    if (resetToGps) setFollowing(true);
  }, []);

  const requestLocation = useCallback((resetToGps = true) => {
    setLocationError("");
    if (!navigator.geolocation) {
      setLocationError("This browser does not provide location access.");
      return;
    }
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => applyGpsPosition({ latitude: coords.latitude, longitude: coords.longitude }, resetToGps),
      (error) => setLocationError(locationErrorMessage(error)),
      LOCATION_OPTIONS
    );
  }, [applyGpsPosition]);

  const refresh = useCallback(async () => {
    if (refreshController.current) return;
    const controller = new AbortController();
    refreshController.current = controller;
    try {
      const response = await fetch(`/api/notes/grouped?${query}`, { cache: "no-store", signal: controller.signal });
      const result = await response.json();
      if (response.ok && Array.isArray(result.groups)) setGroups(result.groups);
    } catch (error) {
      if (!(error instanceof DOMException && error.name === "AbortError")) {
        // Keep the last successful marker list during temporary background failures.
      }
    } finally {
      if (refreshController.current === controller) refreshController.current = null;
    }
  }, [query]);

  const prepareAudio = useCallback(() => {
    const AudioContextClass = window.AudioContext ?? (window as typeof window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioContextClass) return;
    audioContext.current ??= new AudioContextClass();
    const context = audioContext.current;
    const playPending = () => {
      if (pendingPop.current && context.state === "running") {
        pendingPop.current = false;
        emitArrivalPop(context);
      }
    };
    if (context.state === "suspended") void context.resume().then(playPending);
    else playPending();
  }, []);

  const playArrivalPop = useCallback(() => {
    const context = audioContext.current;
    if (!context || context.state !== "running") {
      pendingPop.current = true;
      return;
    }
    emitArrivalPop(context);
  }, []);

  useEffect(() => {
    void refresh();
    const syncWhenVisible = () => {
      if (!document.hidden) void refresh();
    };
    const interval = window.setInterval(syncWhenVisible, NOTE_SYNC_INTERVAL_MS);
    window.addEventListener("focus", syncWhenVisible);
    document.addEventListener("visibilitychange", syncWhenVisible);
    return () => {
      window.clearInterval(interval);
      window.removeEventListener("focus", syncWhenVisible);
      document.removeEventListener("visibilitychange", syncWhenVisible);
      refreshController.current?.abort();
      refreshController.current = null;
    };
  }, [refresh]);

  useEffect(() => {
    if (!navigator.geolocation) {
      setLocationError("This browser does not provide location access.");
      return;
    }
    const watchId = navigator.geolocation.watchPosition(
      ({ coords }) => applyGpsPosition({ latitude: coords.latitude, longitude: coords.longitude }),
      (error) => setLocationError(locationErrorMessage(error)),
      LOCATION_OPTIONS
    );
    return () => navigator.geolocation.clearWatch(watchId);
  }, [applyGpsPosition]);

  useEffect(() => {
    if (!activePosition || !following) return;
    mapRef.current?.easeTo({ center: [activePosition.longitude, activePosition.latitude], duration: 450 });
  }, [activePosition, following]);

  useEffect(() => {
    const openComposer = () => {
      setAllowDuplicate(false);
      setCompose(true);
    };
    window.addEventListener(OPEN_NOTE_COMPOSER_EVENT, openComposer);
    window.addEventListener("pointerdown", prepareAudio, { once: true });
    window.addEventListener("keydown", prepareAudio, { once: true });
    return () => {
      window.removeEventListener(OPEN_NOTE_COMPOSER_EVENT, openComposer);
      window.removeEventListener("pointerdown", prepareAudio);
      window.removeEventListener("keydown", prepareAudio);
    };
  }, [prepareAudio]);

  useEffect(() => {
    if (!activePosition) return;
    const nowInside = new Set<string>();
    for (const group of groups) {
      const key = `${group.latitude},${group.longitude}`;
      if (distanceMeters(activePosition, group) <= config.arrivalRadiusMeters) nowInside.add(key);
    }
    const newlyEntered = groups.find((group) => {
      const key = `${group.latitude},${group.longitude}`;
      return nowInside.has(key) && !inside.current.has(key);
    });
    inside.current = nowInside;
    if (newlyEntered && !arrival) {
      setArrival(newlyEntered);
      playArrivalPop();
    }
  }, [activePosition, groups, config.arrivalRadiusMeters, arrival, playArrivalPop]);

  function noteHref(noteId: string) {
    return scope === "group" ? `/group/${groupId}/notes/${noteId}` : `/explore/notes/${noteId}`;
  }

  function select(event: MapLayerMouseEvent) {
    setActivePosition({ latitude: event.lngLat.lat, longitude: event.lngLat.lng });
  }

  function moveWithJoystick(latitudeDirection: number, longitudeDirection: number) {
    setActivePosition((current) => current ? movePositionMeters(current, latitudeDirection * config.joystickStepMeters, longitudeDirection * config.joystickStepMeters) : current);
  }

  function returnToLivePosition() {
    if (livePosition) {
      setActivePosition(livePosition);
      setFollowing(true);
      setLocationError("");
      return;
    }
    requestLocation(true);
  }

  const styleUrl = `https://api.maptiler.com/maps/${config.style}/style.json?key=${config.apiKey}`;

  if (!activePosition) {
    return (
      <main className="grid h-[calc(100dvh-5.5rem)] min-h-[560px] place-items-center px-5">
        <section className="torn-edge w-full max-w-md bg-[#fffdf1] p-8 text-center shadow-paper">
          <span className="mx-auto grid size-16 place-items-center rounded-full border-2 border-foreground bg-[#f6e16f]"><Navigation size={28} /></span>
          <p className="mt-5 font-mono text-[10px] font-bold uppercase tracking-[.2em] text-accent">Find your starting point</p>
          <h1 className="mt-2 font-display text-3xl font-bold">Your map starts where you are.</h1>
          <p className="mt-3 text-sm leading-6 text-foreground/65">Allow location access so your marker follows your real movement and notes can be placed around you.</p>
          {locationError ? <p role="alert" className="mt-4 rounded-lg border border-primary bg-primary/10 p-3 text-sm font-bold text-primary">{locationError}</p> : <p className="mt-4 text-sm font-bold text-accent">Waiting for location permission…</p>}
          <Button className="mt-5 w-full" onClick={() => requestLocation(true)}><LocateFixed size={18} />Use my location</Button>
        </section>
      </main>
    );
  }

  return (
    <main className="relative h-[calc(100dvh-5.5rem)] min-h-[560px] overflow-hidden bg-muted">
      <header className="absolute inset-x-3 top-3 z-20 flex items-center justify-between gap-3 rounded-lg border-2 border-foreground bg-[#fffdf1]/95 px-4 py-2 shadow-paper backdrop-blur">
        <div>
          <p className="font-mono text-[9px] font-bold uppercase tracking-[.18em] text-accent">{scope === "group" ? "Shared trail" : "Private trail"}</p>
          <h1 className="font-display text-xl font-bold">{title}</h1>
        </div>
        <Button asChild size="sm" variant="outline"><Link href="/landing" aria-label="Choose groups"><ArrowLeft size={17} /><span>Groups</span></Link></Button>
      </header>
      <Map
        ref={mapRef}
        initialViewState={{ latitude: activePosition.latitude, longitude: activePosition.longitude, zoom: config.initialZoom }}
        mapStyle={styleUrl}
        onClick={select}
        onDragStart={() => setFollowing(false)}
        cursor="crosshair"
        attributionControl
      >
        <NavigationControl position="top-right" showCompass={false} />
        {groups.map((group) => (
          <Marker key={`${group.latitude},${group.longitude}`} latitude={group.latitude} longitude={group.longitude} anchor="bottom">
            <Button variant="outline" size="icon" className="relative rounded-full bg-[#f6e16f]" aria-label={`Open ${group.count} notes at this spot`} onClick={(event) => { event.stopPropagation(); setSelectedGroup(group); }}>
              <StickyNote size={21} />
              {group.count > 1 && <Badge className="absolute -right-3 -top-2 bg-primary text-white">{group.count}</Badge>}
            </Button>
          </Marker>
        ))}
        <Marker latitude={activePosition.latitude} longitude={activePosition.longitude} anchor="bottom">
          <div className="pointer-events-none text-primary drop-shadow-md"><MapPin size={38} fill="currentColor" stroke="white" /></div>
        </Marker>
      </Map>

      <div className="absolute right-3 top-20 z-20 flex flex-col items-end gap-2">
        <Button size="icon" variant="outline" className="bg-[#fffdf1]/95 shadow-paper" aria-label="Return to my live location" title="Return to my live location" onClick={returnToLivePosition}>
          <LocateFixed size={19} />
        </Button>
        {!following && <Badge className="border-foreground bg-[#fffdf1]/95 text-foreground">Follow paused</Badge>}
        {locationError && <div role="status" className="max-w-64 rounded-lg border-2 border-primary bg-[#fffdf1]/95 p-2 text-xs font-bold text-primary shadow-paper">{locationError}<button className="ml-1 underline" onClick={() => requestLocation(true)}>Retry</button></div>}
      </div>

      <div className="absolute bottom-5 left-3 z-20"><Joystick onMove={moveWithJoystick} /></div>
      <div className="absolute bottom-6 right-3 z-20 flex flex-col items-end gap-2">
        <div className="rounded-lg border-2 border-foreground bg-[#fffdf1]/95 px-3 py-2 font-mono text-[10px] shadow-paper"><Crosshair className="mr-1 inline" size={13} />{activePosition.latitude.toFixed(6)}, {activePosition.longitude.toFixed(6)}</div>
        <Button onClick={() => { setAllowDuplicate(false); setCompose(true); }}><Plus size={18} />Leave a note</Button>
      </div>

      <NoteForm open={compose} onOpenChange={setCompose} scope={scope} groupId={groupId} latitude={activePosition.latitude} longitude={activePosition.longitude} allowDuplicate={allowDuplicate} onCreated={() => void refresh()} onConflict={() => { const match = groups.find((group) => coordinatesMatch(group, activePosition)); setCompose(false); if (match) setSelectedGroup(match); }} />
      {selectedGroup && <CoordinateNoteList open={Boolean(selectedGroup)} onOpenChange={(open) => !open && setSelectedGroup(null)} scope={scope} groupId={groupId} latitude={selectedGroup.latitude} longitude={selectedGroup.longitude} noteHref={noteHref} onAddAnother={() => { setActivePosition({ latitude: selectedGroup.latitude, longitude: selectedGroup.longitude }); setSelectedGroup(null); setAllowDuplicate(true); setCompose(true); }} />}
      <ArrivalDialog open={Boolean(arrival)} title={arrival?.title} onDismiss={() => setArrival(null)} onOpen={() => { if (arrival) setSelectedGroup(arrival); setArrival(null); }} />
    </main>
  );
}
