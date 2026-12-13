import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  Alert,
  Image,
  Pressable,
  Share,
  StyleSheet,
  Text,
  View,
} from "../../../web/dom";
import * as Speech from "../../../web/speech";

import type { ScreenProps } from "../../../navigation/routes";
import { WebAppShell } from "../../../components/WebAppShell";
import { useAppLayout } from "../../../theme/layout";
import {
  localizedSubjectTitle,
  useLanguage,
} from "../../../i18n/LanguageContext";
import { env } from "../../../config/env";
import { isSupabaseConfigured } from "../../../config/supabase";
import { useGamificationStore } from "../../gamification/store/gamificationStore";
import { ParentLinkRequestModal } from "../../parent/components/ParentLinkRequestModal";
import { useStudentStore } from "../../student/store/studentStore";
import { getSubjects } from "../data/curriculum";
import { curriculumApi } from "../../../api/curriculumApi";

type SubjectVisual = {
  bg: string;
  accent: string;
  border: string;
};

function getSubjectVisual(id: string): SubjectVisual {
  const key = id.toLowerCase();
  if (key.includes("english")) {
    return { bg: "#F1EBFF", accent: "#6D4EC9", border: "#D7C9FA" };
  }
  if (key.includes("math")) {
    return { bg: "#FFF4D6", accent: "#D98307", border: "#F6DB94" };
  }
  return { bg: "#E3F5FF", accent: "#1C82BE", border: "#BCE3FA" };
}

export default function SubjectSelectionScreen({
  navigation,
  route,
}: ScreenProps<"Subjects">) {
  const { isPhone, isDesktop, isCompact } = useAppLayout();
  const { language, t, speechLang } = useLanguage();
  const isWide = isDesktop || !isPhone;

  const student = useStudentStore((state) => state.student);
  const refreshParentLink = useStudentStore((state) => state.linkParent);
  const stars = useGamificationStore((state) => state.stars);
  const completedChapters = useGamificationStore((state) => state.completedChapters);

  const classId = route.params?.classId ?? student?.classLevel ?? 1;
  const subjects = useMemo(() => getSubjects(classId), [classId]);

  const [chapterCounts, setChapterCounts] = useState<Record<string, number>>({});
  const [speaking, setSpeaking] = useState(false);

  useEffect(() => {
    let active = true;
    if (!env.USE_REMOTE_CURRICULUM || !isSupabaseConfigured) {
      const localMap: Record<string, number> = {};
      subjects.forEach((s) => {
        localMap[s.id] = s.chapters.length;
      });
      setChapterCounts(localMap);
      return;
    }

    void Promise.all(
      subjects.map(async (s) => {
        try {
          const list = await curriculumApi.getPublishedChapters(classId, s.id);
          return [s.id, list.length] as const;
        } catch {
          return [s.id, 0] as const;
        }
      }),
    ).then((entries) => {
      if (active) {
        setChapterCounts(Object.fromEntries(entries));
      }
    });

    return () => {
      active = false;
    };
  }, [classId, subjects]);

  const nickname =
    student?.nickname && student.nickname.trim() && student.nickname !== "তুমি"
      ? student.nickname
      : t("friend");

  const guideMessage = t("guideSubjects", { name: nickname });

  const speakGuide = useCallback(() => {
    void Speech.stop();
    Speech.speak(guideMessage, {
      language: speechLang,
      rate: 0.8,
      pitch: 1.05,
      onStart: () => setSpeaking(true),
      onDone: () => setSpeaking(false),
      onStopped: () => setSpeaking(false),
      onError: () => setSpeaking(false),
    });
  }, [guideMessage, speechLang]);

  useEffect(() => {
    return () => {
      void Speech.stop();
    };
  }, []);

  const completedCount = Object.keys(completedChapters).length;
  const dailyCompleted = Math.min(completedCount, 5);
  const dailyProgress = Math.min(100, dailyCompleted * 20);

  const copyStudentId = () => {
    if (!student) return;
    void Share.share({
      title: "NCTB Kids Student ID",
      message: `Student ID: ${student.studentCode} (Class ${student.classLevel})`,
    });
  };

  return (
    <WebAppShell
      navigation={navigation}
      active="Subjects"
      title="NCTB Kids"
      subtitle={`Class ${classId} · ${nickname}`}
    >
      <View style={styles.layout}>
        {/* Hero Welcome Banner */}
        <View style={[styles.hero, isPhone && styles.heroPhone]}>
          <View style={styles.heroCopy}>
            <View style={styles.pillRow}>
              <View style={styles.classBadge}>
                <Text style={styles.classBadgeText}>Class {classId}</Text>
              </View>
              <View style={styles.cloudBadge}>
                <Text style={styles.cloudBadgeText}>
                  {isSupabaseConfigured ? t("cloudActive") : t("localMode")}
                </Text>
              </View>
            </View>

            <Text style={styles.hello}>{t("helloName", { name: nickname })}</Text>
            <Text style={[styles.heroTitle, isPhone && styles.heroTitlePhone]}>{t("pickSubject")}</Text>
            <Text style={styles.heroDesc}>
              {t("heroDesc")}
            </Text>

            <View style={styles.heroActions}>
              <Pressable
                onPress={speakGuide}
                style={({ pressed }) => [
                  styles.voiceBtn,
                  speaking && styles.voiceBtnActive,
                  pressed && styles.pressed,
                ]}
              >
                <Text style={styles.voiceBtnText}>
                  {speaking ? t("mimiSpeaking") : t("hearMimi")}
                </Text>
              </Pressable>

              <Pressable
                onPress={() => navigation.navigate("Progress")}
                style={({ pressed }) => [styles.progressBtn, pressed && styles.pressed]}
              >
                <Text style={styles.progressBtnText}>{t("myProgress")}</Text>
              </Pressable>
            </View>
          </View>

          <View style={[styles.mimiBox, isPhone && styles.mimiBoxPhone, isCompact && styles.mimiBoxCompact]}>
            <Image
              source="/characters/mimi/waving.png"
              style={[styles.mimiImg, isPhone && styles.mimiImgPhone]}
              resizeMode="contain"
            />
          </View>
        </View>

        {/* Student ID & Daily Goal Strip */}
        <View style={[styles.infoRow, !isWide && styles.infoRowStack]}>
          {student ? (
            <View style={styles.idCard}>
              <View style={styles.idIconBox}>
                <Text style={styles.idIcon}>🪪</Text>
              </View>
              <View style={styles.idCopy}>
                <Text style={styles.idLabel}>STUDENT ID</Text>
                <Text style={styles.idValue} selectable>
                  {student.studentCode}
                </Text>
                <Text style={styles.idSub}>
                  {student.parentLinked
                    ? t("parentLinked")
                    : t("parentLinkHint")}
                </Text>
              </View>
              <Pressable
                onPress={copyStudentId}
                style={({ pressed }) => [styles.copyBtn, pressed && styles.pressed]}
              >
                <Text style={styles.copyBtnText}>{t("copyId")}</Text>
              </Pressable>
            </View>
          ) : null}

          <View style={styles.goalCard}>
            <View style={styles.goalTop}>
              <Text style={styles.goalTitle}>{t("dailyGoal")}</Text>
              <Text style={styles.goalValue}>
                {dailyCompleted}/5 {language === "bn" ? "পাঠ" : "lessons"}
              </Text>
            </View>
            <View style={styles.goalTrack}>
              <View style={[styles.goalFill, { width: `${dailyProgress}%` }]} />
            </View>
            <Text style={styles.goalSub}>
              {t("totalLessonsStars", { count: completedCount, stars })}
            </Text>
          </View>
        </View>

        {/* Subjects Section */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>{t("myBooks")}</Text>
          <Text style={styles.sectionSub}>{t("pickBook")}</Text>
        </View>

        <View style={[styles.subjectGrid, isPhone && styles.subjectGridStack]}>
          {subjects.map((subject) => {
            const visual = getSubjectVisual(subject.id);
            const count = chapterCounts[subject.id];
            const hasCount = typeof count === "number";

            return (
              <Pressable
                key={subject.id}
                accessibilityRole="button"
                accessibilityLabel={localizedSubjectTitle(subject, language)}
                onPress={() =>
                  navigation.navigate("ChapterPath", {
                    classId,
                    subjectId: subject.id,
                  })
                }
                style={({ pressed, hovered }) => [
                  styles.subjectCard,
                  {
                    backgroundColor: visual.bg,
                    borderColor: visual.border,
                  },
                  hovered && styles.cardHover,
                  pressed && styles.pressed,
                ]}
              >
                <View style={styles.subjectTop}>
                  <View
                    style={[
                      styles.subjectIconCircle,
                      { backgroundColor: visual.accent },
                    ]}
                  >
                    <Text style={styles.subjectIcon}>{subject.icon}</Text>
                  </View>

                  <View style={styles.countPill}>
                    <Text style={[styles.countPillText, { color: visual.accent }]}>
                      {hasCount
                        ? count > 0
                          ? t("chapterCount", { count })
                          : t("comingSoon")
                        : t("loading")}
                    </Text>
                  </View>
                </View>

                <Text style={styles.subjectTitle}>{localizedSubjectTitle(subject, language)}</Text>
                <Text style={styles.subjectSubtitle}>{subject.subtitle}</Text>

                <View
                  style={[
                    styles.subjectCta,
                    { backgroundColor: visual.accent },
                  ]}
                >
                  <Text style={styles.subjectCtaText}>{t("openLessons")}</Text>
                </View>
              </Pressable>
            );
          })}
        </View>

        {/* Quick Portal / Shortcuts Strip */}
        <View style={[styles.quickRow, !isWide && styles.quickRowStack]}>
          <Pressable
            onPress={() => navigation.navigate("Leaderboard")}
            style={({ pressed }) => [styles.quickCard, pressed && styles.pressed]}
          >
            <Text style={styles.quickIcon}>🏆</Text>
            <View style={styles.quickCopy}>
              <Text style={styles.quickTitle}>{t("ranksTitle")}</Text>
              <Text style={styles.quickSub}>{t("ranksSub")}</Text>
            </View>
            <Text style={styles.quickArrow}>›</Text>
          </Pressable>

          <Pressable
            onPress={() =>
              navigation.navigate("AdultGate", { destination: "parent" })
            }
            style={({ pressed }) => [styles.quickCard, pressed && styles.pressed]}
          >
            <Text style={styles.quickIcon}>👪</Text>
            <View style={styles.quickCopy}>
              <Text style={styles.quickTitle}>{t("parentAdminTitle")}</Text>
              <Text style={styles.quickSub}>{t("parentAdminSub")}</Text>
            </View>
            <Text style={styles.quickArrow}>›</Text>
          </Pressable>

          <Pressable
            onPress={() => navigation.navigate("Settings")}
            style={({ pressed }) => [styles.quickCard, pressed && styles.pressed]}
          >
            <Text style={styles.quickIcon}>⚙️</Text>
            <View style={styles.quickCopy}>
              <Text style={styles.quickTitle}>{t("profileLogout")}</Text>
              <Text style={styles.quickSub}>{t("profileLogoutSub")}</Text>
            </View>
            <Text style={styles.quickArrow}>›</Text>
          </Pressable>
        </View>
      </View>

      {student ? (
        <ParentLinkRequestModal
          studentId={student.id}
          onLinked={refreshParentLink}
        />
      ) : null}
    </WebAppShell>
  );
}

const styles = StyleSheet.create({
  layout: {
    gap: 20,
  },
  hero: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 18,
    padding: 26,
    borderRadius: 28,
    backgroundColor: "#D8F3EF",
    borderWidth: 1,
    borderColor: "#B7E4DC",
    overflow: "hidden",
  },
  heroPhone: {
    padding: 16,
    borderRadius: 22,
    gap: 12,
  },
  heroCopy: {
    flex: 1,
    minWidth: 0,
    gap: 8,
  },
  pillRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  classBadge: {
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 12,
    backgroundColor: "#1E1928",
  },
  classBadgeText: {
    fontSize: 12,
    fontWeight: "900",
    color: "#FFFFFF",
  },
  cloudBadge: {
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 12,
    backgroundColor: "rgba(255,255,255,0.8)",
  },
  cloudBadgeText: {
    fontSize: 12,
    fontWeight: "800",
    color: "#3F3263",
  },
  hello: {
    marginTop: 4,
    fontSize: 15,
    fontWeight: "800",
    color: "#4B3A75",
  },
  heroTitle: {
    fontSize: 32,
    fontWeight: "900",
    color: "#16182F",
    lineHeight: 40,
  },
  heroTitlePhone: {
    fontSize: 24,
    lineHeight: 30,
  },
  heroDesc: {
    fontSize: 15,
    fontWeight: "600",
    color: "#43385C",
    lineHeight: 22,
  },
  heroActions: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
    marginTop: 6,
  },
  voiceBtn: {
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderRadius: 16,
    backgroundColor: "#FFFFFF",
  },
  voiceBtnActive: {
    backgroundColor: "#E3F6DF",
  },
  voiceBtnText: {
    fontSize: 14,
    fontWeight: "900",
    color: "#221C30",
  },
  progressBtn: {
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderRadius: 16,
    backgroundColor: "#4F46E5",
  },
  progressBtnText: {
    fontSize: 14,
    fontWeight: "900",
    color: "#FFFFFF",
  },
  mimiBox: {
    width: 170,
    height: 170,
    borderRadius: 85,
    backgroundColor: "rgba(255,255,255,0.55)",
    alignItems: "center",
    justifyContent: "center",
    animation: "nctb-float 4.5s ease-in-out infinite" as any,
  },
  mimiBoxPhone: {
    width: 112,
    height: 112,
    borderRadius: 56,
    alignSelf: "center",
  },
  mimiBoxCompact: {
    width: 92,
    height: 92,
    borderRadius: 46,
  },
  mimiImg: {
    width: 155,
    height: 155,
  },
  mimiImgPhone: {
    width: 98,
    height: 98,
  },
  infoRow: {
    flexDirection: "row",
    gap: 16,
  },
  infoRowStack: {
    flexDirection: "column",
  },
  idCard: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 18,
    borderRadius: 22,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#DFD7F0",
  },
  idIconBox: {
    width: 48,
    height: 48,
    borderRadius: 16,
    backgroundColor: "#F1EBFF",
    alignItems: "center",
    justifyContent: "center",
  },
  idIcon: {
    fontSize: 24,
  },
  idCopy: {
    flex: 1,
    minWidth: 0,
  },
  idLabel: {
    fontSize: 11,
    fontWeight: "900",
    letterSpacing: 1.2,
    color: "#7C7290",
  },
  idValue: {
    fontSize: 18,
    fontWeight: "900",
    color: "#3A2866",
  },
  idSub: {
    marginTop: 2,
    fontSize: 12,
    fontWeight: "700",
    color: "#69607A",
  },
  copyBtn: {
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 12,
    backgroundColor: "#F2ECFF",
  },
  copyBtnText: {
    fontSize: 12,
    fontWeight: "900",
    color: "#5D3EB3",
  },
  goalCard: {
    flex: 1,
    padding: 18,
    borderRadius: 22,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#DFD7F0",
    justifyContent: "center",
    gap: 8,
  },
  goalTop: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  goalTitle: {
    fontSize: 15,
    fontWeight: "900",
    color: "#1F192B",
  },
  goalValue: {
    fontSize: 14,
    fontWeight: "900",
    color: "#43993A",
  },
  goalTrack: {
    height: 10,
    borderRadius: 5,
    backgroundColor: "#EFEBF7",
    overflow: "hidden",
  },
  goalFill: {
    height: "100%",
    borderRadius: 5,
    backgroundColor: "#4F46E5",
  },
  goalSub: {
    fontSize: 12,
    fontWeight: "700",
    color: "#6C647A",
  },
  sectionHeader: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "baseline",
    justifyContent: "space-between",
    gap: 8,
  },
  sectionTitle: {
    fontSize: 22,
    fontWeight: "900",
    color: "#1F192B",
  },
  sectionSub: {
    fontSize: 13,
    fontWeight: "700",
    color: "#6C647A",
  },
  subjectGrid: {
    flexDirection: "row",
    gap: 16,
  },
  subjectGridStack: {
    flexDirection: "column",
  },
  subjectCard: {
    flex: 1,
    padding: 20,
    borderRadius: 24,
    borderWidth: 2,
    gap: 10,
  },
  cardHover: {
    transform: [{ translateY: -3 }],
    boxShadow: "0 12px 24px rgba(36, 24, 66, 0.1)",
  },
  subjectTop: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  subjectIconCircle: {
    width: 54,
    height: 54,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
  },
  subjectIcon: {
    fontSize: 26,
  },
  countPill: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
    backgroundColor: "rgba(255,255,255,0.85)",
  },
  countPillText: {
    fontSize: 12,
    fontWeight: "900",
  },
  subjectTitle: {
    marginTop: 4,
    fontSize: 22,
    fontWeight: "900",
    color: "#181322",
  },
  subjectSubtitle: {
    fontSize: 13,
    fontWeight: "700",
    color: "#524A63",
    lineHeight: 19,
  },
  subjectCta: {
    marginTop: 6,
    alignSelf: "flex-start",
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: 14,
  },
  subjectCtaText: {
    fontSize: 13,
    fontWeight: "900",
    color: "#FFFFFF",
  },
  quickRow: {
    flexDirection: "row",
    gap: 14,
  },
  quickRowStack: {
    flexDirection: "column",
  },
  quickCard: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 16,
    borderRadius: 20,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#E4DDF0",
  },
  quickIcon: {
    fontSize: 26,
  },
  quickCopy: {
    flex: 1,
  },
  quickTitle: {
    fontSize: 14,
    fontWeight: "900",
    color: "#1F192B",
  },
  quickSub: {
    fontSize: 12,
    fontWeight: "600",
    color: "#6C647A",
  },
  quickArrow: {
    fontSize: 24,
    fontWeight: "700",
    color: "#7C748C",
  },
  pressed: {
    transform: [{ scale: 0.98 }],
    opacity: 0.9,
  },
});
