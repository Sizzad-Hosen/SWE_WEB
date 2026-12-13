import React from "react";
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from "../../../web/dom";
import type { ScreenProps } from "../../../navigation/routes";
import { WebAppShell } from "../../../components/WebAppShell";
import { useLeaderboard } from "../hooks/useLeaderboard";
import { useLanguage } from "../../../i18n/LanguageContext";
import type { LeaderboardProfile } from "../services/leaderboardService";

function sourceBadge(
  item: LeaderboardProfile,
  t: (key: string) => string,
) {
  if (item.isCurrentStudent || item.source === "self") {
    return { label: t("rankSelf"), bg: "#EDE5FF", color: "#5D3EB3" };
  }
  if (item.source === "family") {
    return { label: t("rankFamily"), bg: "#E3F6E0", color: "#2B7A27" };
  }
  if (item.source === "global") {
    return { label: "Live DB", bg: "#E0F2FE", color: "#0369A1" };
  }
  return { label: t("rankBenchmark"), bg: "#F4F1F8", color: "#6D657A" };
}

export default function LeaderboardScreen({
  navigation,
}: ScreenProps<"Leaderboard">) {
  const { width } = useWindowDimensions();
  const { t } = useLanguage();
  const isWide = width >= 900;
  const { users, mode, loading, error, reload } = useLeaderboard();

  const topThree = users.slice(0, 3);
  const myIndex = users.findIndex((u) => u.isCurrentStudent);

  return (
    <WebAppShell
      navigation={navigation}
      active="Leaderboard"
      title={t("ranksScreenTitle")}
      subtitle="Class Ranking & Stars"
    >
      <View style={styles.hero}>
        <View style={styles.heroCopy}>
          <Text style={styles.eyebrow}>LEADERBOARD</Text>
          <Text style={styles.heroTitle}>{t("ranksHero")}</Text>
          <Text style={styles.heroSub}>
            {mode === "global_table" ? t("ranksGlobal") : t("ranksLocal")}
          </Text>
        </View>

        <View style={styles.heroRight}>
          {myIndex >= 0 ? (
            <View style={styles.myRankPill}>
              <Text style={styles.myRankLabel}>{t("yourPlace")}</Text>
              <Text style={styles.myRankValue}>#{myIndex + 1}</Text>
            </View>
          ) : null}

          <Pressable
            onPress={() => void reload()}
            style={({ pressed }) => [styles.refreshBtn, pressed && styles.pressed]}
          >
            <Text style={styles.refreshBtnText}>{t("refreshRanks")}</Text>
          </Pressable>
        </View>
      </View>

      {loading ? (
        <View style={styles.stateCard}>
          <ActivityIndicator size="large" color="#4F46E5" />
          <Text style={styles.stateText}>{t("ranksLoading")}</Text>
        </View>
      ) : error ? (
        <View style={styles.stateCard}>
          <Text style={styles.errorText}>{error}</Text>
          <Pressable onPress={() => void reload()} style={styles.retryBtn}>
            <Text style={styles.retryBtnText}>{t("retryPlease")}</Text>
          </Pressable>
        </View>
      ) : (
        <>
          {topThree.length >= 3 ? (
            <View style={[styles.podiumRow, !isWide && styles.podiumRowMobile]}>
              <PodiumCard item={topThree[1]} rank={2} medal="🥈" accent="#CBD5E1" height={isWide ? 168 : 148} />
              <PodiumCard item={topThree[0]} rank={1} medal="🥇" accent="#FACC15" height={isWide ? 198 : 172} />
              <PodiumCard item={topThree[2]} rank={3} medal="🥉" accent="#FDBA74" height={isWide ? 152 : 136} />
            </View>
          ) : null}

          <View style={styles.listCard}>
            <View style={styles.listHeader}>
              <Text style={styles.listTitle}>{t("fullList", { count: users.length })}</Text>
              <Text style={styles.listMeta}>{t("sortedByStars")}</Text>
            </View>

            <View style={styles.rows}>
              {users.map((item, index) => {
                const badge = sourceBadge(item, t);
                const isMe = Boolean(item.isCurrentStudent);

                return (
                  <View
                    key={item.user_id}
                    style={[styles.row, isMe && styles.rowMe]}
                  >
                    <View style={[styles.rankCircle, index < 3 && styles.rankTop]}>
                      <Text style={[styles.rankText, index < 3 && styles.rankTopText]}>
                        #{index + 1}
                      </Text>
                    </View>

                    <View style={styles.avatarCircle}>
                      <Text style={styles.avatar}>{item.avatar || "🐯"}</Text>
                    </View>

                    <View style={styles.userInfo}>
                      <View style={styles.nameRow}>
                        <Text style={styles.name} numberOfLines={1}>
                          {item.display_name}
                        </Text>
                        <View style={[styles.sourceTag, { backgroundColor: badge.bg }]}>
                          <Text style={[styles.sourceTagText, { color: badge.color }]}>
                            {badge.label}
                          </Text>
                        </View>
                      </View>
                      <Text style={styles.meta}>
                        {t("chaptersMeta", {
                          classLevel: item.class_level,
                          count: item.chapters_completed,
                          points: item.total_points,
                        })}
                      </Text>
                    </View>

                    <View style={styles.starsBox}>
                      <Text style={styles.starsValue}>⭐ {item.total_stars}</Text>
                    </View>
                  </View>
                );
              })}
            </View>

            <Text style={styles.privacyNote}>
              {t("privacyRanks")}
            </Text>
          </View>
        </>
      )}
    </WebAppShell>
  );
}

function PodiumCard({
  item,
  rank,
  medal,
  accent,
  height,
}: {
  item: LeaderboardProfile;
  rank: number;
  medal: string;
  accent: string;
  height: number;
}) {
  return (
    <View style={styles.podiumSlot}>
      <Text style={styles.podiumMedal}>{medal}</Text>
      <View
        style={[
          styles.podiumCard,
          { minHeight: height, borderColor: accent },
          item.isCurrentStudent && styles.podiumCardMe,
        ]}
      >
        <Text style={styles.podiumAvatar}>{item.avatar || "🐯"}</Text>
        <Text style={styles.podiumName} numberOfLines={1}>
          {item.display_name}
        </Text>
        <Text style={styles.podiumClass}>Class {item.class_level}</Text>
        <View style={[styles.podiumStarPill, { backgroundColor: `${accent}33` }]}>
          <Text style={styles.podiumStars}>⭐ {item.total_stars}</Text>
        </View>
        <Text style={styles.podiumRankLabel}>Rank #{rank}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  hero: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 16,
    padding: 24,
    borderRadius: 28,
    backgroundColor: "#E8DFFF",
    borderWidth: 1,
    borderColor: "#D8CAFA",
  },
  heroCopy: {
    flex: 1,
    minWidth: 240,
    gap: 6,
  },
  eyebrow: {
    fontSize: 11,
    fontWeight: "900",
    letterSpacing: 1.4,
    color: "#5D3EB3",
  },
  heroTitle: {
    fontSize: 28,
    fontWeight: "900",
    color: "#1F192B",
    lineHeight: 36,
  },
  heroSub: {
    fontSize: 14,
    fontWeight: "600",
    color: "#4F4663",
    lineHeight: 22,
  },
  heroRight: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  myRankPill: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 18,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#D8CAFA",
    alignItems: "center",
  },
  myRankLabel: {
    fontSize: 11,
    fontWeight: "800",
    color: "#6C6380",
  },
  myRankValue: {
    fontSize: 20,
    fontWeight: "900",
    color: "#5D3EB3",
  },
  refreshBtn: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 16,
    backgroundColor: "#1E1928",
  },
  refreshBtnText: {
    fontSize: 13,
    fontWeight: "800",
    color: "#FFFFFF",
  },
  pressed: {
    transform: [{ scale: 0.97 }],
    opacity: 0.88,
  },
  stateCard: {
    marginTop: 20,
    padding: 40,
    borderRadius: 24,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#E6E0F0",
    alignItems: "center",
    gap: 12,
  },
  stateText: {
    fontSize: 15,
    fontWeight: "700",
    color: "#665E75",
  },
  errorText: {
    fontSize: 14,
    fontWeight: "700",
    color: "#DC2626",
    textAlign: "center",
  },
  retryBtn: {
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 14,
    backgroundColor: "#6D4EC9",
  },
  retryBtnText: {
    color: "#FFFFFF",
    fontWeight: "800",
  },
  podiumRow: {
    marginTop: 20,
    flexDirection: "row",
    alignItems: "flex-end",
    justifyContent: "center",
    gap: 14,
  },
  podiumRowMobile: {
    gap: 8,
  },
  podiumSlot: {
    flex: 1,
    maxWidth: 240,
    alignItems: "center",
  },
  podiumMedal: {
    fontSize: 28,
    marginBottom: 6,
  },
  podiumCard: {
    width: "100%",
    padding: 16,
    borderRadius: 22,
    backgroundColor: "#FFFFFF",
    borderWidth: 2,
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
    shadowColor: "#241842",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.08,
    shadowRadius: 14,
  },
  podiumCardMe: {
    backgroundColor: "#F6F2FF",
  },
  podiumAvatar: {
    fontSize: 34,
  },
  podiumName: {
    fontSize: 16,
    fontWeight: "900",
    color: "#1F192B",
  },
  podiumClass: {
    fontSize: 12,
    fontWeight: "700",
    color: "#6D657A",
  },
  podiumStarPill: {
    marginTop: 6,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 12,
  },
  podiumStars: {
    fontSize: 14,
    fontWeight: "900",
    color: "#8A5A00",
  },
  podiumRankLabel: {
    marginTop: 2,
    fontSize: 11,
    fontWeight: "800",
    color: "#7C748C",
  },
  listCard: {
    marginTop: 20,
    padding: 20,
    borderRadius: 24,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#E6E0F0",
  },
  listHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 14,
  },
  listTitle: {
    fontSize: 18,
    fontWeight: "900",
    color: "#1F192B",
  },
  listMeta: {
    fontSize: 12,
    fontWeight: "700",
    color: "#6D657A",
  },
  rows: {
    gap: 10,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 14,
    borderRadius: 18,
    backgroundColor: "#FAF9FD",
    borderWidth: 1,
    borderColor: "#ECE7F5",
  },
  rowMe: {
    backgroundColor: "#F2ECFF",
    borderColor: "#B79DF2",
    borderWidth: 2,
  },
  rankCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "#EFEBF7",
    alignItems: "center",
    justifyContent: "center",
  },
  rankTop: {
    backgroundColor: "#FFF3BF",
  },
  rankText: {
    fontSize: 14,
    fontWeight: "900",
    color: "#524A63",
  },
  rankTopText: {
    color: "#8A5A00",
  },
  avatarCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#E5DFEE",
    alignItems: "center",
    justifyContent: "center",
  },
  avatar: {
    fontSize: 24,
  },
  userInfo: {
    flex: 1,
    minWidth: 0,
    gap: 3,
  },
  nameRow: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
    gap: 8,
  },
  name: {
    fontSize: 16,
    fontWeight: "900",
    color: "#1F192B",
  },
  sourceTag: {
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 10,
  },
  sourceTagText: {
    fontSize: 11,
    fontWeight: "800",
  },
  meta: {
    fontSize: 12,
    fontWeight: "700",
    color: "#6D657A",
  },
  starsBox: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 14,
    backgroundColor: "#FFF6D9",
  },
  starsValue: {
    fontSize: 14,
    fontWeight: "900",
    color: "#9A5B00",
  },
  privacyNote: {
    marginTop: 16,
    fontSize: 12,
    fontWeight: "700",
    color: "#6E677D",
    textAlign: "center",
  },
});
