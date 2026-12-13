import React, { useCallback, useEffect, useState } from "react";
import {
  Alert,
  Linking,
  Modal,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TextInput,
  useWindowDimensions,
  View,
} from "../../../web/dom";

import { WebAppShell } from "../../../components/WebAppShell";
import { env } from "../../../config/env";
import { isSupabaseConfigured } from "../../../config/supabase";
import { useAuth } from "../../../contexts/AuthContext";
import type { ScreenProps } from "../../../navigation/routes";
import { adminService, type AdminUser } from "../../admin/services/adminService";
import { useGamificationStore } from "../../gamification/store/gamificationStore";
import { useStudentStore } from "../../student/store/studentStore";
import { useLanguage } from "../../../i18n/LanguageContext";

const APP_VERSION = "2.0.0";

const AVATAR_OPTIONS: Array<{ key: "tiger-1" | "lion-1" | "panda-1"; emoji: string; labelKey: string }> = [
  { key: "tiger-1", emoji: "🐯", labelKey: "avatarTiger" },
  { key: "lion-1", emoji: "🦁", labelKey: "avatarLion" },
  { key: "panda-1", emoji: "🐼", labelKey: "avatarPanda" },
];

export default function SettingsScreen({
  navigation,
}: ScreenProps<"Settings">) {
  const { width } = useWindowDimensions();
  const { t, locale } = useLanguage();
  const isWide = width >= 900;

  const student = useStudentStore((state) => state.student);
  const refreshParentLink = useStudentStore((state) => state.linkParent);
  const updateProfile = useStudentStore((state) => state.updateProfile);
  const logoutStudent = useStudentStore((state) => state.logoutStudent);
  const syncCloudProgress = useStudentStore((state) => state.syncCloudProgress);

  const lastSyncAt = useGamificationStore((state) => state.lastSyncAt);
  const { user: parentUser, isAuthenticated: parentLoggedIn, logout: logoutParent } = useAuth();

  const [nickname, setNickname] = useState(student?.nickname ?? "");
  const [selectedClass, setSelectedClass] = useState(student?.classLevel ?? 1);
  const [selectedAvatarKey, setSelectedAvatarKey] = useState<"tiger-1" | "lion-1" | "panda-1">(
    student?.avatar === "🦁" ? "lion-1" : student?.avatar === "🐼" ? "panda-1" : "tiger-1",
  );
  const [savingProfile, setSavingProfile] = useState(false);

  const [showRecoveryCode, setShowRecoveryCode] = useState(false);
  const [refreshingLink, setRefreshingLink] = useState(false);
  const [syncingCloud, setSyncingCloud] = useState(false);
  const [adminUser, setAdminUser] = useState<AdminUser | null>(null);
  const [privacyModalOpen, setPrivacyModalOpen] = useState(false);

  useEffect(() => {
    if (student) {
      setNickname(student.nickname);
      setSelectedClass(student.classLevel);
      setSelectedAvatarKey(
        student.avatar === "🦁" ? "lion-1" : student.avatar === "🐼" ? "panda-1" : "tiger-1",
      );
    }
  }, [student]);

  const loadAdminStatus = useCallback(async () => {
    try {
      const current = await adminService.getCurrentAdmin();
      setAdminUser(current);
    } catch {
      setAdminUser(null);
    }
  }, []);

  useEffect(() => {
    void loadAdminStatus();
  }, [loadAdminStatus]);

  const handleSaveProfile = async () => {
    if (!student) return;
    setSavingProfile(true);
    try {
      await updateProfile({
        nickname: nickname.trim() || student.nickname,
        classLevel: selectedClass,
        avatarKey: selectedAvatarKey,
      });
      Alert.alert(
        t("profileUpdated"),
        t("profileUpdatedBody"),
      );
    } catch (err) {
      Alert.alert(
        t("updateFailed"),
        err instanceof Error ? err.message : t("tryAgainLater"),
      );
    } finally {
      setSavingProfile(false);
    }
  };

  const shareRecoveryDetails = async () => {
    if (!student) return;
    try {
      await Share.share({
        title: "NCTB Kids Student Recovery Details",
        message:
          `Student ID: ${student.studentCode}\n` +
          (student.recoveryCode ? `Recovery Code: ${student.recoveryCode}\n` : "") +
          `Class: ${student.classLevel}`,
      });
    } catch {
      Alert.alert(t("copyFailed"), t("copyFailedBody"));
    }
  };

  const handleRefreshParentLink = async () => {
    if (!student) return;
    setRefreshingLink(true);
    try {
      await refreshParentLink();
      const updated = useStudentStore.getState().student;
      Alert.alert(
        t("parentLinkStatus"),
        updated?.parentLinked ? t("parentLinkedYes") : t("parentLinkedNo"),
      );
    } catch (err) {
      Alert.alert(
        t("statusFailed"),
        err instanceof Error ? err.message : t("tryAgainLater"),
      );
    } finally {
      setRefreshingLink(false);
    }
  };

  const handleCloudSync = async () => {
    setSyncingCloud(true);
    try {
      await syncCloudProgress();
      Alert.alert(t("syncComplete"), t("syncCompleteBody"));
    } catch (err) {
      Alert.alert(
        t("syncNotDone"),
        err instanceof Error ? err.message : t("tryAgainLater"),
      );
    } finally {
      setSyncingCloud(false);
    }
  };

  const confirmStudentLogout = () => {
    const backupInfo = student?.recoveryCode
      ? `\n\nStudent ID: ${student.studentCode}\nRecovery Code: ${student.recoveryCode}\n\n${t("keepCodes")}`
      : student?.studentCode
        ? `\n\nStudent ID: ${student.studentCode}`
        : "";

    Alert.alert(
      t("studentLogoutTitle"),
      `${t("studentLogoutBody")}${backupInfo}`,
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

  const confirmParentLogout = () => {
    Alert.alert(
      t("parentLogoutTitle"),
      t("parentLogoutBody"),
      [
        { text: t("no"), style: "cancel" },
        {
          text: t("parentLogout"),
          style: "destructive",
          onPress: () => {
            void logoutParent().then(() => {
              Alert.alert(t("loggedOut"), t("parentLoggedOutBody"));
            });
          },
        },
      ],
    );
  };

  const confirmAdminLogout = () => {
    Alert.alert(
      t("adminLogoutTitle"),
      t("adminLogoutBody"),
      [
        { text: t("no"), style: "cancel" },
        {
          text: t("adminLogout"),
          style: "destructive",
          onPress: () => {
            void adminService.logout().then(() => {
              setAdminUser(null);
              Alert.alert(t("loggedOut"), t("adminLoggedOut"));
            });
          },
        },
      ],
    );
  };

  const openPrivacy = () => {
    if (env.PRIVACY_POLICY_URL) {
      void Linking.openURL(env.PRIVACY_POLICY_URL);
      return;
    }
    setPrivacyModalOpen(true);
  };

  const openDeletion = () => {
    if (env.ACCOUNT_DELETION_URL) {
      void Linking.openURL(env.ACCOUNT_DELETION_URL);
      return;
    }
    Alert.alert(
      t("deletionTitle"),
      t("deletionBody"),
    );
  };

  return (
    <WebAppShell
      navigation={navigation}
      active="Settings"
      title={t("settingsTitle")}
      subtitle="Profile, Cloud Sync, Logout & Controls"
      onBack={() => navigation.goBack()}
    >
      <View style={styles.layout}>
        <View style={[styles.columns, !isWide && styles.columnsStack]}>
          {/* Left Column: Student Profile & Credentials */}
          <View style={styles.col}>
            <View style={styles.card}>
              <View style={styles.cardTop}>
                <View style={styles.avatarLg}>
                  <Text style={styles.avatarLgText}>{student?.avatar ?? "🐯"}</Text>
                </View>
                <View style={styles.cardTopCopy}>
                  <Text style={styles.eyebrow}>STUDENT PROFILE</Text>
                  <Text style={styles.cardTitle}>
                    {student?.nickname && student.nickname !== "তুমি"
                      ? student.nickname
                      : "NCTB Kids Student"}
                  </Text>
                  <Text style={styles.cardMeta}>
                    Class {student?.classLevel ?? 1} ·{" "}
                    {student?.parentLinked ? "Parent Linked ✓" : "Guest Profile"}
                  </Text>
                </View>
              </View>

              <Text style={styles.fieldLabel}>{t("nicknameLabel")}</Text>
              <TextInput
                value={nickname}
                onChangeText={setNickname}
                placeholder={t("nicknamePlaceholder")}
                style={styles.input}
              />

              <Text style={styles.fieldLabel}>{t("pickAvatar")}</Text>
              <View style={styles.chipRow}>
                {AVATAR_OPTIONS.map((opt) => {
                  const active = selectedAvatarKey === opt.key;
                  return (
                    <Pressable
                      key={opt.key}
                      onPress={() => setSelectedAvatarKey(opt.key)}
                      style={[styles.choiceChip, active && styles.choiceChipActive]}
                    >
                      <Text style={styles.choiceEmoji}>{opt.emoji}</Text>
                      <Text
                        style={[
                          styles.choiceText,
                          active && styles.choiceTextActive,
                        ]}
                      >
                        {t(opt.labelKey)}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>

              <Text style={styles.fieldLabel}>{t("classLevel")}</Text>
              <View style={styles.chipRow}>
                {[1, 2, 3].map((lvl) => {
                  const active = selectedClass === lvl;
                  return (
                    <Pressable
                      key={lvl}
                      onPress={() => setSelectedClass(lvl)}
                      style={[styles.choiceChip, active && styles.choiceChipActive]}
                    >
                      <Text
                        style={[
                          styles.choiceText,
                          active && styles.choiceTextActive,
                        ]}
                      >
                        Class {lvl}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>

              <Pressable
                disabled={savingProfile}
                onPress={() => void handleSaveProfile()}
                style={({ pressed }) => [
                  styles.primaryBtn,
                  savingProfile && styles.disabled,
                  pressed && styles.pressed,
                ]}
              >
                <Text style={styles.primaryBtnText}>
                  {savingProfile ? t("saving") : t("saveProfile")}
                </Text>
              </Pressable>
            </View>

            {/* Credentials & Backup Card */}
            {student ? (
              <View style={styles.card}>
                <Text style={styles.eyebrow}>BACKUP & PARENT LINKING</Text>
                <Text style={styles.cardTitle}>{t("recoveryInfo")}</Text>

                <View style={styles.credBox}>
                  <View style={styles.credRow}>
                    <Text style={styles.credLabel}>STUDENT ID</Text>
                    <Text style={styles.credVal} selectable>
                      {student.studentCode}
                    </Text>
                  </View>

                  {student.recoveryCode ? (
                    <View style={styles.credRow}>
                      <Text style={styles.credLabel}>RECOVERY CODE</Text>
                      <View style={styles.recoveryRow}>
                        <Text style={styles.credVal} selectable>
                          {showRecoveryCode ? student.recoveryCode : "••••-••••"}
                        </Text>
                        <Pressable
                          onPress={() => setShowRecoveryCode((v) => !v)}
                          style={styles.smallBtn}
                        >
                          <Text style={styles.smallBtnText}>
                            {showRecoveryCode ? t("hide") : t("show")}
                          </Text>
                        </Pressable>
                      </View>
                    </View>
                  ) : null}
                </View>

                <View style={styles.btnPair}>
                  <Pressable
                    onPress={() => void shareRecoveryDetails()}
                    style={styles.secondaryBtn}
                  >
                    <Text style={styles.secondaryBtnText}>↗ Copy / Share ID</Text>
                  </Pressable>
                  <Pressable
                    disabled={refreshingLink}
                    onPress={() => void handleRefreshParentLink()}
                    style={styles.secondaryBtn}
                  >
                    <Text style={styles.secondaryBtnText}>
                      {refreshingLink ? t("checking") : "↻ Link Status"}
                    </Text>
                  </Pressable>
                </View>
              </View>
            ) : null}
          </View>

          {/* Right Column: Session / Logout & Portals & App Info */}
          <View style={styles.col}>
            <View style={styles.card}>
              <Text style={styles.eyebrow}>ACCOUNT & SESSION CONTROL</Text>
              <Text style={styles.cardTitle}>{t("logoutPortal")}</Text>

              {/* Student Logout */}
              <View style={styles.sessionBox}>
                <View style={styles.sessionInfo}>
                  <Text style={styles.sessionTitle}>🧒 Student Session</Text>
                  <Text style={styles.sessionSub}>
                    {student
                      ? `${student.studentCode} · Class ${student.classLevel}`
                      : t("noStudentSession")}
                  </Text>
                </View>
                {student ? (
                  <Pressable
                    onPress={confirmStudentLogout}
                    style={({ pressed }) => [styles.logoutBtn, pressed && styles.pressed]}
                  >
                    <Text style={styles.logoutBtnText}>↪ Student Logout</Text>
                  </Pressable>
                ) : null}
              </View>

              {/* Parent Session */}
              <View style={styles.sessionBox}>
                <View style={styles.sessionInfo}>
                  <Text style={styles.sessionTitle}>👪 Parent Account</Text>
                  <Text style={styles.sessionSub}>
                    {parentLoggedIn
                      ? `${parentUser?.name} (${parentUser?.email})`
                      : t("parentLoggedOut")}
                  </Text>
                </View>
                <View style={styles.sessionBtns}>
                  <Pressable
                    onPress={() =>
                      navigation.navigate("AdultGate", { destination: "parent" })
                    }
                    style={styles.portalBtn}
                  >
                    <Text style={styles.portalBtnText}>
                      {parentLoggedIn ? "Dashboard" : "Parent Login"}
                    </Text>
                  </Pressable>
                  {parentLoggedIn ? (
                    <Pressable
                      onPress={confirmParentLogout}
                      style={styles.logoutBtn}
                    >
                      <Text style={styles.logoutBtnText}>Logout</Text>
                    </Pressable>
                  ) : null}
                </View>
              </View>

              {/* Admin Session */}
              <View style={styles.sessionBox}>
                <View style={styles.sessionInfo}>
                  <Text style={styles.sessionTitle}>🛠️ Admin Studio</Text>
                  <Text style={styles.sessionSub}>
                    {adminUser
                      ? `${adminUser.name} (${adminUser.role})`
                      : "Curriculum, activities এবং quiz management"}
                  </Text>
                </View>
                <View style={styles.sessionBtns}>
                  <Pressable
                    onPress={() =>
                      navigation.navigate("AdultGate", { destination: "admin" })
                    }
                    style={styles.portalBtn}
                  >
                    <Text style={styles.portalBtnText}>
                      {adminUser ? "Admin Panel" : "Admin Login"}
                    </Text>
                  </Pressable>
                  {adminUser ? (
                    <Pressable
                      onPress={confirmAdminLogout}
                      style={styles.logoutBtn}
                    >
                      <Text style={styles.logoutBtnText}>Logout</Text>
                    </Pressable>
                  ) : null}
                </View>
              </View>
            </View>

            {/* Cloud & Safety */}
            <View style={styles.card}>
              <Text style={styles.eyebrow}>CLOUD & SAFETY</Text>
              <Text style={styles.cardTitle}>{t("cloudSafety")}</Text>

              <View style={styles.pillGrid}>
                <InfoTile label="Version" value={APP_VERSION} />
                <InfoTile
                  label="Supabase Cloud"
                  value={isSupabaseConfigured ? "Connected ✓" : "Offline"}
                />
                <InfoTile
                  label="Curriculum"
                  value={env.USE_REMOTE_CURRICULUM ? "Remote DB" : "Local"}
                />
              </View>

              {lastSyncAt ? (
                <Text style={styles.syncNote}>
                  {t("lastCloudSync", {
                    time: new Date(lastSyncAt).toLocaleString(locale),
                  })}
                </Text>
              ) : null}

              <Pressable
                disabled={syncingCloud}
                onPress={() => void handleCloudSync()}
                style={styles.secondaryBtn}
              >
                <Text style={styles.secondaryBtnText}>
                  {syncingCloud ? t("syncing") : t("syncFromCloud")}
                </Text>
              </Pressable>

              <View style={styles.menuList}>
                <Pressable onPress={openPrivacy} style={styles.menuRow}>
                  <Text style={styles.menuText}>{t("privacyMenu")}</Text>
                  <Text style={styles.menuArrow}>›</Text>
                </Pressable>
                <Pressable onPress={openDeletion} style={styles.menuRow}>
                  <Text style={[styles.menuText, { color: "#B91C1C" }]}>
                    {t("deletionMenu")}
                  </Text>
                  <Text style={styles.menuArrow}>›</Text>
                </Pressable>
                <Pressable
                  onPress={() => navigation.navigate("Donation")}
                  style={styles.menuRow}
                >
                  <Text style={styles.menuText}>{t("supportMenu")}</Text>
                  <Text style={styles.menuArrow}>›</Text>
                </Pressable>
              </View>
            </View>
          </View>
        </View>
      </View>

      <Modal
        visible={privacyModalOpen}
        transparent
        onRequestClose={() => setPrivacyModalOpen(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>{t("privacyTitle")}</Text>
            <ScrollView style={{ maxHeight: 320 }}>
              <Text style={styles.modalBody}>
                {t("privacyBody")}
              </Text>
            </ScrollView>
            <Pressable
              onPress={() => setPrivacyModalOpen(false)}
              style={styles.primaryBtn}
            >
              <Text style={styles.primaryBtnText}>{t("gotIt")}</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </WebAppShell>
  );
}

function InfoTile({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.infoTile}>
      <Text style={styles.infoTileLabel}>{label}</Text>
      <Text style={styles.infoTileVal}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  layout: {
    gap: 18,
  },
  columns: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 18,
  },
  columnsStack: {
    flexDirection: "column",
  },
  col: {
    flex: 1,
    width: "100%",
    gap: 18,
  },
  card: {
    padding: 22,
    borderRadius: 24,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#E4DDF0",
    gap: 12,
  },
  cardTop: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
  },
  avatarLg: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: "#F2ECFF",
    borderWidth: 2,
    borderColor: "#D8CAFA",
    alignItems: "center",
    justifyContent: "center",
  },
  avatarLgText: {
    fontSize: 34,
  },
  cardTopCopy: {
    flex: 1,
  },
  eyebrow: {
    fontSize: 11,
    fontWeight: "900",
    letterSpacing: 1.2,
    color: "#6D4EC9",
  },
  cardTitle: {
    fontSize: 19,
    fontWeight: "900",
    color: "#1F192B",
  },
  cardMeta: {
    fontSize: 13,
    fontWeight: "700",
    color: "#665E75",
  },
  fieldLabel: {
    marginTop: 4,
    fontSize: 12,
    fontWeight: "800",
    color: "#574F66",
  },
  input: {
    minHeight: 48,
    paddingHorizontal: 14,
    borderRadius: 14,
    borderWidth: 2,
    borderColor: "#DCD4EA",
    backgroundColor: "#FAF9FD",
    fontSize: 15,
    fontWeight: "700",
    color: "#1F192B",
  },
  chipRow: {
    flexDirection: "row",
    gap: 8,
  },
  choiceChip: {
    flex: 1,
    minHeight: 44,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    borderRadius: 14,
    borderWidth: 2,
    borderColor: "#E3DCF0",
    backgroundColor: "#FAF9FD",
  },
  choiceChipActive: {
    borderColor: "#6D4EC9",
    backgroundColor: "#F1EBFF",
  },
  choiceEmoji: {
    fontSize: 18,
  },
  choiceText: {
    fontSize: 13,
    fontWeight: "800",
    color: "#4F4663",
  },
  choiceTextActive: {
    color: "#5D3EB3",
    fontWeight: "900",
  },
  primaryBtn: {
    marginTop: 4,
    minHeight: 48,
    borderRadius: 16,
    backgroundColor: "#6D4EC9",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 18,
  },
  primaryBtnText: {
    fontSize: 14,
    fontWeight: "900",
    color: "#FFFFFF",
  },
  credBox: {
    padding: 14,
    borderRadius: 16,
    backgroundColor: "#FAF9FD",
    borderWidth: 1,
    borderColor: "#EAE4F3",
    gap: 12,
  },
  credRow: {
    gap: 3,
  },
  credLabel: {
    fontSize: 11,
    fontWeight: "900",
    letterSpacing: 1,
    color: "#7C748C",
  },
  credVal: {
    fontSize: 16,
    fontWeight: "900",
    color: "#3A2866",
  },
  recoveryRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  smallBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 10,
    backgroundColor: "#EDE5FF",
  },
  smallBtnText: {
    fontSize: 12,
    fontWeight: "800",
    color: "#5D3EB3",
  },
  btnPair: {
    flexDirection: "row",
    gap: 10,
  },
  secondaryBtn: {
    flex: 1,
    minHeight: 44,
    borderRadius: 14,
    backgroundColor: "#F4F0FC",
    borderWidth: 1,
    borderColor: "#DFD5F2",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 12,
  },
  secondaryBtnText: {
    fontSize: 13,
    fontWeight: "800",
    color: "#5D3EB3",
  },
  sessionBox: {
    padding: 14,
    borderRadius: 16,
    backgroundColor: "#FAF9FD",
    borderWidth: 1,
    borderColor: "#EAE4F3",
    gap: 10,
  },
  sessionInfo: {
    gap: 3,
  },
  sessionTitle: {
    fontSize: 15,
    fontWeight: "900",
    color: "#1F192B",
  },
  sessionSub: {
    fontSize: 12,
    fontWeight: "600",
    color: "#665E75",
    lineHeight: 18,
  },
  sessionBtns: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  portalBtn: {
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 12,
    backgroundColor: "#1E1928",
  },
  portalBtnText: {
    fontSize: 12,
    fontWeight: "800",
    color: "#FFFFFF",
  },
  logoutBtn: {
    alignSelf: "flex-start",
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 12,
    backgroundColor: "#FEE2E2",
    borderWidth: 1,
    borderColor: "#FCA5A5",
  },
  logoutBtnText: {
    fontSize: 12,
    fontWeight: "900",
    color: "#B91C1C",
  },
  pillGrid: {
    flexDirection: "row",
    gap: 10,
  },
  infoTile: {
    flex: 1,
    padding: 12,
    borderRadius: 14,
    backgroundColor: "#FAF9FD",
    borderWidth: 1,
    borderColor: "#EAE4F3",
    gap: 2,
  },
  infoTileLabel: {
    fontSize: 11,
    fontWeight: "700",
    color: "#7C748C",
  },
  infoTileVal: {
    fontSize: 13,
    fontWeight: "900",
    color: "#1F192B",
  },
  syncNote: {
    fontSize: 12,
    fontWeight: "600",
    color: "#665E75",
  },
  menuList: {
    gap: 8,
  },
  menuRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: 13,
    borderRadius: 14,
    backgroundColor: "#FAF9FD",
    borderWidth: 1,
    borderColor: "#EAE4F3",
  },
  menuText: {
    fontSize: 14,
    fontWeight: "800",
    color: "#221C30",
  },
  menuArrow: {
    fontSize: 20,
    fontWeight: "700",
    color: "#8C849C",
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(20, 16, 30, 0.56)",
    alignItems: "center",
    justifyContent: "center",
    padding: 20,
  },
  modalCard: {
    width: "100%",
    maxWidth: 480,
    padding: 24,
    borderRadius: 24,
    backgroundColor: "#FFFFFF",
    gap: 14,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: "900",
    color: "#1F192B",
  },
  modalBody: {
    fontSize: 14,
    fontWeight: "600",
    color: "#4F4663",
    lineHeight: 22,
  },
  pressed: {
    transform: [{ scale: 0.98 }],
    opacity: 0.9,
  },
  disabled: {
    opacity: 0.6,
  },
});
