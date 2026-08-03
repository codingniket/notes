import { useEffect, useState } from "react";
import { useLocalSearchParams } from "expo-router";
import { MapScreen } from "@/components/MapScreen";
import { ErrorNotice, LoadingScreen, Screen } from "@/components/FieldUi";
import { apiFetch } from "@/lib/api";
import type { Group } from "@/types";

export default function GroupMapScreen() {
  const { groupId } = useLocalSearchParams<{ groupId: string }>();
  const [group, setGroup] = useState<Group | null>(null);
  const [error, setError] = useState("");
  useEffect(() => {
    if (groupId)
      void apiFetch<{ group: Group }>(`/api/groups/${groupId}`)
        .then((result) => setGroup(result.group))
        .catch((reason) =>
          setError(reason instanceof Error ? reason.message : "Group could not be loaded.")
        );
  }, [groupId]);
  if (error)
    return (
      <Screen>
        <ErrorNotice message={error} />
      </Screen>
    );
  if (!group) return <LoadingScreen label="Opening the shared trail…" />;
  return <MapScreen scope="group" groupId={group.id} title={group.name} />;
}
