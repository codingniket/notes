import { useCallback, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useFocusEffect, useRouter } from "expo-router";
import * as Clipboard from "expo-clipboard";
import { Check, Compass, Copy, KeyRound, Plus, UsersRound } from "lucide-react-native";
import { apiFetch } from "@/lib/api";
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
  Screen,
  SectionHeading
} from "@/components/FieldUi";
import { useAuth } from "@/providers/AuthProvider";
import { colors, fonts } from "@/theme";
import type { Group } from "@/types";

export default function LandingScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const [groups, setGroups] = useState<Group[]>([]);
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [created, setCreated] = useState<Group | null>(null);
  const [copied, setCopied] = useState(false);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const loadGroups = useCallback(async () => {
    try {
      const result = await apiFetch<{ groups: Group[] }>("/api/groups/mine");
      setGroups(result.groups);
      setError("");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Groups could not be loaded.");
    } finally {
      setLoading(false);
    }
  }, []);
  useFocusEffect(
    useCallback(() => {
      void loadGroups();
    }, [loadGroups])
  );

  async function createGroup() {
    if (!name.trim()) return;
    setBusy(true);
    setError("");
    try {
      const result = await apiFetch<{ group: Group }>("/api/groups", {
        method: "POST",
        body: JSON.stringify({ name: name.trim() })
      });
      setCreated(result.group);
      setGroups((items) => [result.group, ...items]);
      setName("");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Group could not be created.");
    } finally {
      setBusy(false);
    }
  }
  async function joinGroup() {
    if (code.length !== 6) return setError("Enter the 6-digit group code.");
    setBusy(true);
    setError("");
    try {
      const result = await apiFetch<{ group: Group }>("/api/groups/join", {
        method: "POST",
        body: JSON.stringify({ code })
      });
      router.push({ pathname: "/(app)/group/[groupId]", params: { groupId: result.group.id } });
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Group could not be joined.");
    } finally {
      setBusy(false);
    }
  }
  async function copyCode() {
    if (!created) return;
    await Clipboard.setStringAsync(created.code);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  }

  if (loading) return <LoadingScreen label="Gathering your trails…" />;
  return (
    <View style={styles.root}>
      <Screen>
        <View style={styles.header}>
          <View style={styles.headerCopy}>
            <Eyebrow>Your field desk</Eyebrow>
            <DisplayTitle>Where to, {user?.username}?</DisplayTitle>
            <BodyText muted>
              Pick a shared trail or wander on your own. Every note stays with the people and place
              you choose.
            </BodyText>
          </View>
          <View style={styles.stamp}>
            <Text style={styles.stampText}>PIN IT.{"\n"}FIND IT.</Text>
          </View>
        </View>
        <ErrorNotice message={error} />
        <View style={styles.cards}>
          <PaperCard color={colors.blush}>
            <View style={styles.icon}>
              <UsersRound color={colors.ink} />
            </View>
            <Text style={styles.cardTitle}>Make a group</Text>
            <BodyText muted>Open a private map and get a permanent code for your people.</BodyText>
            {created ? (
              <View style={styles.codeBox}>
                <Eyebrow>Share this code</Eyebrow>
                <Text style={styles.code}>{created.code}</Text>
                <FieldButton kind="outline" onPress={copyCode}>
                  {copied ? (
                    <>
                      <Check color={colors.ink} size={18} />
                      <Text style={styles.darkButton}>Copied</Text>
                    </>
                  ) : (
                    <>
                      <Copy color={colors.ink} size={18} />
                      <Text style={styles.darkButton}>Copy code</Text>
                    </>
                  )}
                </FieldButton>
                <FieldButton
                  onPress={() =>
                    router.push({
                      pathname: "/(app)/group/[groupId]",
                      params: { groupId: created.id }
                    })
                  }
                >
                  Open {created.name}
                </FieldButton>
              </View>
            ) : (
              <View style={styles.form}>
                <FieldInput
                  label="Group name"
                  placeholder="Sunday walkers"
                  value={name}
                  onChangeText={setName}
                  maxLength={60}
                />
                <FieldButton loading={busy} onPress={createGroup}>
                  <Plus color={colors.white} size={18} />
                  <Text style={styles.lightButton}>Create group</Text>
                </FieldButton>
              </View>
            )}
          </PaperCard>
          <PaperCard color={colors.mint}>
            <View style={styles.icon}>
              <KeyRound color={colors.ink} />
            </View>
            <Text style={styles.cardTitle}>Join with a code</Text>
            <BodyText muted>Enter the digits someone shared and step onto their map.</BodyText>
            <View style={styles.form}>
              <FieldInput
                label="Six-digit code"
                placeholder="000000"
                value={code}
                onChangeText={(value) => setCode(value.replace(/\D/g, "").slice(0, 6))}
                keyboardType="number-pad"
                style={styles.codeInput}
              />
              <FieldButton kind="teal" loading={busy} onPress={joinGroup}>
                Join group
              </FieldButton>
            </View>
          </PaperCard>
          <PaperCard color={colors.yellow}>
            <View style={styles.icon}>
              <Compass color={colors.ink} />
            </View>
            <Text style={styles.cardTitle}>Explore alone</Text>
            <BodyText muted>
              Keep a personal map. Only you can see the notes you leave here.
            </BodyText>
            <FieldButton kind="outline" onPress={() => router.push("/(app)/explore")}>
              Open my map
            </FieldButton>
          </PaperCard>
        </View>
        <SectionHeading
          right={
            <View style={styles.count}>
              <Text style={styles.countText}>{groups.length} total</Text>
            </View>
          }
        >
          My groups
        </SectionHeading>
        {groups.length ? (
          <View style={styles.groupList}>
            {groups.map((group) => (
              <Pressable
                key={group.id}
                onPress={() =>
                  router.push({ pathname: "/(app)/group/[groupId]", params: { groupId: group.id } })
                }
                style={({ pressed }) => [styles.groupRow, pressed && { opacity: 0.7 }]}
              >
                <View>
                  <Text style={styles.groupName}>{group.name}</Text>
                  <Text style={styles.groupCode}>CODE {group.code}</Text>
                </View>
                <Text style={styles.arrow}>→</Text>
              </Pressable>
            ))}
          </View>
        ) : (
          <View style={styles.empty}>
            <BodyText muted>No shared trails yet. Create one or join with a code.</BodyText>
          </View>
        )}
      </Screen>
      <BottomBar mapHref="/(app)/explore" />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  header: { flexDirection: "row", alignItems: "flex-start", gap: 10, marginBottom: 22 },
  headerCopy: { flex: 1, gap: 6 },
  stamp: {
    transform: [{ rotate: "3deg" }],
    backgroundColor: colors.yellow,
    paddingHorizontal: 11,
    paddingVertical: 9
  },
  stampText: { color: colors.ink, fontFamily: fonts.mono, fontWeight: "800", fontSize: 10 },
  cards: { gap: 16, marginVertical: 18 },
  icon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderColor: colors.ink,
    borderWidth: 2,
    backgroundColor: colors.white,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 12
  },
  cardTitle: {
    color: colors.ink,
    fontFamily: fonts.display,
    fontSize: 27,
    fontWeight: "700",
    marginBottom: 5
  },
  form: { gap: 12, marginTop: 15 },
  codeBox: {
    marginTop: 14,
    gap: 10,
    padding: 14,
    borderWidth: 2,
    borderStyle: "dashed",
    borderColor: colors.ink,
    borderRadius: 9,
    alignItems: "stretch"
  },
  code: {
    color: colors.ink,
    textAlign: "center",
    fontFamily: fonts.mono,
    fontSize: 34,
    fontWeight: "800",
    letterSpacing: 6
  },
  codeInput: { textAlign: "center", fontFamily: fonts.mono, fontSize: 20, letterSpacing: 5 },
  lightButton: { color: colors.white, fontWeight: "800" },
  darkButton: { color: colors.ink, fontWeight: "800" },
  count: {
    borderRadius: 12,
    backgroundColor: colors.coral,
    paddingHorizontal: 10,
    paddingVertical: 4
  },
  countText: { color: colors.white, fontFamily: fonts.mono, fontSize: 10, fontWeight: "800" },
  groupList: { gap: 12, paddingBottom: 20 },
  groupRow: {
    minHeight: 70,
    paddingHorizontal: 15,
    borderWidth: 2,
    borderColor: colors.ink,
    borderRadius: 9,
    backgroundColor: colors.paper,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between"
  },
  groupName: { color: colors.ink, fontFamily: fonts.body, fontSize: 15, fontWeight: "800" },
  groupCode: { color: "#686D74", fontFamily: fonts.mono, fontSize: 11, marginTop: 3 },
  arrow: { color: colors.ink, fontSize: 22 },
  empty: {
    borderWidth: 2,
    borderColor: "#8D8E88",
    borderStyle: "dashed",
    borderRadius: 9,
    padding: 22,
    alignItems: "center"
  }
});
