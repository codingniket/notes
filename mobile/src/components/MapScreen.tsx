import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  AppState,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TurboModuleRegistry,
  View
} from "react-native";
import { useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";
import * as Location from "expo-location";
import * as Haptics from "expo-haptics";
import type { CameraRef } from "@maplibre/maplibre-react-native";
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Crosshair,
  LocateFixed,
  MapPin,
  Plus,
  StickyNote,
  X
} from "lucide-react-native";
import { apiFetch, ApiError } from "@/lib/api";
import { distanceMeters, movePositionMeters, normalizePosition } from "@/lib/geo";
import { BottomBar } from "@/components/BottomBar";
import {
  BodyText,
  DisplayTitle,
  ErrorNotice,
  Eyebrow,
  FieldButton,
  FieldInput,
  LoadingScreen,
  PaperCard,
  Screen
} from "@/components/FieldUi";
import { colors, fonts, shadow } from "@/theme";
import type { Coordinate, Note, NoteGroup } from "@/types";

const SYNC_INTERVAL_MS = 5_000;
const JOYSTICK_STEP_METERS = 5;
const ARRIVAL_RADIUS_METERS = 80;
const MAP_STYLE = process.env.EXPO_PUBLIC_MAPTILER_STYLE || "streets-v2";
const MAP_KEY = process.env.EXPO_PUBLIC_MAPTILER_API_KEY || "";

type ScopeProps = { scope: "explore" } | { scope: "group"; groupId: string; title: string };

type MapLibrePackage = typeof import("@maplibre/maplibre-react-native");

let mapLibre: MapLibrePackage | null = null;
if (TurboModuleRegistry.get("MLRNCameraModule")) {
  // Loading MapLibre in Expo Go or an old development build throws before routes can register.
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  mapLibre = require("@maplibre/maplibre-react-native") as MapLibrePackage;
}

const NativeCamera = mapLibre?.Camera;
const NativeMap = mapLibre?.Map;
const NativeMarker = mapLibre?.Marker;

function positionKey(position: Coordinate) {
  const normalized = normalizePosition(position);
  return `${normalized.latitude},${normalized.longitude}`;
}

function locationMessage(status?: Location.PermissionStatus) {
  if (status === Location.PermissionStatus.DENIED)
    return "Location permission is off. Enable it in your phone settings, then retry.";
  return "Your location is temporarily unavailable. The last known position stays on the map.";
}

export function MapScreen(props: ScopeProps) {
  if (!NativeCamera || !NativeMap || !NativeMarker) {
    return (
      <Screen scroll={false} style={styles.nativeModuleMissing}>
        <PaperCard style={styles.nativeModuleCard}>
          <Eyebrow>Development build required</Eyebrow>
          <DisplayTitle size={32}>The native map is not installed.</DisplayTitle>
          <BodyText>
            Expo Go and older development builds do not contain MapLibre. Install a new SDK 56
            development build, then reopen the app.
          </BodyText>
        </PaperCard>
      </Screen>
    );
  }

  return <NativeMapScreen {...props} />;
}

function NativeMapScreen(props: ScopeProps) {
  const MapView = NativeMap!;
  const MapCamera = NativeCamera!;
  const MapMarker = NativeMarker!;
  const router = useRouter();
  const params = useLocalSearchParams<{ compose?: string }>();
  const cameraRef = useRef<CameraRef | null>(null);
  const locationWatcher = useRef<Location.LocationSubscription | null>(null);
  const latestLive = useRef<Coordinate | null>(null);
  const requestRunning = useRef(false);
  const inside = useRef(new Set<string>());
  const [active, setActive] = useState<Coordinate | null>(null);
  const [live, setLive] = useState<Coordinate | null>(null);
  const [following, setFollowing] = useState(true);
  const [locationError, setLocationError] = useState("");
  const [groups, setGroups] = useState<NoteGroup[]>([]);
  const [compose, setCompose] = useState(params.compose === "1");
  const [allowDuplicate, setAllowDuplicate] = useState(false);
  const [selected, setSelected] = useState<NoteGroup | null>(null);
  const [arrival, setArrival] = useState<NoteGroup | null>(null);

  const scopeQuery = useMemo(() => {
    const search = new URLSearchParams({ scope: props.scope });
    if (props.scope === "group") search.set("groupId", props.groupId);
    return search.toString();
  }, [props]);
  const mapHref = props.scope === "group" ? `/(app)/group/${props.groupId}` : "/(app)/explore";
  const title = props.scope === "group" ? props.title : "My private trail";

  const refresh = useCallback(async () => {
    if (requestRunning.current) return;
    requestRunning.current = true;
    try {
      const result = await apiFetch<{ groups: NoteGroup[] }>(`/api/notes/grouped?${scopeQuery}`);
      setGroups(result.groups);
    } catch {
      // Preserve the last successful marker list during temporary sync failures.
    } finally {
      requestRunning.current = false;
    }
  }, [scopeQuery]);

  useFocusEffect(
    useCallback(() => {
      void refresh();
    }, [refresh])
  );
  useEffect(() => {
    const interval = setInterval(() => {
      if (AppState.currentState === "active") void refresh();
    }, SYNC_INTERVAL_MS);
    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "active") void refresh();
    });
    return () => {
      clearInterval(interval);
      subscription.remove();
    };
  }, [refresh]);

  const applyGps = useCallback((next: Coordinate, reset = false) => {
    const previous = latestLive.current;
    latestLive.current = next;
    setLive(next);
    setLocationError("");
    setActive((current) => {
      if (reset || !current || !previous) return next;
      return {
        latitude: current.latitude + next.latitude - previous.latitude,
        longitude: current.longitude + next.longitude - previous.longitude
      };
    });
    if (reset) setFollowing(true);
  }, []);

  const startLocation = useCallback(
    async (reset = false) => {
      const permission = await Location.requestForegroundPermissionsAsync();
      if (!permission.granted) {
        setLocationError(locationMessage(permission.status));
        return null;
      }
      try {
        const current = await Location.getCurrentPositionAsync({
          accuracy: Location.Accuracy.BestForNavigation
        });
        applyGps({ latitude: current.coords.latitude, longitude: current.coords.longitude }, reset);
        const watcher = await Location.watchPositionAsync(
          {
            accuracy: Location.Accuracy.BestForNavigation,
            distanceInterval: 1,
            timeInterval: 1000
          },
          (position) =>
            applyGps({ latitude: position.coords.latitude, longitude: position.coords.longitude })
        );
        locationWatcher.current?.remove();
        locationWatcher.current = watcher;
        return watcher;
      } catch {
        setLocationError(locationMessage());
        return null;
      }
    },
    [applyGps]
  );

  useEffect(() => {
    void startLocation();
    return () => {
      locationWatcher.current?.remove();
      locationWatcher.current = null;
    };
  }, [startLocation]);

  useEffect(() => {
    if (active && following)
      cameraRef.current?.easeTo({ center: [active.longitude, active.latitude], duration: 450 });
  }, [active, following]);

  useEffect(() => {
    if (!active) return;
    const nowInside = new Set(
      groups
        .filter((group) => distanceMeters(active, group) <= ARRIVAL_RADIUS_METERS)
        .map(positionKey)
    );
    const entered = groups.find(
      (group) => nowInside.has(positionKey(group)) && !inside.current.has(positionKey(group))
    );
    inside.current = nowInside;
    if (entered && !arrival) {
      setArrival(entered);
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    }
  }, [active, arrival, groups]);

  function useMyLocation() {
    if (live) {
      setActive(live);
      setFollowing(true);
      setLocationError("");
    } else void startLocation(true);
  }
  function move(latitudeDirection: number, longitudeDirection: number) {
    setActive((current) =>
      current
        ? movePositionMeters(
            current,
            latitudeDirection * JOYSTICK_STEP_METERS,
            longitudeDirection * JOYSTICK_STEP_METERS
          )
        : current
    );
    void Haptics.selectionAsync();
  }

  if (!active) {
    return (
      <View style={styles.permissionPage}>
        <PaperCard style={styles.permissionCard}>
          <View style={styles.permissionIcon}>
            <LocateFixed color={colors.ink} size={29} />
          </View>
          <Eyebrow>Find your starting point</Eyebrow>
          <DisplayTitle size={34}>Your map starts where you are.</DisplayTitle>
          <BodyText muted>
            Allow location access so your marker follows real movement and notes stay tied to the
            right place.
          </BodyText>
          <ErrorNotice message={locationError} />
          <FieldButton onPress={() => void startLocation(true)}>Use my location</FieldButton>
        </PaperCard>
      </View>
    );
  }

  if (!MAP_KEY) {
    return (
      <View style={styles.permissionPage}>
        <PaperCard>
          <Eyebrow color={colors.coral}>Map key needed</Eyebrow>
          <DisplayTitle size={33}>Connect MapTiler.</DisplayTitle>
          <BodyText muted>
            Add EXPO_PUBLIC_MAPTILER_API_KEY to mobile/.env, then restart Expo.
          </BodyText>
        </PaperCard>
      </View>
    );
  }

  const mapStyle = `https://api.maptiler.com/maps/${MAP_STYLE}/style.json?key=${MAP_KEY}`;
  return (
    <View style={styles.root}>
      <View style={styles.mapArea}>
        <MapView
          style={StyleSheet.absoluteFill}
          mapStyle={mapStyle}
          onPress={(event) => {
            const [longitude, latitude] = event.nativeEvent.lngLat;
            setActive({ latitude, longitude });
          }}
          onRegionWillChange={(event) => {
            if (event.nativeEvent.userInteraction) setFollowing(false);
          }}
        >
          <MapCamera
            ref={cameraRef}
            initialViewState={{ center: [active.longitude, active.latitude], zoom: 15 }}
          />
          {groups.map((group) => (
            <MapMarker
              key={positionKey(group)}
              id={positionKey(group)}
              lngLat={[group.longitude, group.latitude]}
              anchor="bottom"
              onPress={() => setSelected(group)}
            >
              <View style={styles.noteMarker}>
                <StickyNote color={colors.ink} size={20} />
                {group.count > 1 && (
                  <View style={styles.markerCount}>
                    <Text style={styles.markerCountText}>{group.count}</Text>
                  </View>
                )}
              </View>
            </MapMarker>
          ))}
          <MapMarker id="active-position" lngLat={[active.longitude, active.latitude]} anchor="bottom">
            <View style={styles.activeMarker}>
              <MapPin color={colors.white} fill={colors.coral} size={38} />
            </View>
          </MapMarker>
        </MapView>
        <View style={styles.topCard}>
          <View style={styles.topCopy}>
            <Eyebrow>{props.scope === "group" ? "Shared trail" : "Private trail"}</Eyebrow>
            <Text numberOfLines={1} style={styles.mapTitle}>
              {title}
            </Text>
          </View>
          <FieldButton
            kind="outline"
            style={styles.groupsButton}
            onPress={() => router.replace("/(app)/landing")}
          >
            <ArrowLeft color={colors.ink} size={17} />
            <Text style={styles.smallButtonText}>Groups</Text>
          </FieldButton>
        </View>
        <View style={styles.followControls}>
          <FieldButton kind="outline" style={styles.iconButton} onPress={useMyLocation}>
            <LocateFixed color={colors.ink} size={20} />
          </FieldButton>
          {!following && (
            <View style={styles.pauseBadge}>
              <Text style={styles.pauseText}>Follow paused</Text>
            </View>
          )}
          {locationError ? (
            <Pressable onPress={() => void startLocation(true)} style={styles.locationError}>
              <Text style={styles.locationErrorText}>{locationError} Retry</Text>
            </Pressable>
          ) : null}
        </View>
        <Joystick onMove={move} />
        <View style={styles.actionDock}>
          <View style={styles.coordinate}>
            <Crosshair color={colors.ink} size={13} />
            <Text style={styles.coordinateText}>
              {active.latitude.toFixed(6)}, {active.longitude.toFixed(6)}
            </Text>
          </View>
          <FieldButton
            onPress={() => {
              setAllowDuplicate(false);
              setCompose(true);
            }}
          >
            <Plus color={colors.white} size={18} />
            <Text style={styles.lightButton}>Leave a note</Text>
          </FieldButton>
        </View>
      </View>
      <BottomBar
        mapHref={mapHref}
        onCreate={() => {
          setAllowDuplicate(false);
          setCompose(true);
        }}
      />
      <CreateNoteModal
        open={compose}
        onClose={() => setCompose(false)}
        scope={props.scope}
        groupId={props.scope === "group" ? props.groupId : undefined}
        coordinate={active}
        allowDuplicate={allowDuplicate}
        onCreated={() => {
          setCompose(false);
          void refresh();
        }}
        onConflict={() => {
          setCompose(false);
          const match = groups.find((group) => positionKey(group) === positionKey(active));
          if (match) setSelected(match);
        }}
      />
      {selected && (
        <NotesModal
          group={selected}
          scope={props.scope}
          groupId={props.scope === "group" ? props.groupId : undefined}
          onClose={() => setSelected(null)}
          onAdd={() => {
            setActive(selected);
            setSelected(null);
            setAllowDuplicate(true);
            setCompose(true);
          }}
        />
      )}
      <Modal
        transparent
        visible={Boolean(arrival)}
        animationType="fade"
        onRequestClose={() => setArrival(null)}
      >
        <View style={styles.modalBackdrop}>
          <PaperCard style={styles.arrivalCard}>
            <Eyebrow color={colors.coral}>You are close</Eyebrow>
            <DisplayTitle size={32}>A note is waiting here.</DisplayTitle>
            <BodyText muted>
              {arrival?.title
                ? `“${arrival.title}” and any notes at this spot are now within reach.`
                : "There are notes at this spot."}
            </BodyText>
            <View style={styles.modalActions}>
              <FieldButton
                kind="outline"
                style={styles.flexButton}
                onPress={() => setArrival(null)}
              >
                Not now
              </FieldButton>
              <FieldButton
                style={styles.flexButton}
                onPress={() => {
                  if (arrival) setSelected(arrival);
                  setArrival(null);
                }}
              >
                Open notes
              </FieldButton>
            </View>
          </PaperCard>
        </View>
      </Modal>
    </View>
  );
}

function Joystick({ onMove }: { onMove: (latitude: number, longitude: number) => void }) {
  const button = (label: string, action: () => void, icon: React.ReactNode) => (
    <Pressable
      accessibilityLabel={label}
      accessibilityRole="button"
      onPress={action}
      style={({ pressed }) => [styles.joyButton, pressed && { backgroundColor: colors.yellow }]}
    >
      {icon}
    </Pressable>
  );
  return (
    <View style={styles.joystick}>
      <View style={styles.joyRow}>
        {button("Move north", () => onMove(1, 0), <ArrowUp color={colors.ink} size={20} />)}
      </View>
      <View style={styles.joyRow}>
        {button("Move west", () => onMove(0, -1), <ArrowLeft color={colors.ink} size={20} />)}
        <View style={styles.joyCenter}>
          <Text style={styles.joyLabel}>5 M</Text>
        </View>
        {button("Move east", () => onMove(0, 1), <ArrowRight color={colors.ink} size={20} />)}
      </View>
      <View style={styles.joyRow}>
        {button("Move south", () => onMove(-1, 0), <ArrowDown color={colors.ink} size={20} />)}
      </View>
    </View>
  );
}

function CreateNoteModal({
  open,
  onClose,
  scope,
  groupId,
  coordinate,
  allowDuplicate,
  onCreated,
  onConflict
}: {
  open: boolean;
  onClose: () => void;
  scope: "explore" | "group";
  groupId?: string;
  coordinate: Coordinate;
  allowDuplicate: boolean;
  onCreated: () => void;
  onConflict: () => void;
}) {
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  async function submit() {
    if (!title.trim() || !body.trim()) return setError("Add a title and note before pinning.");
    setLoading(true);
    setError("");
    try {
      await apiFetch("/api/notes", {
        method: "POST",
        body: JSON.stringify({
          title: title.trim(),
          body: body.trim(),
          scope,
          groupId,
          ...normalizePosition(coordinate),
          allowDuplicate
        })
      });
      setTitle("");
      setBody("");
      onCreated();
    } catch (reason) {
      if (reason instanceof ApiError && reason.code === "COORDINATE_OCCUPIED") onConflict();
      else setError(reason instanceof Error ? reason.message : "The note could not be pinned.");
    } finally {
      setLoading(false);
    }
  }
  return (
    <Modal transparent visible={open} animationType="slide" onRequestClose={onClose}>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        style={styles.modalBackdrop}
      >
        <PaperCard style={styles.composer}>
          <Pressable accessibilityLabel="Close" onPress={onClose} style={styles.close}>
            <X color={colors.ink} />
          </Pressable>
          <Eyebrow>New location note</Eyebrow>
          <DisplayTitle size={34}>Leave it right here.</DisplayTitle>
          <Text style={styles.modalCoordinate}>
            {coordinate.latitude.toFixed(6)}, {coordinate.longitude.toFixed(6)}
          </Text>
          <FieldInput
            label="Title"
            value={title}
            onChangeText={setTitle}
            maxLength={120}
            placeholder="The blue gate"
          />
          <FieldInput
            label="Note"
            value={body}
            onChangeText={setBody}
            maxLength={5000}
            multiline
            placeholder="What should someone know when they get here?"
          />
          <ErrorNotice message={error} />
          <FieldButton loading={loading} onPress={submit}>
            Pin note
          </FieldButton>
        </PaperCard>
      </KeyboardAvoidingView>
    </Modal>
  );
}

function NotesModal({
  group,
  scope,
  groupId,
  onClose,
  onAdd
}: {
  group: NoteGroup;
  scope: "explore" | "group";
  groupId?: string;
  onClose: () => void;
  onAdd: () => void;
}) {
  const router = useRouter();
  const [notes, setNotes] = useState<Note[]>([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    const query = new URLSearchParams({
      scope,
      latitude: String(group.latitude),
      longitude: String(group.longitude),
      ...(groupId ? { groupId } : {})
    });
    void apiFetch<{ notes: Note[] }>(`/api/notes?${query}`)
      .then((result) => setNotes(result.notes))
      .catch((reason) =>
        setError(reason instanceof Error ? reason.message : "Notes could not be loaded.")
      )
      .finally(() => setLoading(false));
  }, [group, groupId, scope]);
  return (
    <Modal transparent visible animationType="slide" onRequestClose={onClose}>
      <View style={styles.modalBackdrop}>
        <PaperCard style={styles.notesSheet}>
          <Pressable accessibilityLabel="Close" onPress={onClose} style={styles.close}>
            <X color={colors.ink} />
          </Pressable>
          <Eyebrow>Notes at this pin</Eyebrow>
          <DisplayTitle size={32}>
            {notes.length || group.count} {(notes.length || group.count) === 1 ? "note" : "notes"}{" "}
            waiting
          </DisplayTitle>
          <Text style={styles.modalCoordinate}>
            {group.latitude.toFixed(6)}, {group.longitude.toFixed(6)}
          </Text>
          {loading ? (
            <LoadingScreen label="Unfolding notes…" />
          ) : (
            <ScrollView style={styles.noteScroll}>
              <ErrorNotice message={error} />
              {notes.map((note) => (
                <Pressable
                  key={note.id}
                  style={styles.noteRow}
                  onPress={() => {
                    onClose();
                    router.push({
                      pathname: "/(app)/note/[noteId]",
                      params: { noteId: note.id, groupId: groupId ?? "" }
                    });
                  }}
                >
                  <Text style={styles.noteTitle}>{note.title}</Text>
                  <Text numberOfLines={2} style={styles.noteExcerpt}>
                    {note.body}
                  </Text>
                  <Text style={styles.noteMeta}>
                    @{note.author.username} · {new Date(note.createdAt).toLocaleString()}
                  </Text>
                </Pressable>
              ))}
            </ScrollView>
          )}
          <FieldButton kind="outline" onPress={onAdd}>
            <Plus color={colors.ink} size={18} />
            <Text style={styles.smallButtonText}>Add another note here</Text>
          </FieldButton>
        </PaperCard>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  nativeModuleMissing: { alignItems: "center", justifyContent: "center" },
  nativeModuleCard: { width: "100%", maxWidth: 440, gap: 14 },
  mapArea: { flex: 1, overflow: "hidden" },
  permissionPage: {
    flex: 1,
    padding: 20,
    backgroundColor: colors.background,
    alignItems: "center",
    justifyContent: "center"
  },
  permissionCard: { width: "100%", maxWidth: 440, gap: 13, alignItems: "stretch" },
  permissionIcon: {
    alignSelf: "center",
    width: 64,
    height: 64,
    borderRadius: 32,
    borderWidth: 2,
    borderColor: colors.ink,
    backgroundColor: colors.yellow,
    alignItems: "center",
    justifyContent: "center"
  },
  topCard: {
    position: "absolute",
    top: 10,
    left: 10,
    right: 10,
    minHeight: 64,
    paddingHorizontal: 13,
    paddingVertical: 8,
    borderWidth: 2,
    borderColor: colors.ink,
    borderRadius: 9,
    backgroundColor: colors.paper,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    ...shadow
  },
  topCopy: { flex: 1, paddingRight: 8 },
  mapTitle: { color: colors.ink, fontFamily: fonts.display, fontWeight: "700", fontSize: 21 },
  groupsButton: { minHeight: 42, paddingHorizontal: 10 },
  smallButtonText: { color: colors.ink, fontFamily: fonts.body, fontWeight: "800", fontSize: 12 },
  lightButton: { color: colors.white, fontFamily: fonts.body, fontWeight: "800" },
  followControls: { position: "absolute", top: 84, right: 10, alignItems: "flex-end", gap: 6 },
  iconButton: { width: 48, minHeight: 48, paddingHorizontal: 0 },
  pauseBadge: {
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderWidth: 2,
    borderColor: colors.ink,
    borderRadius: 12,
    backgroundColor: colors.paper
  },
  pauseText: { color: colors.ink, fontFamily: fonts.mono, fontSize: 9, fontWeight: "800" },
  locationError: {
    maxWidth: 250,
    borderWidth: 2,
    borderColor: colors.coral,
    borderRadius: 8,
    padding: 8,
    backgroundColor: colors.paper
  },
  locationErrorText: { color: "#A83D33", fontFamily: fonts.body, fontSize: 11, fontWeight: "800" },
  noteMarker: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 2,
    borderColor: colors.ink,
    backgroundColor: colors.yellow,
    alignItems: "center",
    justifyContent: "center"
  },
  markerCount: {
    position: "absolute",
    right: -8,
    top: -8,
    minWidth: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: colors.coral,
    alignItems: "center",
    justifyContent: "center"
  },
  markerCountText: { color: colors.white, fontFamily: fonts.mono, fontSize: 10, fontWeight: "800" },
  activeMarker: { shadowColor: colors.ink, shadowOpacity: 0.3, shadowRadius: 4, elevation: 4 },
  joystick: {
    position: "absolute",
    bottom: 16,
    left: 10,
    width: 126,
    padding: 5,
    borderWidth: 2,
    borderColor: colors.ink,
    borderRadius: 12,
    backgroundColor: colors.paper,
    ...shadow
  },
  joyRow: { height: 38, flexDirection: "row", justifyContent: "center" },
  joyButton: {
    width: 38,
    height: 38,
    borderWidth: 1.5,
    borderColor: colors.ink,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.white
  },
  joyCenter: { width: 38, alignItems: "center", justifyContent: "center" },
  joyLabel: { color: colors.ink, fontFamily: fonts.mono, fontSize: 8, fontWeight: "800" },
  actionDock: { position: "absolute", bottom: 17, right: 10, alignItems: "flex-end", gap: 8 },
  coordinate: {
    paddingHorizontal: 9,
    paddingVertical: 7,
    borderWidth: 2,
    borderColor: colors.ink,
    borderRadius: 8,
    backgroundColor: colors.paper,
    flexDirection: "row",
    alignItems: "center",
    gap: 5
  },
  coordinateText: { color: colors.ink, fontFamily: fonts.mono, fontSize: 9, fontWeight: "700" },
  modalBackdrop: {
    flex: 1,
    padding: 18,
    backgroundColor: "rgba(30,37,48,0.48)",
    alignItems: "center",
    justifyContent: "center"
  },
  composer: { width: "100%", maxWidth: 520, maxHeight: "94%", gap: 12 },
  notesSheet: { width: "100%", maxWidth: 520, maxHeight: "88%", gap: 12 },
  arrivalCard: { width: "100%", maxWidth: 440, gap: 12 },
  close: {
    position: "absolute",
    zIndex: 2,
    right: 10,
    top: 10,
    width: 42,
    height: 42,
    alignItems: "center",
    justifyContent: "center"
  },
  modalCoordinate: { color: "#646A72", fontFamily: fonts.mono, fontSize: 11 },
  modalActions: { flexDirection: "row", gap: 10, marginTop: 6 },
  flexButton: { flex: 1 },
  noteScroll: { maxHeight: 390 },
  noteRow: {
    marginBottom: 10,
    padding: 14,
    borderWidth: 2,
    borderColor: "#777A78",
    borderRadius: 9,
    backgroundColor: colors.white
  },
  noteTitle: { color: colors.ink, fontFamily: fonts.display, fontSize: 22, fontWeight: "700" },
  noteExcerpt: {
    color: "#5E646B",
    fontFamily: fonts.body,
    fontSize: 13,
    lineHeight: 20,
    marginTop: 4
  },
  noteMeta: { color: "#777C82", fontFamily: fonts.mono, fontSize: 9, marginTop: 7 }
});
