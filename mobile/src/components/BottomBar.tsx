import { Pressable, StyleSheet, Text, View } from "react-native";
import { Map, PlusCircle, UserRound } from "lucide-react-native";
import { useRouter } from "expo-router";
import { colors, fonts } from "@/theme";

export function BottomBar({ mapHref, onCreate }: { mapHref: string; onCreate?: () => void }) {
  const router = useRouter();
  const items = [
    { label: "Map", icon: Map, action: () => router.replace(mapHref as never) },
    {
      label: "Create",
      icon: PlusCircle,
      action: onCreate ?? (() => router.replace(`${mapHref}?compose=1` as never))
    },
    { label: "Profile", icon: UserRound, action: () => router.push("/(app)/profile") }
  ];
  return (
    <View style={styles.bar}>
      {items.map(({ label, icon: Icon, action }) => (
        <Pressable
          key={label}
          accessibilityRole="button"
          accessibilityLabel={label}
          onPress={action}
          style={({ pressed }) => [styles.item, pressed && styles.pressed]}
        >
          <Icon color={colors.ink} size={21} strokeWidth={2.2} />
          <Text style={styles.label}>{label}</Text>
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    minHeight: 72,
    paddingBottom: 8,
    paddingTop: 7,
    paddingHorizontal: 8,
    borderTopColor: colors.ink,
    borderTopWidth: 2,
    backgroundColor: colors.paper,
    flexDirection: "row",
    justifyContent: "space-around"
  },
  item: {
    minWidth: 76,
    minHeight: 52,
    borderRadius: 9,
    alignItems: "center",
    justifyContent: "center",
    gap: 2
  },
  pressed: { backgroundColor: colors.yellow },
  label: { color: colors.ink, fontFamily: fonts.body, fontSize: 11, fontWeight: "800" }
});
