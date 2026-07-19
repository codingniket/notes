// Renders the vector map, exact-coordinate markers, selection, and proximity checks.
"use client";
import "maplibre-gl/dist/maplibre-gl.css";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import Map, { Marker, NavigationControl, type MapLayerMouseEvent } from "react-map-gl/maplibre";
import { ArrowLeft, Crosshair, LocateFixed, MapPin, Navigation, Plus, StickyNote } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Joystick } from "@/components/map/Joystick";
import { ArrivalDialog } from "@/components/map/ArrivalDialog";
import { NoteForm } from "@/components/notes/NoteForm";
import { CoordinateNoteList } from "@/components/notes/CoordinateNoteList";
import { distanceMeters } from "@/lib/utils/distance";
import { OPEN_NOTE_COMPOSER_EVENT } from "@/lib/utils/ui-events";
import type { MapConfig, NoteGroup } from "@/types/app";

const POP_START_FREQUENCY_HZ = 520;
const POP_END_FREQUENCY_HZ = 1040;
const POP_DURATION_SECONDS = 0.24;
const POP_VOLUME = 0.28;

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

export function MapView({ config, scope, groupId, title }: { config: MapConfig; scope: "group" | "explore"; groupId?: string; title: string }) {
  const searchParams = useSearchParams();
  const [selection, setSelection] = useState<{ latitude: number; longitude: number } | null>(null);
  const [livePosition, setLivePosition] = useState<{ latitude: number; longitude: number } | null>(null);
  const [locationError, setLocationError] = useState("");
  const [groups, setGroups] = useState<NoteGroup[]>([]); const [compose, setCompose] = useState(searchParams.get("compose") === "1"); const [allowDuplicate, setAllowDuplicate] = useState(false); const [selectedGroup, setSelectedGroup] = useState<NoteGroup | null>(null); const [arrival, setArrival] = useState<NoteGroup | null>(null); const inside = useRef(new Set<string>());
  const audioContext = useRef<AudioContext | null>(null);
  const pendingPop = useRef(false);
  const query = useMemo(() => new URLSearchParams({ scope, ...(groupId ? { groupId } : {}) }).toString(), [scope, groupId]);
  const requestLocation = useCallback(() => {
    setLocationError("");
    if (!navigator.geolocation) {
      setLocationError("This browser does not provide location access.");
      return;
    }
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => { const position = { latitude: coords.latitude, longitude: coords.longitude }; setSelection(position); setLivePosition(position); },
      () => setLocationError("Location access is needed to open your map. Allow it in the browser, then try again."),
      { enableHighAccuracy: true }
    );
  }, []);
  const refresh = useCallback(async () => { const response = await fetch(`/api/notes/grouped?${query}`); const result = await response.json(); if (response.ok) setGroups(result.groups); }, [query]);
  const prepareAudio = useCallback(() => {
    const AudioContextClass = window.AudioContext ?? (window as typeof window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioContextClass) return;
    audioContext.current ??= new AudioContextClass();
    const context = audioContext.current;
    const playPending = () => { if (pendingPop.current && context.state === "running") { pendingPop.current = false; emitArrivalPop(context); } };
    if (context.state === "suspended") void context.resume().then(playPending);
    else playPending();
  }, []);
  const playArrivalPop = useCallback(() => {
    const context = audioContext.current;
    if (!context || context.state !== "running") { pendingPop.current = true; return; }
    emitArrivalPop(context);
  }, []);
  useEffect(() => { void refresh(); }, [refresh]);
  useEffect(() => { requestLocation(); }, [requestLocation]);
  useEffect(() => {
    const openComposer = () => { setAllowDuplicate(false); setCompose(true); };
    window.addEventListener(OPEN_NOTE_COMPOSER_EVENT, openComposer);
    window.addEventListener("pointerdown", prepareAudio, { once: true });
    window.addEventListener("keydown", prepareAudio, { once: true });
    return () => {
      window.removeEventListener(OPEN_NOTE_COMPOSER_EVENT, openComposer);
      window.removeEventListener("pointerdown", prepareAudio);
      window.removeEventListener("keydown", prepareAudio);
    };
  }, [prepareAudio]);
  useEffect(() => { if (!navigator.geolocation) return; const watch = navigator.geolocation.watchPosition(({ coords }) => setLivePosition({ latitude: coords.latitude, longitude: coords.longitude }), undefined, { enableHighAccuracy: true }); return () => navigator.geolocation.clearWatch(watch); }, []);
  useEffect(() => {
    if (!selection) return;
    const positions = livePosition ? [selection, livePosition] : [selection];
    const nowInside = new Set<string>();
    for (const group of groups) {
      const key = `${group.latitude},${group.longitude}`;
      if (positions.some((position) => distanceMeters(position, group) <= config.arrivalRadiusMeters)) nowInside.add(key);
    }
    const newlyEntered = groups.find((group) => { const key = `${group.latitude},${group.longitude}`; return nowInside.has(key) && !inside.current.has(key); });
    inside.current = nowInside;
    if (newlyEntered && !arrival) { setArrival(newlyEntered); playArrivalPop(); }
  }, [selection, livePosition, groups, config.arrivalRadiusMeters, arrival, playArrivalPop]);
  function noteHref(noteId: string) { return scope === "group" ? `/group/${groupId}/notes/${noteId}` : `/explore/notes/${noteId}`; }
  function select(event: MapLayerMouseEvent) { setSelection({ latitude: event.lngLat.lat, longitude: event.lngLat.lng }); }
  const styleUrl = `https://api.maptiler.com/maps/${config.style}/style.json?key=${config.apiKey}`;
  if (!selection) {
    return <main className="grid h-[calc(100dvh-5.5rem)] min-h-[560px] place-items-center px-5"><section className="torn-edge w-full max-w-md bg-[#fffdf1] p-8 text-center shadow-paper"><span className="mx-auto grid size-16 place-items-center rounded-full border-2 border-foreground bg-[#f6e16f]"><Navigation size={28} /></span><p className="mt-5 font-mono text-[10px] font-bold uppercase tracking-[.2em] text-accent">Find your starting point</p><h1 className="mt-2 font-display text-3xl font-bold">Your map starts where you are.</h1><p className="mt-3 text-sm leading-6 text-foreground/65">Allow location access so notes can be placed around your real position. Your coordinates are used for the map and arrival checks.</p>{locationError ? <p role="alert" className="mt-4 rounded-lg border border-primary bg-primary/10 p-3 text-sm font-bold text-primary">{locationError}</p> : <p className="mt-4 text-sm font-bold text-accent">Waiting for location permission…</p>}<Button className="mt-5 w-full" onClick={requestLocation}><LocateFixed size={18} />Use my location</Button></section></main>;
  }
  return <main className="relative h-[calc(100dvh-5.5rem)] min-h-[560px] overflow-hidden bg-muted"><header className="absolute inset-x-3 top-3 z-20 flex items-center justify-between gap-3 rounded-lg border-2 border-foreground bg-[#fffdf1]/95 px-4 py-2 shadow-paper backdrop-blur"><div><p className="font-mono text-[9px] font-bold uppercase tracking-[.18em] text-accent">{scope === "group" ? "Shared trail" : "Private trail"}</p><h1 className="font-display text-xl font-bold">{title}</h1></div><Button asChild size="sm" variant="outline"><Link href="/landing" aria-label="Choose groups"><ArrowLeft size={17} /><span>Groups</span></Link></Button></header><Map initialViewState={{ latitude: selection.latitude, longitude: selection.longitude, zoom: config.initialZoom }} mapStyle={styleUrl} onClick={select} cursor="crosshair" attributionControl><NavigationControl position="top-right" showCompass={false} />{groups.map((group) => <Marker key={`${group.latitude},${group.longitude}`} latitude={group.latitude} longitude={group.longitude} anchor="bottom"><Button variant="outline" size="icon" className="relative rounded-full bg-[#f6e16f]" aria-label={`Open ${group.count} notes at this spot`} onClick={(event) => { event.stopPropagation(); setSelectedGroup(group); }}><StickyNote size={21} />{group.count > 1 && <Badge className="absolute -right-3 -top-2 bg-primary text-white">{group.count}</Badge>}</Button></Marker>)}<Marker latitude={selection.latitude} longitude={selection.longitude} anchor="bottom"><div className="pointer-events-none text-primary drop-shadow-md"><MapPin size={38} fill="currentColor" stroke="white" /></div></Marker></Map><div className="absolute bottom-5 left-3 z-20"><Joystick onMove={(lat, lng) => setSelection((value) => value ? ({ latitude: value.latitude + lat * config.joystickStep, longitude: value.longitude + lng * config.joystickStep }) : value)} /></div><div className="absolute bottom-6 right-3 z-20 flex flex-col items-end gap-2"><div className="rounded-lg border-2 border-foreground bg-[#fffdf1]/95 px-3 py-2 font-mono text-[10px] shadow-paper"><Crosshair className="mr-1 inline" size={13} />{selection.latitude.toFixed(4)}, {selection.longitude.toFixed(4)}</div><Button onClick={() => { setAllowDuplicate(false); setCompose(true); }}><Plus size={18} />Leave a note</Button></div><NoteForm open={compose} onOpenChange={setCompose} scope={scope} groupId={groupId} latitude={selection.latitude} longitude={selection.longitude} allowDuplicate={allowDuplicate} onCreated={refresh} onConflict={() => { const match = groups.find((group) => group.latitude === selection.latitude && group.longitude === selection.longitude); setCompose(false); if (match) setSelectedGroup(match); }} />{selectedGroup && <CoordinateNoteList open={Boolean(selectedGroup)} onOpenChange={(open) => !open && setSelectedGroup(null)} scope={scope} groupId={groupId} latitude={selectedGroup.latitude} longitude={selectedGroup.longitude} noteHref={noteHref} onAddAnother={() => { setSelection({ latitude: selectedGroup.latitude, longitude: selectedGroup.longitude }); setSelectedGroup(null); setAllowDuplicate(true); setCompose(true); }} />}<ArrivalDialog open={Boolean(arrival)} title={arrival?.title} onDismiss={() => setArrival(null)} onOpen={() => { if (arrival) setSelectedGroup(arrival); setArrival(null); }} /></main>;
}
