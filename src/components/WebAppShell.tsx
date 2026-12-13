import React, { type ReactNode } from "react";
import {
  Alert,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "../web/dom";
import { SafeAreaView } from "../web/safe-area";
import { BottomNav, NAV_ITEMS, type NavTabRoute } from "./BottomNav";
import { useStudentStore } from "../features/student/store/studentStore";
import { useGamificationStore } from "../features/gamification/store/gamificationStore";
import { useAuth } from "../contexts/AuthContext";
import { useAppLayout } from "../theme/layout";
import { useLanguage } from "../i18n/LanguageContext";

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
  const {
    isDesktop,
    isPhone,
    isCompact,
    contentMaxWidth,
    pagePadding,
  } = useAppLayout();
  const { t } = useLanguage();

  const student = useStudentStore((state) => state.student);
  const logoutStudent = useStudentStore((state) => state.logoutStudent);
  const stars = useGamificationStore((state) => state.stars);
  const streak = useGamificationStore((state) => state.streak);
  const { isAuthenticated: parentLoggedIn } = useAuth();

  const studentName =
    student?.nickname && student.nickname.trim() && student.nickname !== "তুমি"
      ? student.nickname
      : t("friend");

  const confirmStudentLogout = () => {
    const recoveryHint = student?.recoveryCode
      ? `\n\nStudent ID: ${student.studentCode}\nRecovery Code: ${student.recoveryCode}\n\n${t("keepCodes")}`
      : student?.studentCode
        ? `\n\nStudent ID: ${student.studentCode}`
        : "";

    Alert.alert(
      t("logoutTitle"),
      `${t("logoutBody")}${recoveryHint}`,
      [
        { text: t("cancel"), style: "cancel" },
        {
          text: t("confirmLogout"),
          style: "destructive",
          onPress: () => {
            void logoutStudent();
          },
        },
      ],
    );
  };

  const brand = (
    <Pressable
      onPress={() => navigation.navigate("Subjects")}
      style={styles.brandButton}
    >
      <Image
        source="/splash-icon.png"
        style={styles.brandLogo}
        resizeMode="contain"
      />
      <View style={styles.brandCopy}>
        <Text style={styles.brandTitle} numberOfLines={1}>
          {title || "NCTB Kids"}
        </Text>
        <Text style={styles.brandSubtitle} numberOfLines={1}>
          {subtitle ||
            (student
              ? `Class ${student.classLevel} · ${studentName}`
              : t("interactiveLearning"))}
        </Text>
      </View>
    </Pressable>
  );

  return (
    <SafeAreaView style={styles.safe} className="nctb-shell">
      <View style={[styles.page, isDesktop && styles.pageDesktop]}>
        {isDesktop ? (
          <View style={styles.sidebar} className="nctb-sidebar">
            {brand}

            <View style={styles.sidebarStats}>
              <View style={styles.statChip}>
                <Text style={styles.statIcon}>⭐</Text>
                <Text style={styles.statText}>{stars}</Text>
              </View>
              <View style={styles.statChip}>
                <Text style={styles.statIcon}>🔥</Text>
                <Text style={styles.statText}>{streak}</Text>
              </View>
            </View>

            <BottomNav
              navigation={navigation}
              active={active}
              variant="sidebar"
            />

            <View style={styles.sidebarFooter}>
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
                <Text style={styles.portalButtonText}>
                  {parentLoggedIn ? t("parentPortal") : t("parentAdmin")}
                </Text>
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
                  <Text style={styles.logoutChipText}>{t("logout")}</Text>
                </Pressable>
              ) : null}
            </View>
          </View>
        ) : null}

        <View style={styles.mainColumn}>
          {!isDesktop ? (
            <View style={styles.topNavBar} className="nctb-topbar">
              <View style={styles.topNavInner}>
                <View style={styles.brandGroup}>
                  {onBack ? (
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={t("back")}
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
                  {brand}
                </View>

                <View style={styles.rightActions}>
                  <View style={styles.statChip}>
                    <Text style={styles.statIcon}>⭐</Text>
                    <Text style={styles.statText}>{stars}</Text>
                  </View>

                  {!isCompact ? (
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
                      styles.iconAction,
                      parentLoggedIn && styles.portalButtonActive,
                      hovered && styles.portalButtonHover,
                      pressed && styles.pressed,
                    ]}
                  >
                    <Text style={styles.portalButtonIcon}>
                      {parentLoggedIn ? "👪" : "🔒"}
                    </Text>
                  </Pressable>

                  {student ? (
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel="Logout Student"
                      onPress={confirmStudentLogout}
                      style={({ hovered, pressed }) => [
                        styles.logoutIcon,
                        hovered && styles.logoutChipHover,
                        pressed && styles.pressed,
                      ]}
                    >
                      <Text style={styles.logoutChipIcon}>↪</Text>
                    </Pressable>
                  ) : null}
                </View>
              </View>
            </View>
          ) : (
            <View style={styles.desktopHeader} className="nctb-topbar">
              <View style={styles.desktopHeaderInner}>
                {onBack ? (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={t("back")}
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
                <View>
                  <Text style={styles.desktopEyebrow}>
                    {t(
                    active === "Subjects"
                      ? "navBooks"
                      : active === "Progress"
                        ? "navProgress"
                        : active === "Leaderboard"
                          ? "navRanks"
                          : active === "Donation"
                            ? "navSupport"
                            : "navSettings",
                  )}
                  </Text>
                  <Text style={styles.desktopTitle}>
                    {title || "NCTB Kids"}
                  </Text>
                </View>
              </View>
            </View>
          )}

          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={[
              styles.scrollContent,
              {
                paddingHorizontal: pagePadding,
                paddingBottom: isDesktop ? 40 : isPhone ? 112 : 120,
              },
            ]}
          >
            <View style={[styles.contentShell, { maxWidth: contentMaxWidth }]}>
              {children}
            </View>
          </ScrollView>

          {!isDesktop ? (
            <View
              style={[
                styles.bottomNavWrap,
                { paddingHorizontal: isPhone ? 10 : 18 },
              ]}
            >
              <View style={[styles.bottomNavInner, { maxWidth: 720 }]}>
                <BottomNav navigation={navigation} active={active} />
              </View>
            </View>
          ) : null}
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: "transparent",
    paddingTop: "var(--safe-top)" as any,
  },
  page: {
    flex: 1,
    backgroundColor: "transparent",
  },
  pageDesktop: {
    flexDirection: "row",
    alignItems: "flex-start",
    minHeight: "100dvh" as any,
  },
  sidebar: {
    width: 268,
    height: "100dvh" as any,
    position: "sticky" as any,
    top: 0,
    paddingHorizontal: 18,
    paddingTop: 22,
    paddingBottom: 20,
    gap: 18,
    backgroundColor: "rgba(255,255,255,0.78)",
    borderRightWidth: 1,
    borderColor: "rgba(215,225,236,0.9)",
  },
  sidebarStats: {
    flexDirection: "row",
    gap: 8,
  },
  sidebarFooter: {
    marginTop: "auto" as any,
    gap: 10,
  },
  mainColumn: {
    flex: 1,
    minWidth: 0,
  },
  topNavBar: {
    backgroundColor: "rgba(255,255,255,0.84)",
    borderBottomWidth: 1,
    borderColor: "rgba(215,225,236,0.95)",
    paddingHorizontal: 12,
    paddingRight: 108,
    paddingVertical: 10,
    zIndex: 20,
  },
  topNavInner: {
    width: "100%",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  desktopHeader: {
    position: "sticky" as any,
    top: 0,
    zIndex: 20,
    backgroundColor: "rgba(255,255,255,0.86)",
    borderBottomWidth: 1,
    borderColor: "rgba(215,225,236,0.9)",
    paddingHorizontal: 28,
    paddingRight: 118,
    paddingVertical: 16,
  },
  desktopHeaderInner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  desktopEyebrow: {
    fontSize: 11,
    fontWeight: "800",
    letterSpacing: 1.2,
    color: "#4F46E5",
    textTransform: "uppercase" as any,
  },
  desktopTitle: {
    marginTop: 2,
    fontSize: 24,
    fontWeight: "900",
    color: "#16182F",
  },
  brandGroup: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    flex: 1,
    minWidth: 0,
  },
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: "#F3F7FA",
    borderWidth: 1,
    borderColor: "#D7E1EC",
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
  backBtnHover: {
    backgroundColor: "#EEF0FF",
  },
  backBtnText: {
    fontSize: 26,
    lineHeight: 28,
    fontWeight: "700",
    color: "#3730A3",
    marginTop: -2,
  },
  brandButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    minWidth: 0,
    flexShrink: 1,
  },
  brandCopy: {
    minWidth: 0,
    flexShrink: 1,
  },
  brandLogo: {
    width: 40,
    height: 40,
    borderRadius: 14,
    backgroundColor: "#FFFFFF",
    flexShrink: 0,
  },
  brandTitle: {
    fontSize: 16,
    fontWeight: "900",
    color: "#16182F",
  },
  brandSubtitle: {
    fontSize: 12,
    fontWeight: "700",
    color: "#5B6B7C",
  },
  rightActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    flexShrink: 0,
  },
  statChip: {
    height: 36,
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 10,
    borderRadius: 18,
    backgroundColor: "#FFF7E8",
    borderWidth: 1,
    borderColor: "#F3D7A1",
  },
  statIcon: {
    fontSize: 14,
  },
  statText: {
    fontSize: 13,
    fontWeight: "900",
    color: "#8A5A08",
  },
  iconAction: {
    width: 36,
    height: 36,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 18,
    backgroundColor: "#16182F",
  },
  portalButton: {
    minHeight: 44,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 14,
    borderRadius: 16,
    backgroundColor: "#16182F",
  },
  portalButtonActive: {
    backgroundColor: "#4F46E5",
  },
  portalButtonHover: {
    opacity: 0.9,
  },
  portalButtonIcon: {
    fontSize: 14,
  },
  portalButtonText: {
    fontSize: 13,
    fontWeight: "800",
    color: "#FFFFFF",
  },
  logoutIcon: {
    width: 36,
    height: 36,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 18,
    backgroundColor: "#FFF1F1",
    borderWidth: 1,
    borderColor: "#F4CCCC",
  },
  logoutChip: {
    minHeight: 44,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 14,
    borderRadius: 16,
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
    fontSize: 13,
    fontWeight: "800",
    color: "#B91C1C",
  },
  pressed: {
    transform: [{ scale: 0.97 }],
    opacity: 0.88,
  },
  scrollContent: {
    paddingTop: 18,
  },
  contentShell: {
    width: "100%",
    alignSelf: "center",
  },
  bottomNavWrap: {
    position: "fixed" as any,
    left: 0,
    right: 0,
    bottom: "calc(10px + var(--safe-bottom))" as any,
    zIndex: 30,
  },
  bottomNavInner: {
    width: "100%",
    alignSelf: "center",
  },
});
