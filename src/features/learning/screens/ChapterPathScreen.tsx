import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Image,
  Pressable,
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
import { useGamificationStore } from "../../gamification/store/gamificationStore";
import { useChapterPath } from "../hooks/useChapterPath";

export default function ChapterPathScreen({
  navigation,
  route,
}: ScreenProps<"ChapterPath">) {
  const { isPhone, width } = useAppLayout();
  const { language, t, speechLang } = useLanguage();
  const isWide = width >= 900;

  const { classId, subjectId } = route.params;
  const { subject, chapters, loading, error, retry, source } = useChapterPath(
    classId,
    subjectId,
  );

  const unlocked = useGamificationStore((state) => state.unlockedChapterIds);
  const completed = useGamificationStore((state) => state.completedChapters);
  const [speaking, setSpeaking] = useState(false);

  const completedCount = useMemo(
    () => chapters.filter((chapter) => Boolean(completed[chapter.id])).length,
    [chapters, completed],
  );

  const progressPercent =
    chapters.length > 0
      ? Math.min(100, Math.round((completedCount / chapters.length) * 100))
      : 0;

  const subjectTitle = localizedSubjectTitle(subject, language);

  const guideMessage =
    completedCount === 0
      ? t("guideStart", { title: subjectTitle })
      : completedCount >= chapters.length && chapters.length > 0
        ? t("guideDone", { title: subjectTitle })
        : t("guideNext");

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

  if (!subject) {
    return (
      <WebAppShell
        navigation={navigation}
        active="Subjects"
        title={t("subjectMissing")}
        onBack={() => navigation.goBack()}
      >
        <View style={styles.stateCard}>
          <Text style={styles.stateEmoji}>📚</Text>
          <Text style={styles.stateTitle}>{t("subjectMissingTitle")}</Text>
          <Pressable onPress={() => navigation.goBack()} style={styles.actionBtn}>
            <Text style={styles.actionBtnText}>{t("backToBooks")}</Text>
          </Pressable>
        </View>
      </WebAppShell>
    );
  }

  return (
    <WebAppShell
      navigation={navigation}
      active="Subjects"
      title={subjectTitle}
      subtitle={`Class ${classId} · Learning Path`}
      onBack={() => navigation.goBack()}
    >
      <View style={styles.layout}>
        <View
          style={[
            styles.hero,
            { backgroundColor: subject.color || "#D9CCFB" },
          ]}
        >
          <View style={styles.heroCopy}>
            <Text style={styles.eyebrow}>LEARNING PATH · CLASS {classId}</Text>
            <Text style={styles.heroTitle}>{t("learnStepByStep", { title: subjectTitle })}</Text>
            <Text style={styles.heroSub}>
              {t("pathHeroSub")}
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
                  {speaking ? t("mimiSpeaking") : t("hearGuide")}
                </Text>
              </Pressable>

              <View style={styles.progressBadge}>
                <Text style={styles.progressBadgeText}>
                  {t("lessonsDone", {
                    done: completedCount,
                    total: chapters.length,
                    percent: progressPercent,
                  })}
                </Text>
              </View>
            </View>
          </View>

          <Image
            source="/characters/mimi/waving.png"
            style={styles.mimiImg}
            resizeMode="contain"
          />
        </View>

        <View style={styles.progressCard}>
          <View style={styles.progressTop}>
            <Text style={styles.progressLabel}>{t("subjectProgress")}</Text>
            <Text style={styles.progressPercent}>{progressPercent}%</Text>
          </View>
          <View style={styles.progressTrack}>
            <View
              style={[
                styles.progressFill,
                {
                  width: `${progressPercent}%`,
                  backgroundColor: "#4F46E5",
                },
              ]}
            />
          </View>
        </View>

        {loading ? (
          <View style={styles.stateCard}>
            <ActivityIndicator size="large" color="#4F46E5" />
            <Text style={styles.stateSub}>{t("chaptersLoading")}</Text>
          </View>
        ) : error ? (
          <View style={styles.stateCard}>
            <Text style={styles.stateEmoji}>⚠️</Text>
            <Text style={styles.stateTitle}>{t("chaptersFailed")}</Text>
            <Text style={styles.stateSub}>{error}</Text>
            <Pressable onPress={retry} style={styles.actionBtn}>
              <Text style={styles.actionBtnText}>{t("tryAgain")}</Text>
            </Pressable>
          </View>
        ) : chapters.length === 0 ? (
          <View style={styles.stateCard}>
            <Text style={styles.stateEmoji}>📭</Text>
            <Text style={styles.stateTitle}>{t("noChapters")}</Text>
            <Text style={styles.stateSub}>
              {t("noChaptersSub", { classId, title: subjectTitle })}
            </Text>
            <Pressable onPress={retry} style={styles.actionBtn}>
              <Text style={styles.actionBtnText}>{t("refresh")}</Text>
            </Pressable>
          </View>
        ) : (
          <>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>
                {t("allLessons", { count: chapters.length })}
              </Text>
              <Text style={styles.sourceTag}>
                {source === "supabase" ? "☁️ Supabase Live" : "Local Curriculum"}
              </Text>
            </View>

            <View style={[styles.grid, !isWide && styles.gridStack]}>
              {chapters.map((chapter, index) => {
                const completedInfo = completed[chapter.id];
                const isCompleted = Boolean(completedInfo);
                const isUnlocked =
                  index === 0 ||
                  unlocked.includes(chapter.id) ||
                  isCompleted;

                return (
                  <Pressable
                    key={chapter.id}
                    accessibilityRole="button"
                    disabled={!isUnlocked}
                    onPress={() =>
                      navigation.navigate("Lesson", {
                        chapterId: chapter.id,
                        classId,
                        subjectId,
                      })
                    }
                    style={({ pressed, hovered }) => [
                      styles.chapterCard,
                      isWide && styles.chapterCardWide,
                      isCompleted && styles.chapterCompleted,
                      !isUnlocked && styles.chapterLocked,
                      hovered && isUnlocked && styles.chapterHover,
                      pressed && isUnlocked && styles.pressed,
                    ]}
                  >
                    <View style={styles.chapterTop}>
                      <View
                        style={[
                          styles.numCircle,
                          isCompleted
                            ? styles.numDone
                            : isUnlocked
                              ? styles.numOpen
                              : styles.numLocked,
                        ]}
                      >
                        <Text style={styles.numText}>
                          {isCompleted ? "✓" : isUnlocked ? index + 1 : "🔒"}
                        </Text>
                      </View>

                      <View
                        style={[
                          styles.statusBadge,
                          isCompleted
                            ? styles.badgeDone
                            : isUnlocked
                              ? styles.badgeOpen
                              : styles.badgeLocked,
                        ]}
                      >
                        <Text
                          style={[
                            styles.statusText,
                            isCompleted
                              ? styles.textDone
                              : isUnlocked
                                ? styles.textOpen
                                : styles.textLocked,
                          ]}
                        >
                          {isCompleted
                            ? t("completedStars", {
                                stars: completedInfo?.starsEarned ?? 0,
                              })
                            : isUnlocked
                              ? t("startLesson")
                              : t("locked")}
                        </Text>
                      </View>
                    </View>

                    <Text style={styles.chapterTitle} numberOfLines={2}>
                      {chapter.title}
                    </Text>
                    <Text style={styles.chapterSub} numberOfLines={2}>
                      {chapter.subtitle}
                    </Text>

                    {isUnlocked ? (
                      <View style={styles.chapterFooter}>
                        <Text style={styles.startText}>
                          {isCompleted ? t("practiceAgain") : t("startThisLesson")}
                        </Text>
                      </View>
                    ) : (
                      <Text style={styles.lockHint}>
                        {t("unlockHint")}
                      </Text>
                    )}
                  </Pressable>
                );
              })}
            </View>
          </>
        )}
      </View>
    </WebAppShell>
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
  },
  heroCopy: {
    flex: 1,
    minWidth: 250,
    gap: 8,
  },
  eyebrow: {
    fontSize: 11,
    fontWeight: "900",
    letterSpacing: 1.4,
    color: "rgba(24,19,34,0.65)",
  },
  heroTitle: {
    fontSize: 28,
    fontWeight: "900",
    color: "#181322",
    lineHeight: 36,
  },
  heroSub: {
    fontSize: 14,
    fontWeight: "700",
    color: "rgba(24,19,34,0.75)",
    lineHeight: 21,
  },
  heroActions: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    gap: 10,
    marginTop: 6,
  },
  voiceBtn: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 14,
    backgroundColor: "#FFFFFF",
  },
  voiceBtnActive: {
    backgroundColor: "#E3F6DF",
  },
  voiceBtnText: {
    fontSize: 13,
    fontWeight: "900",
    color: "#1F192B",
  },
  progressBadge: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 14,
    backgroundColor: "rgba(255,255,255,0.8)",
  },
  progressBadgeText: {
    fontSize: 13,
    fontWeight: "900",
    color: "#16182F",
  },
  mimiImg: {
    width: 130,
    height: 130,
  },
  progressCard: {
    padding: 18,
    borderRadius: 22,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#E4DDF0",
    gap: 10,
  },
  progressTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  progressLabel: {
    fontSize: 15,
    fontWeight: "900",
    color: "#1F192B",
  },
  progressPercent: {
    fontSize: 16,
    fontWeight: "900",
    color: "#6D4EC9",
  },
  progressTrack: {
    height: 10,
    borderRadius: 5,
    backgroundColor: "#EFEBF7",
    overflow: "hidden",
  },
  progressFill: {
    height: "100%",
    borderRadius: 5,
  },
  stateCard: {
    padding: 36,
    borderRadius: 24,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#E4DDF0",
    alignItems: "center",
    gap: 10,
  },
  stateEmoji: {
    fontSize: 42,
  },
  stateTitle: {
    fontSize: 18,
    fontWeight: "900",
    color: "#1F192B",
  },
  stateSub: {
    fontSize: 14,
    fontWeight: "600",
    color: "#665E75",
    textAlign: "center",
  },
  actionBtn: {
    marginTop: 6,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 14,
    backgroundColor: "#6D4EC9",
  },
  actionBtnText: {
    fontSize: 14,
    fontWeight: "900",
    color: "#FFFFFF",
  },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: "900",
    color: "#1F192B",
  },
  sourceTag: {
    fontSize: 12,
    fontWeight: "800",
    color: "#5D3EB3",
  },
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 14,
  },
  gridStack: {
    flexDirection: "column",
  },
  chapterCard: {
    width: "100%",
    padding: 18,
    borderRadius: 22,
    backgroundColor: "#FFFFFF",
    borderWidth: 2,
    borderColor: "#E3DCF0",
    gap: 8,
  },
  chapterCardWide: {
    width: "calc(50% - 8px)" as any,
    flexGrow: 1,
    minWidth: 260,
  },
  chapterCompleted: {
    backgroundColor: "#F4FBF3",
    borderColor: "#A5DDA0",
  },
  chapterLocked: {
    backgroundColor: "#F5F4F8",
    borderColor: "#E4E1EB",
    opacity: 0.72,
  },
  chapterHover: {
    borderColor: "#7C5CD6",
    boxShadow: "0 10px 22px rgba(47, 34, 104, 0.08)",
  },
  chapterTop: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  numCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: "center",
    justifyContent: "center",
  },
  numDone: {
    backgroundColor: "#4F46E5",
  },
  numOpen: {
    backgroundColor: "#6D4EC9",
  },
  numLocked: {
    backgroundColor: "#C8C2D4",
  },
  numText: {
    fontSize: 15,
    fontWeight: "900",
    color: "#FFFFFF",
  },
  statusBadge: {
    paddingHorizontal: 11,
    paddingVertical: 5,
    borderRadius: 12,
  },
  badgeDone: {
    backgroundColor: "#DCF4DA",
  },
  badgeOpen: {
    backgroundColor: "#EFE9FF",
  },
  badgeLocked: {
    backgroundColor: "#EAE7F0",
  },
  statusText: {
    fontSize: 12,
    fontWeight: "900",
  },
  textDone: {
    color: "#226B1F",
  },
  textOpen: {
    color: "#5D3EB3",
  },
  textLocked: {
    color: "#6E677D",
  },
  chapterTitle: {
    marginTop: 4,
    fontSize: 18,
    fontWeight: "900",
    color: "#1F192B",
    lineHeight: 25,
  },
  chapterSub: {
    fontSize: 13,
    fontWeight: "600",
    color: "#665E75",
    lineHeight: 19,
  },
  chapterFooter: {
    marginTop: 4,
  },
  startText: {
    fontSize: 13,
    fontWeight: "900",
    color: "#5D3EB3",
  },
  lockHint: {
    marginTop: 4,
    fontSize: 12,
    fontWeight: "700",
    color: "#7E778C",
  },
  pressed: {
    transform: [{ scale: 0.98 }],
    opacity: 0.9,
  },
});
