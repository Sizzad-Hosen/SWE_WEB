import React from "react";
import {
  Pressable,
  StyleSheet,
  Text,
  View,
} from "../web/dom";

export type NavTabRoute =
  | "Subjects"
  | "Progress"
  | "Leaderboard"
  | "Donation"
  | "Settings";

type Props = {
  navigation: any;
  active: NavTabRoute;
};

export const NAV_ITEMS: Array<{
  route: NavTabRoute;
  icon: string;
  label: string;
  labelEn: string;
}> = [
  {
    route: "Subjects",
    icon: "📚",
    label: "বই",
    labelEn: "Books",
  },
  {
    route: "Progress",
    icon: "📊",
    label: "অগ্রগতি",
    labelEn: "Progress",
  },
  {
    route: "Leaderboard",
    icon: "🏆",
    label: "সেরা",
    labelEn: "Ranks",
  },
  {
    route: "Donation",
    icon: "❤️",
    label: "সহায়তা",
    labelEn: "Support",
  },
  {
    route: "Settings",
    icon: "⚙️",
    label: "সেটিংস",
    labelEn: "Settings",
  },
];

export function BottomNav({
  navigation,
  active,
}: Props) {
  return (
    <View style={styles.bar}>
      {NAV_ITEMS.map((item) => {
        const selected = item.route === active;

        return (
          <Pressable
            key={item.route}
            accessibilityRole="button"
            accessibilityLabel={item.labelEn}
            onPress={() => navigation.navigate(item.route)}
            style={({ pressed, hovered }) => [
              styles.item,
              hovered && !selected && styles.hovered,
              pressed && styles.pressed,
            ]}
          >
            <View
              style={[
                styles.iconBubble,
                selected && styles.selectedBubble,
              ]}
            >
              <Text style={styles.icon}>{item.icon}</Text>
            </View>

            <Text
              style={[
                styles.label,
                selected && styles.selectedLabel,
              ]}
              numberOfLines={1}
            >
              {item.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    minHeight: 68,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-around",
    paddingHorizontal: 8,
    paddingVertical: 6,
    borderWidth: 1,
    borderColor: "#E3DDF0",
    borderRadius: 24,
    backgroundColor: "#FFFFFF",
    shadowColor: "#2F2268",
    shadowOffset: {
      width: 0,
      height: 6,
    },
    shadowOpacity: 0.1,
    shadowRadius: 16,
    elevation: 6,
  },
  item: {
    flex: 1,
    minWidth: 0,
    alignItems: "center",
    paddingVertical: 4,
    borderRadius: 16,
  },
  hovered: {
    backgroundColor: "#F8F6FC",
  },
  pressed: {
    transform: [{ scale: 0.96 }],
    opacity: 0.88,
  },
  iconBubble: {
    minWidth: 44,
    height: 30,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 15,
  },
  selectedBubble: {
    backgroundColor: "#EDE5FF",
  },
  icon: {
    fontSize: 18,
  },
  label: {
    maxWidth: "100%",
    marginTop: 3,
    fontSize: 11,
    fontWeight: "700",
    color: "#6C6478",
    textAlign: "center",
  },
  selectedLabel: {
    color: "#5D3EB3",
    fontWeight: "900",
  },
});
