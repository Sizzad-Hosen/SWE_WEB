import React from "react";
import {
  Pressable,
  StyleSheet,
  Text,
  View,
} from "../web/dom";
import { useLanguage } from "../i18n/LanguageContext";

export type NavTabRoute =
  | "Subjects"
  | "Progress"
  | "Leaderboard"
  | "Donation"
  | "Settings";

type Props = {
  navigation: any;
  active: NavTabRoute;
  variant?: "dock" | "sidebar";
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
  variant = "dock",
}: Props) {
  const sidebar = variant === "sidebar";
  const { t } = useLanguage();
  const labels: Record<NavTabRoute, string> = {
    Subjects: t("navBooks"),
    Progress: t("navProgress"),
    Leaderboard: t("navRanks"),
    Donation: t("navSupport"),
    Settings: t("navSettings"),
  };

  return (
    <View style={[styles.bar, sidebar && styles.sidebarBar]} className={sidebar ? undefined : "nctb-dock"}>
      {NAV_ITEMS.map((item) => {
        const selected = item.route === active;

        return (
          <Pressable
            key={item.route}
            accessibilityRole="button"
            accessibilityLabel={labels[item.route]}
            onPress={() => navigation.navigate(item.route)}
            style={({ pressed, hovered }) => [
              styles.item,
              sidebar && styles.sidebarItem,
              selected && (sidebar ? styles.sidebarSelected : styles.selectedItem),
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
                sidebar && styles.sidebarLabel,
                selected && styles.selectedLabel,
              selected && sidebar && styles.sidebarSelectedLabel,
              ]}
              numberOfLines={1}
            >
              {labels[item.route]}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    minHeight: 72,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-around",
    paddingHorizontal: 8,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: "rgba(215, 225, 236, 0.95)",
    borderRadius: 28,
    backgroundColor: "rgba(255,255,255,0.92)",
    shadowColor: "#16182F",
    shadowOffset: {
      width: 0,
      height: 12,
    },
    shadowOpacity: 0.12,
    shadowRadius: 24,
    elevation: 8,
  },
  sidebarBar: {
    minHeight: 0,
    flexDirection: "column",
    alignItems: "stretch",
    justifyContent: "flex-start",
    gap: 6,
    paddingHorizontal: 0,
    paddingVertical: 0,
    borderWidth: 0,
    backgroundColor: "transparent",
    boxShadow: "none",
    elevation: 0,
  },
  item: {
    flex: 1,
    minWidth: 0,
    minHeight: 52,
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 4,
    borderRadius: 18,
  },
  sidebarItem: {
    flex: 0,
    minHeight: 48,
    flexDirection: "row",
    justifyContent: "flex-start",
    gap: 10,
    paddingHorizontal: 12,
  },
  selectedItem: {
    backgroundColor: "rgba(79, 70, 229, 0.08)",
  },
  sidebarSelected: {
    backgroundColor: "#4F46E5",
  },
  hovered: {
    backgroundColor: "rgba(79, 70, 229, 0.06)",
  },
  pressed: {
    transform: [{ scale: 0.96 }],
    opacity: 0.88,
  },
  iconBubble: {
    minWidth: 40,
    height: 30,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 15,
  },
  selectedBubble: {
    backgroundColor: "rgba(79, 70, 229, 0.12)",
  },
  icon: {
    fontSize: 18,
  },
  label: {
    maxWidth: "100%",
    marginTop: 3,
    fontSize: 11,
    fontWeight: "700",
    color: "#5B6B7C",
    textAlign: "center",
  },
  sidebarLabel: {
    marginTop: 0,
    fontSize: 14,
    textAlign: "left",
    color: "#314155",
    fontWeight: "800",
  },
  selectedLabel: {
    color: "#4F46E5",
    fontWeight: "900",
  },
  sidebarSelectedLabel: {
    color: "#FFFFFF",
  },
});
