import { useCallback, useEffect, useState } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View
} from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { ArrowLeft, MapPin, MessageSquare, Send } from "lucide-react-native";
import { apiFetch } from "@/lib/api";
import {
  BodyText,
  DisplayTitle,
  ErrorNotice,
  Eyebrow,
  FieldButton,
  LoadingScreen,
  PaperCard
} from "@/components/FieldUi";
import { colors, fonts } from "@/theme";
import type { Comment, Note } from "@/types";

export default function NoteDetailScreen() {
  const router = useRouter();
  const { noteId, groupId } = useLocalSearchParams<{ noteId: string; groupId?: string }>();
  const [note, setNote] = useState<Note | null>(null);
  const [comments, setComments] = useState<Comment[]>([]);
  const [body, setBody] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [posting, setPosting] = useState(false);

  const load = useCallback(async () => {
    if (!noteId) return;
    setLoading(true);
    try {
      const [noteResult, commentResult] = await Promise.all([
        apiFetch<{ note: Note }>(`/api/notes/${noteId}`),
        apiFetch<{ comments: Comment[] }>(`/api/notes/${noteId}/comments`)
      ]);
      setNote(noteResult.note);
      setComments(commentResult.comments);
      setError("");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "The note could not be opened.");
    } finally {
      setLoading(false);
    }
  }, [noteId]);
  useEffect(() => {
    void load();
  }, [load]);

  async function postComment() {
    if (!body.trim() || !noteId) return;
    setPosting(true);
    setError("");
    try {
      const result = await apiFetch<{ comment: Comment }>(`/api/notes/${noteId}/comments`, {
        method: "POST",
        body: JSON.stringify({ body: body.trim() })
      });
      setComments((items) => [result.comment, ...items]);
      setBody("");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "The comment could not be posted.");
    } finally {
      setPosting(false);
    }
  }
  function backToMap() {
    if (groupId) router.replace({ pathname: "/(app)/group/[groupId]", params: { groupId } });
    else router.replace("/(app)/explore");
  }

  if (loading) return <LoadingScreen label="Unfolding the note…" />;
  if (!note)
    return (
      <View style={styles.center}>
        <ErrorNotice message={error || "Note not found."} />
        <FieldButton kind="outline" onPress={backToMap}>
          Back to map
        </FieldButton>
      </View>
    );
  return (
    <KeyboardAvoidingView
      style={styles.root}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <ScrollView contentContainerStyle={styles.content}>
        <Pressable onPress={backToMap} style={styles.back}>
          <ArrowLeft color={colors.ink} size={18} />
          <Text style={styles.backText}>Back to map</Text>
        </Pressable>
        <PaperCard style={styles.noteCard}>
          <View style={styles.tape} />
          <Eyebrow>Pinned note</Eyebrow>
          <DisplayTitle size={42}>{note.title}</DisplayTitle>
          <View style={styles.metaRow}>
            <Text style={styles.author}>@{note.author.username}</Text>
            <Text style={styles.meta}>{new Date(note.createdAt).toLocaleString()}</Text>
          </View>
          <View style={styles.coordinate}>
            <MapPin color={colors.ink} size={13} />
            <Text style={styles.meta}>
              {note.latitude.toFixed(6)}, {note.longitude.toFixed(6)}
            </Text>
          </View>
          <BodyText style={styles.noteBody}>{note.body}</BodyText>
        </PaperCard>
        <View style={styles.commentsHeader}>
          <MessageSquare color={colors.ink} size={21} />
          <Text style={styles.commentsTitle}>Comments</Text>
          <Text style={styles.count}>({comments.length})</Text>
        </View>
        <ErrorNotice message={error} />
        {comments.length ? (
          comments.map((comment) => (
            <View key={comment.id} style={styles.comment}>
              <View style={styles.commentMeta}>
                <Text style={styles.author}>@{comment.author.username}</Text>
                <Text style={styles.meta}>{new Date(comment.createdAt).toLocaleString()}</Text>
              </View>
              <BodyText>{comment.body}</BodyText>
            </View>
          ))
        ) : (
          <View style={styles.empty}>
            <BodyText muted>No comments yet. Add the first field note.</BodyText>
          </View>
        )}
      </ScrollView>
      <View style={styles.composer}>
        <TextInput
          value={body}
          onChangeText={setBody}
          multiline
          placeholder="Add a comment…"
          placeholderTextColor="#777C82"
          style={styles.commentInput}
        />
        <FieldButton loading={posting} style={styles.send} onPress={postComment}>
          <Send color={colors.white} size={19} />
        </FieldButton>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  content: { padding: 18, paddingBottom: 120 },
  center: {
    flex: 1,
    padding: 20,
    gap: 15,
    alignItems: "stretch",
    justifyContent: "center",
    backgroundColor: colors.background
  },
  back: {
    minHeight: 44,
    alignSelf: "flex-start",
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
    marginBottom: 10
  },
  backText: { color: colors.ink, fontFamily: fonts.body, fontWeight: "800" },
  noteCard: { overflow: "hidden", paddingVertical: 26 },
  tape: {
    position: "absolute",
    right: 22,
    top: -4,
    width: 94,
    height: 34,
    backgroundColor: "rgba(232,106,91,0.2)",
    transform: [{ rotate: "2deg" }]
  },
  metaRow: { marginTop: 5, flexDirection: "row", flexWrap: "wrap", gap: 10 },
  author: { color: colors.ink, fontFamily: fonts.body, fontSize: 12, fontWeight: "800" },
  meta: { color: "#73777B", fontFamily: fonts.mono, fontSize: 10 },
  coordinate: { marginTop: 5, flexDirection: "row", alignItems: "center", gap: 4 },
  noteBody: { marginTop: 22, fontSize: 17, lineHeight: 29 },
  commentsHeader: {
    marginTop: 30,
    marginBottom: 13,
    flexDirection: "row",
    alignItems: "center",
    gap: 8
  },
  commentsTitle: { color: colors.ink, fontFamily: fonts.display, fontSize: 27, fontWeight: "700" },
  count: { color: "#777C82", fontFamily: fonts.mono, fontSize: 11 },
  comment: {
    marginBottom: 10,
    padding: 14,
    borderWidth: 2,
    borderColor: "#8A8A83",
    borderRadius: 9,
    backgroundColor: colors.paper
  },
  commentMeta: { marginBottom: 7, flexDirection: "row", justifyContent: "space-between", gap: 8 },
  empty: {
    padding: 22,
    borderWidth: 2,
    borderStyle: "dashed",
    borderColor: "#97978F",
    borderRadius: 9,
    alignItems: "center"
  },
  composer: {
    padding: 10,
    paddingBottom: 14,
    borderTopWidth: 2,
    borderTopColor: colors.ink,
    backgroundColor: colors.paper,
    flexDirection: "row",
    alignItems: "flex-end",
    gap: 8
  },
  commentInput: {
    flex: 1,
    minHeight: 52,
    maxHeight: 110,
    paddingHorizontal: 13,
    paddingVertical: 12,
    borderWidth: 2,
    borderColor: "#6A6D70",
    borderRadius: 9,
    backgroundColor: colors.white,
    color: colors.ink,
    fontFamily: fonts.body,
    fontSize: 15
  },
  send: { width: 52, minHeight: 52, paddingHorizontal: 0 }
});
