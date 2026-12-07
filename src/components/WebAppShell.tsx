import React, { type ReactNode } from "react";
import {
  Alert,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from "../web/dom";
import { SafeAreaView } from "../web/safe-area";
import { BottomNav, NAV_ITEMS, type NavTabRoute } from "./BottomNav";
import { useStudentStore } from "../features/student/store/studentStore";
import { useGamificationStore } from "../features/gamification/store/gamificationStore";
import { useAuth } from "../contexts/AuthContext";

type Props = {
  navigation: any;
  active: NavTabRoute;
  title?: string;
  subtitle?: string;
  onBack?: () => void;
  children: ReactNode;
};

export function WebAppShell({
  navigation,
  active,
  title,
  subtitle,
  onBack,
  children,
}: Props) {
  const { width } = useWindowDimensions();
  const isDesktop = width >= 840;
  const isTablet = width >= 600;

  const student = useStudentStore((state) => state.student);
  const logoutStudent = useStudentStore((state) => state.logoutStudent);
  const stars = useGamificationStore((state) => state.stars);
  const streak = useGamificationStore((state) => state.streak);
  const { isAuthenticated: parentLoggedIn } = useAuth();

  const studentName =
    student?.nickname && student.nickname.trim() && student.nickname !== "তুমি"
      ? student.nickname
      : "বন্ধু";

  const confirmStudentLogout = () => {
    const recoveryHint = student?.recoveryCode
      ? `\n\nStudent ID: ${student.studentCode}\nRecovery Code: ${student.recoveryCode}\n\nএই তথ্যগুলো সংরক্ষণ করে রাখলে পরে আবার একই profile ফিরিয়ে আনা যাবে।`
      : student?.studentCode
        ? `\n\nStudent ID: ${student.studentCode}`
        : "";

    Alert.alert(
      "Student Profile থেকে Logout করবেন?",
      `Logout করলে এই device থেকে বর্তমান শিক্ষার্থীর সেশন বন্ধ হবে এবং নতুন Class নির্বাচন বা Account Restore screen খুলবে।${recoveryHint}`,
      [
        { text: "বাতিল", style: "cancel" },
        {
          text: "Logout করি",
          style: "destructive",
          onPress: () => {
            void logoutStudent();
          },
        },
      ],
    );
  };

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.page}>
        {/* Top Bar */}
        <View style={styles.topNavBar}>
          <View style={[styles.topNavInner, { maxWidth: 1080 }]}>
            <View style={styles.brandGroup}>
              {onBack ? (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="ফিরে যাই"
                  onPress={onBack}
                  style={({ pressed, hovered }) => [
                    styles.backBtn,
                    hovered && styles.backBtnHover,
                    pressed && styles.pressed,
                  ]}
                >
                  <Text style={styles.backBtnText}>‹</Text>
                </Pressable>
              ) : null}

              <Pressable
                onPress={() => navigation.navigate("Subjects")}
                style={styles.brandButton}
              >
                <Image
                  source="/splash-icon.png"
                  style={styles.brandLogo}
                  resizeMode="contain"
                />
                <View>
                  <Text style={styles.brandTitle}>
                    {title || "NCTB Kids"}
                  </Text>
                  <Text style={styles.brandSubtitle}>
                    {subtitle ||
                      (student
                        ? `Class ${student.classLevel} · ${studentName}`
                        : "Interactive Learning")}
                  </Text>
                </View>
              </Pressable>
            </View>

            {isDesktop ? (
              <View style={styles.desktopTabs}>
                {NAV_ITEMS.map((item) => {
                  const selected = item.route === active;
                  return (
                    <Pressable
                      key={item.route}
                      accessibilityRole="button"
                      onPress={() => navigation.navigate(item.route)}
                      style={({ hovered, pressed }) => [
                        styles.desktopTab,
                        selected && styles.desktopTabActive,
                        hovered && !selected && styles.desktopTabHover,
                        pressed && styles.pressed,
                      ]}
                    >
                      <Text style={styles.desktopTabIcon}>{item.icon}</Text>
                      <Text
                        style={[
                          styles.desktopTabLabel,
                          selected && styles.desktopTabLabelActive,
                        ]}
                      >
                        {item.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            ) : null}

            <View style={styles.rightActions}>
              <View style={styles.statChip}>
                <Text style={styles.statIcon}>⭐</Text>
                <Text style={styles.statText}>{stars}</Text>
              </View>

              {isTablet ? (
                <View style={styles.statChip}>
                  <Text style={styles.statIcon}>🔥</Text>
                  <Text style={styles.statText}>{streak}</Text>
                </View>
              ) : null}

              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Parent / Admin Portal"
                onPress={() =>
                  navigation.navigate("AdultGate", {
                    destination: "parent",
                  })
                }
                style={({ hovered, pressed }) => [
                  styles.portalButton,
                  parentLoggedIn && styles.portalButtonActive,
                  hovered && styles.portalButtonHover,
                  pressed && styles.pressed,
                ]}
              >
                <Text style={styles.portalButtonIcon}>
                  {parentLoggedIn ? "👪" : "🔒"}
                </Text>
                {isTablet ? (
                  <Text style={styles.portalButtonText}>
                    {parentLoggedIn ? "Parent Portal" : "Parent / Admin"}
                  </Text>
                ) : null}
              </Pressable>

              {student ? (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Logout Student"
                  onPress={confirmStudentLogout}
                  style={({ hovered, pressed }) => [
                    styles.logoutChip,
                    hovered && styles.logoutChipHover,
                    pressed && styles.pressed,
                  ]}
                >
                  <Text style={styles.logoutChipIcon}>↪</Text>
                  {isTablet ? (
                    <Text style={styles.logoutChipText}>Logout</Text>
                  ) : null}
                </Pressable>
              ) : null}
            </View>
          </View>
        </View>

        {/* Scrollable Content */}
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={[
            styles.scrollContent,
            {
              paddingHorizontal: isDesktop ? 28 : isTablet ? 20 : 14,
              paddingBottom: isDesktop ? 40 : 104,
            },
          ]}
        >
          <View style={[styles.contentShell, { maxWidth: 1080 }]}>
            {children}
          </View>
        </ScrollView>

        {/* Mobile Bottom Navigation */}
        {!isDesktop ? (
          <View
            style={[
              styles.bottomNavWrap,
              { paddingHorizontal: isTablet ? 20 : 12 },
            ]}
          >
            <View style={[styles.bottomNavInner, { maxWidth: 640 }]}>
              <BottomNav navigation={navigation} active={active} />
            </View>
          </View>
        ) : null}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: "#F6F4FA",
  },
  page: {
    flex: 1,
    backgroundColor: "#F6F4FA",
  },
  topNavBar: {
    backgroundColor: "#FFFFFF",
    borderBottomWidth: 1,
    borderColor: "#E7E1F2",
    paddingHorizontal: 16,
    paddingVertical: 10,
    shadowColor: "#241842",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 2,
    zIndex: 20,
  },
  topNavInner: {
    width: "100%",
    alignSelf: "center",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  },
  brandGroup: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: "#F5F2FB",
    borderWidth: 1,
    borderColor: "#E4DDF0",
    alignItems: "center",
    justifyContent: "center",
  },
  backBtnHover: {
    backgroundColor: "#EAE3F8",
  },
  backBtnText: {
    fontSize: 26,
    lineHeight: 28,
    fontWeight: "700",
    color: "#2F2268",
    marginTop: -2,
  },
  brandButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  brandLogo: {
    width: 40,
    height: 40,
    borderRadius: 12,
  },
  brandTitle: {
    fontSize: 16,
    fontWeight: "900",
    color: "#1E1928",
  },
  brandSubtitle: {
    fontSize: 12,
    fontWeight: "700",
    color: "#6C647A",
  },
  desktopTabs: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    padding: 4,
    borderRadius: 16,
    backgroundColor: "#F5F2FB",
    borderWidth: 1,
    borderColor: "#E8E2F4",
  },
  desktopTab: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 13,
    paddingVertical: 8,
    borderRadius: 12,
  },
  desktopTabActive: {
    backgroundColor: "#FFFFFF",
    shadowColor: "#2F2268",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 6,
  },
  desktopTabHover: {
    backgroundColor: "rgba(255,255,255,0.65)",
  },
  desktopTabIcon: {
    fontSize: 15,
  },
  desktopTabLabel: {
    fontSize: 13,
    fontWeight: "800",
    color: "#605870",
  },
  desktopTabLabelActive: {
    color: "#5D3EB3",
    fontWeight: "900",
  },
  rightActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  statChip: {
    height: 36,
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 11,
    borderRadius: 18,
    backgroundColor: "#FFF7DF",
    borderWidth: 1,
    borderColor: "#F5E2A8",
  },
  statIcon: {
    fontSize: 14,
  },
  statText: {
    fontSize: 13,
    fontWeight: "900",
    color: "#5B4510",
  },
  portalButton: {
    height: 36,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 12,
    borderRadius: 18,
    backgroundColor: "#1E1928",
  },
  portalButtonActive: {
    backgroundColor: "#5D3EB3",
  },
  portalButtonHover: {
    opacity: 0.9,
  },
  portalButtonIcon: {
    fontSize: 14,
  },
  portalButtonText: {
    fontSize: 12,
    fontWeight: "800",
    color: "#FFFFFF",
  },
  logoutChip: {
    height: 36,
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 11,
    borderRadius: 18,
    backgroundColor: "#FFF1F1",
    borderWidth: 1,
    borderColor: "#F4CCCC",
  },
  logoutChipHover: {
    backgroundColor: "#FFE2E2",
  },
  logoutChipIcon: {
    fontSize: 14,
    fontWeight: "900",
    color: "#C53030",
  },
  logoutChipText: {
    fontSize: 12,
    fontWeight: "800",
    color: "#B91C1C",
  },
  pressed: {
    transform: [{ scale: 0.97 }],
    opacity: 0.88,
  },
  scrollContent: {
    paddingTop: 20,
  },
  contentShell: {
    width: "100%",
    alignSelf: "center",
  },
  bottomNavWrap: {
    position: "fixed" as any,
    left: 0,
    right: 0,
    bottom: 12,
    zIndex: 30,
  },
  bottomNavInner: {
    width: "100%",
    alignSelf: "center",
  },
});
