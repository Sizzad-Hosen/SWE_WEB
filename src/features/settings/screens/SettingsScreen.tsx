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

const APP_VERSION = "2.0.0";

const AVATAR_OPTIONS: Array<{ key: "tiger-1" | "lion-1" | "panda-1"; emoji: string; label: string }> = [
  { key: "tiger-1", emoji: "🐯", label: "বাঘ" },
  { key: "lion-1", emoji: "🦁", label: "সিংহ" },
  { key: "panda-1", emoji: "🐼", label: "পান্ডা" },
];

export default function SettingsScreen({
  navigation,
}: ScreenProps<"Settings">) {
  const { width } = useWindowDimensions();
  const isWide = width >= 760;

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
        "Profile Updated",
        "শিক্ষার্থীর নাম, শ্রেণি এবং অ্যাভাটার সংরক্ষণ করা হয়েছে।",
      );
    } catch (err) {
      Alert.alert(
        "Update ব্যর্থ",
        err instanceof Error ? err.message : "আবার চেষ্টা করুন।",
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
      Alert.alert("Copy করা যায়নি", "Student ID ও Recovery Code লিখে রাখুন।");
    }
  };

  const handleRefreshParentLink = async () => {
    if (!student) return;
    setRefreshingLink(true);
    try {
      await refreshParentLink();
      const updated = useStudentStore.getState().student;
      Alert.alert(
        "Parent Link Status",
        updated?.parentLinked
          ? "এই Student profile Parent account-এর সঙ্গে যুক্ত আছে।"
          : "এখনো কোনো Parent account যুক্ত হয়নি। Parent Dashboard থেকে Student ID দিয়ে request পাঠান।",
      );
    } catch (err) {
      Alert.alert(
        "Status Update হয়নি",
        err instanceof Error ? err.message : "আবার চেষ্টা করুন।",
      );
    } finally {
      setRefreshingLink(false);
    }
  };

  const handleCloudSync = async () => {
    setSyncingCloud(true);
    try {
      await syncCloudProgress();
      Alert.alert("Sync সম্পন্ন", "Supabase cloud থেকে সর্বশেষ তথ্য আনা হয়েছে।");
    } catch (err) {
      Alert.alert(
        "Sync হয়নি",
        err instanceof Error ? err.message : "আবার চেষ্টা করুন।",
      );
    } finally {
      setSyncingCloud(false);
    }
  };

  const confirmStudentLogout = () => {
    const backupInfo = student?.recoveryCode
      ? `\n\nStudent ID: ${student.studentCode}\nRecovery Code: ${student.recoveryCode}\n\nএই তথ্যগুলো সংরক্ষণ করে রাখুন যাতে পরে আবার প্রোফাইল ফিরিয়ে আনতে পারেন।`
      : student?.studentCode
        ? `\n\nStudent ID: ${student.studentCode}`
        : "";

    Alert.alert(
      "Student Account থেকে Logout?",
      `Logout করলে এই device থেকে বর্তমান শিক্ষার্থী প্রোফাইল সরে যাবে এবং আপনি নতুন Class বা অন্য Student অ্যাকাউন্টে প্রবেশ করতে পারবেন।${backupInfo}`,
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

  const confirmParentLogout = () => {
    Alert.alert(
      "Parent Account থেকে Logout?",
      "Logout করলে Parent Dashboard দেখতে আবার login করতে হবে।",
      [
        { text: "না", style: "cancel" },
        {
          text: "Parent Logout",
          style: "destructive",
          onPress: () => {
            void logoutParent().then(() => {
              Alert.alert("Logged out", "Parent account থেকে সফলভাবে logout হয়েছে।");
            });
          },
        },
      ],
    );
  };

  const confirmAdminLogout = () => {
    Alert.alert(
      "Admin Panel থেকে Logout?",
      "Admin session বন্ধ করতে চান?",
      [
        { text: "না", style: "cancel" },
        {
          text: "Admin Logout",
          style: "destructive",
          onPress: () => {
            void adminService.logout().then(() => {
              setAdminUser(null);
              Alert.alert("Logged out", "Admin session থেকে logout হয়েছে।");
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
      "Account ও Data Deletion",
      "আপনি চাইলে এই device থেকে Student Logout করে লোকাল ডেটা মুছতে পারেন, অথবা Parent Dashboard থেকে account deletion অনুরোধ পাঠাতে পারেন।",
    );
  };

  return (
    <WebAppShell
      navigation={navigation}
      active="Settings"
      title="Settings & Account"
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

              <Text style={styles.fieldLabel}>শিক্ষার্থীর নাম / ডাকনাম</Text>
              <TextInput
                value={nickname}
                onChangeText={setNickname}
                placeholder="তোমার নাম লিখো"
                style={styles.input}
              />

              <Text style={styles.fieldLabel}>অ্যাভাটার বেছে নাও</Text>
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
                        {opt.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>

              <Text style={styles.fieldLabel}>শ্রেণি (Class Level)</Text>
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
                  {savingProfile ? "সংরক্ষণ হচ্ছে..." : "প্রোফাইল সংরক্ষণ করুন ✓"}
                </Text>
              </Pressable>
            </View>

            {/* Credentials & Backup Card */}
            {student ? (
              <View style={styles.card}>
                <Text style={styles.eyebrow}>BACKUP & PARENT LINKING</Text>
                <Text style={styles.cardTitle}>Student ID ও Recovery তথ্য</Text>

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
                            {showRecoveryCode ? "লুকাও" : "দেখো"}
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
                      {refreshingLink ? "চেক হচ্ছে..." : "↻ Link Status"}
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
              <Text style={styles.cardTitle}>Logout ও Portal Access</Text>

              {/* Student Logout */}
              <View style={styles.sessionBox}>
                <View style={styles.sessionInfo}>
                  <Text style={styles.sessionTitle}>🧒 Student Session</Text>
                  <Text style={styles.sessionSub}>
                    {student
                      ? `${student.studentCode} · Class ${student.classLevel}`
                      : "কোনো student profile চালু নেই"}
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
                      : "Logged out — child progress ও donations দেখতে login করুন"}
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
              <Text style={styles.cardTitle}>Backend Sync ও নিরাপত্তা</Text>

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
                  সর্বশেষ Cloud Sync: {new Date(lastSyncAt).toLocaleString("bn-BD")}
                </Text>
              ) : null}

              <Pressable
                disabled={syncingCloud}
                onPress={() => void handleCloudSync()}
                style={styles.secondaryBtn}
              >
                <Text style={styles.secondaryBtnText}>
                  {syncingCloud ? "Sync হচ্ছে..." : "☁️ Supabase থেকে Progress Sync করুন"}
                </Text>
              </Pressable>

              <View style={styles.menuList}>
                <Pressable onPress={openPrivacy} style={styles.menuRow}>
                  <Text style={styles.menuText}>🛡️ Privacy Policy ও শিশু নিরাপত্তা</Text>
                  <Text style={styles.menuArrow}>›</Text>
                </Pressable>
                <Pressable onPress={openDeletion} style={styles.menuRow}>
                  <Text style={[styles.menuText, { color: "#B91C1C" }]}>
                    🗑️ Account ও Data Deletion
                  </Text>
                  <Text style={styles.menuArrow}>›</Text>
                </Pressable>
                <Pressable
                  onPress={() => navigation.navigate("Donation")}
                  style={styles.menuRow}
                >
                  <Text style={styles.menuText}>❤️ সহযোগিতা করুন (Support)</Text>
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
            <Text style={styles.modalTitle}>🛡️ শিশু নিরাপত্তা ও গোপনীয়তা নীতি</Text>
            <ScrollView style={{ maxHeight: 320 }}>
              <Text style={styles.modalBody}>
                • NCTB Kids সম্পূর্ণ বিজ্ঞাপনমুক্ত (Ad-Free) ও শিশুবান্ধব শেখার প্ল্যাটফর্ম।{"\n\n"}
                • শিক্ষার্থীরা ব্যক্তিগত ইমেইল বা ফোন নম্বর ছাড়াই নিরাপদে শিখতে পারে; শুধু Student ID এবং Recovery Code তৈরি হয়।{"\n\n"}
                • Parent linking-এর জন্য শিক্ষার্থীর স্পষ্ট সম্মতি ("Allow Parent") প্রয়োজন হয়।{"\n\n"}
                • শেখার অগ্রগতি ও কুইজের ফলাফল Supabase-এ Row Level Security (RLS) দ্বারা সুরক্ষিত থাকে।
              </Text>
            </ScrollView>
            <Pressable
              onPress={() => setPrivacyModalOpen(false)}
              style={styles.primaryBtn}
            >
              <Text style={styles.primaryBtnText}>বুঝেছি ✓</Text>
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
