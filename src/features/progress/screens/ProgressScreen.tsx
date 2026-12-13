import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Image,
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from "../../../web/dom";
import * as Speech from "../../../web/speech";

import { WebAppShell } from "../../../components/WebAppShell";
import { env } from "../../../config/env";
import { isSupabaseConfigured } from "../../../config/supabase";
import type { ScreenProps } from "../../../navigation/routes";
import { useGamificationStore } from "../../gamification/store/gamificationStore";
import { getSubjects } from "../../learning/data/curriculum";
import {
  getPublishedChapters,
  type ChapterListItem,
} from "../../learning/services/curriculumService";
import { ParentLinkRequestModal } from "../../parent/components/ParentLinkRequestModal";
import { useStudentStore } from "../../student/store/studentStore";
import {
  localizedSubjectTitle,
  useLanguage,
} from "../../../i18n/LanguageContext";

export default function ProgressScreen({
  navigation,
}: ScreenProps<"Progress">) {
  const { width } = useWindowDimensions();
  const { language, t, speechLang, locale } = useLanguage();
  const isWide = width >= 900;

  const BADGE_CATALOG: Record<
    string,
    { icon: string; title: string; desc: string }
  > = {
    first_chapter: {
      icon: "🌱",
      title: t("badgeFirst"),
      desc: t("badgeFirstDesc"),
    },
    star_collector_100: {
      icon: "🌟",
      title: t("badgeStars"),
      desc: t("badgeStarsDesc"),
    },
    identity_expert: {
      icon: "🏅",
      title: t("badgeIdentity"),
      desc: t("badgeIdentityDesc"),
    },
  };

  const student = useStudentStore((state) => state.student);
  const refreshParentLink = useStudentStore((state) => state.linkParent);
  const syncCloudProgress = useStudentStore((state) => state.syncCloudProgress);

  const stars = useGamificationStore((state) => state.stars);
  const level = useGamificationStore((state) => state.level);
  const streak = useGamificationStore((state) => state.streak);
  const badges = useGamificationStore((state) => state.badges);
  const completed = useGamificationStore((state) => state.completedChapters);
  const lastSyncAt = useGamificationStore((state) => state.lastSyncAt);

  const classId = student?.classLevel ?? 1;
  const subjects = useMemo(() => getSubjects(classId), [classId]);

  const [remoteChaptersBySubject, setRemoteChaptersBySubject] = useState<Record<
    string,
    ChapterListItem[]
  > | null>(null);
  const [curriculumLoading, setCurriculumLoading] = useState(
    env.USE_REMOTE_CURRICULUM,
  );
  const [curriculumError, setCurriculumError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [syncing, setSyncing] = useState(false);
  const [speaking, setSpeaking] = useState(false);

  useEffect(() => {
    let active = true;

    if (!env.USE_REMOTE_CURRICULUM) {
      setRemoteChaptersBySubject(null);
      setCurriculumLoading(false);
      setCurriculumError(null);
      return;
    }

    if (!isSupabaseConfigured) {
      setRemoteChaptersBySubject({});
      setCurriculumLoading(false);
      setCurriculumError(
        "এই build-এ Supabase URL অথবা public anon key configure করা নেই।",
      );
      return;
    }

    setCurriculumLoading(true);
    setCurriculumError(null);

    void Promise.all(
      subjects.map(
        async (subject) =>
          [
            subject.id,
            await getPublishedChapters(classId, subject.id),
          ] as const,
      ),
    )
      .then((entries) => {
        if (!active) return;
        setRemoteChaptersBySubject(Object.fromEntries(entries));
        setCurriculumLoading(false);
      })
      .catch((loadError: unknown) => {
        if (!active) return;
        setRemoteChaptersBySubject({});
        setCurriculumLoading(false);
        setCurriculumError(
          loadError instanceof Error
            ? loadError.message
            : "অনলাইন curriculum লোড করা যায়নি।",
        );
      });

    return () => {
      active = false;
    };
  }, [classId, reloadKey, subjects]);

  useEffect(() => {
    return () => {
      void Speech.stop();
    };
  }, []);

  const chapterMetaById = useMemo(() => {
    const map = new Map<string, { title: string; subjectName: string }>();
    for (const subject of subjects) {
      if (env.USE_REMOTE_CURRICULUM) {
        for (const ch of remoteChaptersBySubject?.[subject.id] ?? []) {
          map.set(ch.id, {
            title: language === "en" ? ch.title_en || ch.title_bn : ch.title_bn,
            subjectName: localizedSubjectTitle(subject, language),
          });
        }
      } else {
        for (const ch of subject.chapters) {
          map.set(ch.id, {
            title: ch.title,
            subjectName: localizedSubjectTitle(subject, language),
          });
        }
      }
    }
    return map;
  }, [language, remoteChaptersBySubject, subjects]);

  const subjectProgress = useMemo(
    () =>
      subjects.map((subject) => {
        const chapterIds = env.USE_REMOTE_CURRICULUM
          ? (remoteChaptersBySubject?.[subject.id] ?? []).map((ch) => ch.id)
          : subject.chapters.map((ch) => ch.id);

        const completedCount = chapterIds.filter((id) =>
          Boolean(completed[id]),
        ).length;

        return {
          ...subject,
          chapterIds,
          completedCount,
        };
      }),
    [completed, remoteChaptersBySubject, subjects],
  );

  const totalChapters = useMemo(
    () => subjectProgress.reduce((sum, s) => sum + s.chapterIds.length, 0),
    [subjectProgress],
  );

  const completedChapterCount = useMemo(
    () => subjectProgress.reduce((sum, s) => sum + s.completedCount, 0),
    [subjectProgress],
  );

  const overall =
    totalChapters > 0
      ? Math.round((completedChapterCount / totalChapters) * 100)
      : 0;

  const nickname =
    student?.nickname && student.nickname.trim() && student.nickname !== "তুমি"
      ? student.nickname
      : t("friend");

  const encouragement =
    overall >= 100
      ? t("encourage100")
      : overall >= 60
        ? t("encourage60")
        : overall > 0
          ? t("encourageAny")
          : t("encourageNone");

  const speakEncouragement = useCallback(() => {
    void Speech.stop();
    Speech.speak(`${nickname}, ${encouragement}`, {
      language: speechLang,
      rate: 0.8,
      pitch: 1.05,
      onStart: () => setSpeaking(true),
      onDone: () => setSpeaking(false),
      onStopped: () => setSpeaking(false),
      onError: () => setSpeaking(false),
    });
  }, [encouragement, nickname, speechLang]);

  const handleSync = async () => {
    setSyncing(true);
    try {
      await syncCloudProgress();
      setReloadKey((k) => k + 1);
      Alert.alert(
        t("syncDone"),
        t("syncDoneBody"),
      );
    } catch (err) {
      Alert.alert(
        t("syncFailed"),
        err instanceof Error ? err.message : t("tryAgainLater"),
      );
    } finally {
      setSyncing(false);
    }
  };

  const completedHistory = useMemo(
    () =>
      Object.entries(completed)
        .map(([id, info]) => ({
          id,
          ...info,
          meta: chapterMetaById.get(id),
        }))
        .sort((a, b) => Date.parse(b.completedAt) - Date.parse(a.completedAt)),
    [chapterMetaById, completed],
  );

  return (
    <WebAppShell
      navigation={navigation}
      active="Progress"
      title={t("progressTitle")}
      subtitle={`Class ${classId} · Progress & Badges`}
    >
      <View style={styles.layout}>
        {/* Hero */}
        <View style={styles.hero}>
          <View style={styles.heroCopy}>
            <Text style={styles.eyebrow}>LEARNING PROGRESS</Text>
            <Text style={styles.heroTitle}>{t("progressHello", { name: nickname })}</Text>
            <Text style={styles.heroSub}>{encouragement}</Text>

            <View style={styles.heroActions}>
              <Pressable
                onPress={speakEncouragement}
                style={({ pressed }) => [
                  styles.voiceBtn,
                  speaking && styles.voiceBtnActive,
                  pressed && styles.pressed,
                ]}
              >
                <Text style={styles.voiceBtnText}>
                  {speaking ? t("mimiSpeaking") : t("hearAdvice")}
                </Text>
              </Pressable>

              <Pressable
                disabled={syncing}
                onPress={() => void handleSync()}
                style={({ pressed }) => [
                  styles.syncBtn,
                  syncing && styles.disabled,
                  pressed && !syncing && styles.pressed,
                ]}
              >
                <Text style={styles.syncBtnText}>
                  {syncing ? t("syncing") : "☁️ Cloud Sync ↻"}
                </Text>
              </Pressable>
            </View>

            {lastSyncAt ? (
              <Text style={styles.syncMeta}>
                {t("lastSync", { time: new Date(lastSyncAt).toLocaleString(locale) })}
              </Text>
            ) : null}
          </View>

          <Image
            source="/characters/mimi/waving.png"
            style={styles.mimiImg}
            resizeMode="contain"
          />
        </View>

        {curriculumLoading ? (
          <View style={styles.noticeCard}>
            <ActivityIndicator size="small" color="#4F46E5" />
            <Text style={styles.noticeText}>
              {t("curriculumLoading")}
            </Text>
          </View>
        ) : null}

        {curriculumError ? (
          <View style={styles.errorCard}>
            <Text style={styles.errorText}>{curriculumError}</Text>
            <Pressable
              onPress={() => setReloadKey((k) => k + 1)}
              style={styles.retryBtn}
            >
              <Text style={styles.retryBtnText}>{t("retry")}</Text>
            </Pressable>
          </View>
        ) : null}

        {/* Overall + Metrics Row */}
        <View style={[styles.metricsRow, !isWide && styles.metricsRowStack]}>
          <View style={styles.overallCard}>
            <View style={styles.ringBox}>
              <Text style={styles.ringValue}>{overall}%</Text>
            </View>
            <View style={styles.overallCopy}>
              <Text style={styles.overallTitle}>{t("overallProgress")}</Text>
              <Text style={styles.overallSub}>
                {t("chaptersFinished", {
                  done: completedChapterCount,
                  total: totalChapters,
                })}
              </Text>
              <View style={styles.track}>
                <View style={[styles.fill, { width: `${overall}%` }]} />
              </View>
            </View>
          </View>

          <View style={styles.statGrid}>
            <StatPill icon="⭐" value={stars} label="Stars" bg="#FFF3CD" color="#8A5A00" />
            <StatPill
              icon="✨"
              value={student?.totalPoints ?? stars * 10}
              label="DB Points"
              bg="#E7F6E5"
              color="#1E6B1B"
            />
            <StatPill icon="🏅" value={level} label="Level" bg="#EFE9FF" color="#5D3EB3" />
            <StatPill icon="🔥" value={streak} label="Streak" bg="#FFE7E2" color="#B53824" />
          </View>
        </View>

        {/* Subject Breakdown & Badges Two-Column */}
        <View style={[styles.columns, !isWide && styles.columnsStack]}>
          <View style={styles.card}>
            <Text style={styles.cardTitle}>{t("subjectProgress")}</Text>
            <View style={styles.subjectList}>
              {subjectProgress.map((subject) => {
                const total = subject.chapterIds.length;
                const done = subject.completedCount;
                const percent = total > 0 ? Math.round((done / total) * 100) : 0;

                return (
                  <Pressable
                    key={subject.id}
                    onPress={() =>
                      navigation.navigate("ChapterPath", {
                        classId,
                        subjectId: subject.id,
                      })
                    }
                    style={({ pressed }) => [
                      styles.subjectRow,
                      pressed && styles.pressed,
                    ]}
                  >
                    <View
                      style={[
                        styles.subjectIconBox,
                        { backgroundColor: subject.color },
                      ]}
                    >
                      <Text style={styles.subjectIcon}>{subject.icon}</Text>
                    </View>

                    <View style={styles.subjectCopy}>
                      <View style={styles.subjectTop}>
                        <Text style={styles.subjectName}>{localizedSubjectTitle(subject, language)}</Text>
                        <Text style={styles.subjectPct}>{percent}%</Text>
                      </View>
                      <Text style={styles.subjectMeta}>
                        {t("chaptersFinished", { done, total })}
                      </Text>
                      <View style={styles.track}>
                        <View
                          style={[
                            styles.fill,
                            { width: `${percent}%`, backgroundColor: "#4F46E5" },
                          ]}
                        />
                      </View>
                    </View>
                  </Pressable>
                );
              })}
            </View>
          </View>

          <View style={styles.sideCol}>
            {/* Badges */}
            <View style={styles.card}>
              <Text style={styles.cardTitle}>
                {t("earnedBadges", {
                  have: badges.length,
                  total: Object.keys(BADGE_CATALOG).length,
                })}
              </Text>
              <View style={styles.badgeGrid}>
                {Object.entries(BADGE_CATALOG).map(([id, info]) => {
                  const unlocked = badges.includes(id);
                  return (
                    <View
                      key={id}
                      style={[
                        styles.badgeCard,
                        !unlocked && styles.badgeLocked,
                      ]}
                    >
                      <Text style={styles.badgeIcon}>
                        {unlocked ? info.icon : "🔒"}
                      </Text>
                      <View style={styles.badgeCopy}>
                        <Text style={styles.badgeTitle}>{info.title}</Text>
                        <Text style={styles.badgeDesc}>{info.desc}</Text>
                      </View>
                    </View>
                  );
                })}
              </View>
            </View>

            {/* Completed Chapters History */}
            <View style={styles.card}>
              <Text style={styles.cardTitle}>
                {t("completedLessons", { count: completedHistory.length })}
              </Text>
              {completedHistory.length === 0 ? (
                <Text style={styles.emptyText}>
                  {t("noCompletedYet")}
                </Text>
              ) : (
                <View style={styles.historyList}>
                  {completedHistory.slice(0, 8).map((item) => (
                    <View key={item.id} style={styles.historyRow}>
                      <View style={styles.historyCopy}>
                        <Text style={styles.historyTitle} numberOfLines={1}>
                          {item.meta?.title ?? t("completedLesson")}
                        </Text>
                        <Text style={styles.historySub}>
                          {item.meta?.subjectName ? `${item.meta.subjectName} · ` : ""}
                          Score {item.quizScore}%
                        </Text>
                      </View>
                      <View style={styles.starChip}>
                        <Text style={styles.starChipText}>
                          ⭐ {item.starsEarned}
                        </Text>
                      </View>
                    </View>
                  ))}
                </View>
              )}
            </View>
          </View>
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

function StatPill({
  icon,
  value,
  label,
  bg,
  color,
}: {
  icon: string;
  value: number;
  label: string;
  bg: string;
  color: string;
}) {
  return (
    <View style={[styles.statPill, { backgroundColor: bg }]}>
      <Text style={styles.statPillIcon}>{icon}</Text>
      <Text style={[styles.statPillValue, { color }]}>{value}</Text>
      <Text style={styles.statPillLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  layout: {
    gap: 18,
  },
  hero: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 16,
    padding: 24,
    borderRadius: 28,
    backgroundColor: "#E5DCFE",
    borderWidth: 1,
    borderColor: "#D3C5FA",
  },
  heroCopy: {
    flex: 1,
    minWidth: 260,
    gap: 8,
  },
  eyebrow: {
    fontSize: 11,
    fontWeight: "900",
    letterSpacing: 1.4,
    color: "#5D3EB3",
  },
  heroTitle: {
    fontSize: 27,
    fontWeight: "900",
    color: "#1B1528",
    lineHeight: 35,
  },
  heroSub: {
    fontSize: 14,
    fontWeight: "600",
    color: "#4B4163",
    lineHeight: 21,
  },
  heroActions: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
    marginTop: 6,
  },
  voiceBtn: {
    paddingHorizontal: 16,
    paddingVertical: 11,
    borderRadius: 14,
    backgroundColor: "#FFFFFF",
  },
  voiceBtnActive: {
    backgroundColor: "#E2F6DD",
  },
  voiceBtnText: {
    fontSize: 13,
    fontWeight: "900",
    color: "#1F192B",
  },
  syncBtn: {
    paddingHorizontal: 16,
    paddingVertical: 11,
    borderRadius: 14,
    backgroundColor: "#1E1928",
  },
  syncBtnText: {
    fontSize: 13,
    fontWeight: "900",
    color: "#FFFFFF",
  },
  syncMeta: {
    fontSize: 12,
    fontWeight: "600",
    color: "#5D5275",
  },
  mimiImg: {
    width: 135,
    height: 135,
  },
  noticeCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    padding: 14,
    borderRadius: 16,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#E4DDF0",
  },
  noticeText: {
    fontSize: 13,
    fontWeight: "700",
    color: "#5C546B",
  },
  errorCard: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
    padding: 14,
    borderRadius: 16,
    backgroundColor: "#FFF1F1",
    borderWidth: 1,
    borderColor: "#F4CACA",
  },
  errorText: {
    flex: 1,
    fontSize: 13,
    fontWeight: "700",
    color: "#B91C1C",
  },
  retryBtn: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 12,
    backgroundColor: "#DC2626",
  },
  retryBtnText: {
    fontSize: 12,
    fontWeight: "800",
    color: "#FFFFFF",
  },
  metricsRow: {
    flexDirection: "row",
    gap: 16,
  },
  metricsRowStack: {
    flexDirection: "column",
  },
  overallCard: {
    flex: 1.1,
    flexDirection: "row",
    alignItems: "center",
    gap: 16,
    padding: 20,
    borderRadius: 24,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#E4DDF0",
  },
  ringBox: {
    width: 78,
    height: 78,
    borderRadius: 39,
    borderWidth: 6,
    borderColor: "#6D4EC9",
    backgroundColor: "#F5F1FF",
    alignItems: "center",
    justifyContent: "center",
  },
  ringValue: {
    fontSize: 20,
    fontWeight: "900",
    color: "#4E32A1",
  },
  overallCopy: {
    flex: 1,
    gap: 6,
  },
  overallTitle: {
    fontSize: 18,
    fontWeight: "900",
    color: "#1F192B",
  },
  overallSub: {
    fontSize: 13,
    fontWeight: "700",
    color: "#665E75",
  },
  track: {
    height: 9,
    borderRadius: 5,
    backgroundColor: "#EFEBF7",
    overflow: "hidden",
  },
  fill: {
    height: "100%",
    borderRadius: 5,
    backgroundColor: "#4F46E5",
  },
  statGrid: {
    flex: 1,
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
  },
  statPill: {
    flex: 1,
    minWidth: 110,
    padding: 14,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
    gap: 3,
  },
  statPillIcon: {
    fontSize: 22,
  },
  statPillValue: {
    fontSize: 22,
    fontWeight: "900",
  },
  statPillLabel: {
    fontSize: 11,
    fontWeight: "800",
    color: "#574F66",
  },
  columns: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 18,
  },
  columnsStack: {
    flexDirection: "column",
  },
  card: {
    flex: 1,
    width: "100%",
    padding: 20,
    borderRadius: 24,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#E4DDF0",
    gap: 14,
  },
  sideCol: {
    flex: 0.95,
    width: "100%",
    gap: 16,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: "900",
    color: "#1F192B",
  },
  subjectList: {
    gap: 12,
  },
  subjectRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    padding: 14,
    borderRadius: 18,
    backgroundColor: "#FAF9FD",
    borderWidth: 1,
    borderColor: "#EAE4F3",
  },
  subjectIconBox: {
    width: 48,
    height: 48,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
  },
  subjectIcon: {
    fontSize: 24,
  },
  subjectCopy: {
    flex: 1,
    gap: 4,
  },
  subjectTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  subjectName: {
    fontSize: 16,
    fontWeight: "900",
    color: "#1F192B",
  },
  subjectPct: {
    fontSize: 14,
    fontWeight: "900",
    color: "#5D3EB3",
  },
  subjectMeta: {
    fontSize: 12,
    fontWeight: "700",
    color: "#6C647A",
  },
  badgeGrid: {
    gap: 10,
  },
  badgeCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 13,
    borderRadius: 16,
    backgroundColor: "#F5F1FF",
    borderWidth: 1,
    borderColor: "#DDD2FA",
  },
  badgeLocked: {
    backgroundColor: "#F7F6FA",
    borderColor: "#E6E2EE",
    opacity: 0.65,
  },
  badgeIcon: {
    fontSize: 28,
  },
  badgeCopy: {
    flex: 1,
  },
  badgeTitle: {
    fontSize: 14,
    fontWeight: "900",
    color: "#1F192B",
  },
  badgeDesc: {
    fontSize: 12,
    fontWeight: "600",
    color: "#665E75",
  },
  emptyText: {
    fontSize: 13,
    fontWeight: "600",
    color: "#6D657A",
    lineHeight: 20,
  },
  historyList: {
    gap: 8,
  },
  historyRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
    padding: 12,
    borderRadius: 14,
    backgroundColor: "#FAF9FD",
    borderWidth: 1,
    borderColor: "#EAE4F3",
  },
  historyCopy: {
    flex: 1,
    minWidth: 0,
  },
  historyTitle: {
    fontSize: 14,
    fontWeight: "800",
    color: "#1F192B",
  },
  historySub: {
    fontSize: 12,
    fontWeight: "600",
    color: "#6D657A",
  },
  starChip: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 10,
    backgroundColor: "#FFF3BF",
  },
  starChipText: {
    fontSize: 12,
    fontWeight: "900",
    color: "#8A5A00",
  },
  pressed: {
    transform: [{ scale: 0.98 }],
    opacity: 0.9,
  },
  disabled: {
    opacity: 0.6,
  },
});
