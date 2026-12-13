import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Image,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  useWindowDimensions,
  View,
} from "../../../web/dom";
import type { ScreenProps } from "../../../navigation/routes";
import { WebAppShell } from "../../../components/WebAppShell";
import { useAuth } from "../../../contexts/AuthContext";
import {
  donationApi as donationService,
  type DonationMethod,
  type DonationRecord,
} from "../../../api/donationApi";
import { useLanguage } from "../../../i18n/LanguageContext";

const QUICK_AMOUNTS = ["100", "500", "1000"] as const;

const PAYMENT_METHODS: Array<{
  id: DonationMethod;
  icon: string;
  subtitle: string;
}> = [
  { id: "bKash", icon: "💗", subtitle: "Mobile Banking" },
  { id: "Nagad", icon: "🟠", subtitle: "Mobile Banking" },
  { id: "Rocket", icon: "🟣", subtitle: "Mobile Banking" },
];

function createChallenge() {
  const second = Math.floor(Math.random() * 25) + 15;
  const answer = Math.floor(Math.random() * 24) + 12;
  return { first: second + answer, second, answer };
}

function formatDate(iso: string, locale: string) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString(locale, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

export default function DonationScreen({
  navigation,
}: ScreenProps<"Donation">) {
  const { width } = useWindowDimensions();
  const { t, locale } = useLanguage();
  const isWide = width >= 900;

  const { user, isAuthenticated } = useAuth();

  const challenge = useMemo(() => createChallenge(), []);
  const [gateAnswer, setGateAnswer] = useState("");
  const [unlocked, setUnlocked] = useState(false);

  const [amount, setAmount] = useState("500");
  const [method, setMethod] = useState<DonationMethod>("bKash");
  const [submitting, setSubmitting] = useState(false);

  const [history, setHistory] = useState<DonationRecord[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(false);

  const loadHistory = useCallback(async () => {
    if (!isAuthenticated) {
      setHistory([]);
      return;
    }
    setLoadingHistory(true);
    try {
      const rows = await donationService.listMyDonations();
      setHistory(rows);
    } catch (err) {
      console.warn("Could not load donation history:", err);
    } finally {
      setLoadingHistory(false);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    if (unlocked && isAuthenticated) {
      void loadHistory();
    }
  }, [unlocked, isAuthenticated, loadHistory]);

  const numericAmount = Number(amount);
  const validAmount =
    Number.isFinite(numericAmount) && numericAmount >= 10 && numericAmount <= 100000;

  const unlock = () => {
    if (!gateAnswer.trim()) {
      Alert.alert(t("answerNeeded"), t("answerNeededBody"));
      return;
    }
    if (Number(gateAnswer) !== challenge.answer) {
      Alert.alert(t("wrongAnswer"), t("wrongAnswerBody"));
      setGateAnswer("");
      return;
    }
    setUnlocked(true);
  };

  const donate = async () => {
    if (!validAmount) {
      Alert.alert(
        t("badAmount"),
        t("badAmountBody"),
      );
      return;
    }

    setSubmitting(true);
    try {
      if (isAuthenticated) {
        const record = await donationService.createDonation(numericAmount, method);
        setHistory((prev) => [record, ...prev]);
        Alert.alert(
          t("supportSaved"),
          t("supportSavedBody", {
            amount: numericAmount.toLocaleString(),
            method,
            status: record.status,
          }),
        );
      } else {
        Alert.alert(
          "Demo Support Preview",
          t("demoPreviewBody", {
            amount: numericAmount.toLocaleString(),
            method,
          }),
        );
      }
    } catch (err) {
      Alert.alert(
        t("supportFailed"),
        err instanceof Error ? err.message : t("tryAgainLater"),
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <WebAppShell
      navigation={navigation}
      active="Donation"
      title={t("supportTitle")}
      subtitle="Voluntary Learning Support"
      onBack={() => navigation.goBack()}
    >
      {!unlocked ? (
        <View style={styles.gateShell}>
          <View style={styles.gateCard}>
            <View style={styles.gateBadge}>
              <Text style={styles.gateBadgeIcon}>🛡️</Text>
            </View>
            <Text style={styles.gateTitle}>Parent Verification</Text>
            <Text style={styles.gateDesc}>
              {t("parentVerifyDesc")}
            </Text>

            <View style={styles.challengeBox}>
              <Text style={styles.challengeLabel}>{t("whatAnswer")}</Text>
              <Text style={styles.challengeExpr}>
                {challenge.first} − {challenge.second} = ?
              </Text>
            </View>

            <TextInput
              value={gateAnswer}
              onChangeText={(value) => setGateAnswer(value.replace(/[^0-9]/g, ""))}
              onSubmitEditing={unlock}
              keyboardType="number-pad"
              maxLength={3}
              placeholder={t("enterAnswer")}
              style={styles.gateInput}
              accessibilityLabel="Adult verification answer"
            />

            <Pressable
              onPress={unlock}
              style={({ pressed }) => [styles.unlockBtn, pressed && styles.pressed]}
            >
              <Text style={styles.unlockBtnText}>{t("seeDonation")}</Text>
            </Pressable>

            <Text style={styles.gateNote}>
              {t("gateNote")}
            </Text>
          </View>
        </View>
      ) : (
        <View style={styles.mainLayout}>
          <View style={styles.hero}>
            <View style={styles.heroCopy}>
              <Text style={styles.eyebrow}>VOLUNTARY SUPPORT</Text>
              <Text style={styles.heroTitle}>{t("supportHero")}</Text>
              <Text style={styles.heroText}>
                {t("supportHeroText")}
              </Text>
              <View style={styles.voluntaryTag}>
                <Text style={styles.voluntaryTagText}>
                  {t("voluntaryTag")}
                </Text>
              </View>
            </View>
            <Image
              source="/images/tiger.png"
              style={styles.tigerImg}
              resizeMode="contain"
            />
          </View>

          {!isAuthenticated ? (
            <View style={styles.authNotice}>
              <View style={styles.authNoticeCopy}>
                <Text style={styles.authNoticeTitle}>
                  {t("parentLoginForDb")}
                </Text>
                <Text style={styles.authNoticeText}>
                  {t("guestSupport")}
                </Text>
              </View>
              <Pressable
                onPress={() => navigation.navigate("Login")}
                style={styles.authLoginBtn}
              >
                <Text style={styles.authLoginBtnText}>{t("parentLogin")}</Text>
              </Pressable>
            </View>
          ) : (
            <View style={styles.connectedNotice}>
              <Text style={styles.connectedNoticeText}>
                ✓ Signed in as {user?.name} ({user?.email}) — Donations will be saved to Supabase DB
              </Text>
            </View>
          )}

          <View style={[styles.columns, !isWide && styles.columnsStack]}>
            {/* Form Column */}
            <View style={styles.formCard}>
              <Text style={styles.cardTitle}>{t("chooseAmount")}</Text>

              <Text style={styles.fieldLabel}>{t("quickAmount")}</Text>
              <View style={styles.amountRow}>
                {QUICK_AMOUNTS.map((item) => {
                  const selected = amount === item;
                  return (
                    <Pressable
                      key={item}
                      onPress={() => setAmount(item)}
                      style={[
                        styles.amountChip,
                        selected && styles.amountChipSelected,
                      ]}
                    >
                      <Text
                        style={[
                          styles.amountChipText,
                          selected && styles.amountChipTextSelected,
                        ]}
                      >
                        ৳{item}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>

              <Text style={styles.fieldLabel}>{t("customAmount")}</Text>
              <View style={styles.customInputWrap}>
                <Text style={styles.currencySymbol}>৳</Text>
                <TextInput
                  value={amount}
                  editable={!submitting}
                  onChangeText={(value) => setAmount(value.replace(/[^0-9]/g, ""))}
                  keyboardType="number-pad"
                  maxLength={6}
                  placeholder="500"
                  style={styles.customInput}
                />
              </View>
              {amount && !validAmount ? (
                <Text style={styles.errorText}>
                  {t("amountRange")}
                </Text>
              ) : null}

              <Text style={[styles.fieldLabel, { marginTop: 14 }]}>
                Payment Method
              </Text>
              <View style={styles.methodList}>
                {PAYMENT_METHODS.map((item) => {
                  const selected = method === item.id;
                  return (
                    <Pressable
                      key={item.id}
                      onPress={() => setMethod(item.id)}
                      style={[
                        styles.methodRow,
                        selected && styles.methodRowSelected,
                      ]}
                    >
                      <Text style={styles.methodIcon}>{item.icon}</Text>
                      <View style={styles.methodCopy}>
                        <Text style={styles.methodName}>{item.id}</Text>
                        <Text style={styles.methodSub}>{item.subtitle}</Text>
                      </View>
                      <View
                        style={[
                          styles.radio,
                          selected && styles.radioSelected,
                        ]}
                      />
                    </Pressable>
                  );
                })}
              </View>

              <Pressable
                disabled={submitting}
                onPress={() => void donate()}
                style={({ pressed }) => [
                  styles.submitBtn,
                  submitting && styles.disabled,
                  pressed && !submitting && styles.pressed,
                ]}
              >
                {submitting ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <Text style={styles.submitBtnText}>
                    {isAuthenticated ? t("recordSupport") : t("demoDonate")} ৳
                    {validAmount ? numericAmount.toLocaleString() : "0"} ({method})
                  </Text>
                )}
              </Pressable>

              <Text style={styles.disclaimer}>
                {t("prototypeNote")}
              </Text>
            </View>

            {/* Impact & DB History Column */}
            <View style={styles.sideCol}>
              <View style={styles.card}>
                <Text style={styles.cardTitle}>{t("supportImpact")}</Text>
                <View style={styles.impactList}>
                  <ImpactItem
                    icon="🧩"
                    title="Interactive Bangla Lessons"
                    desc={t("impactLessons")}
                  />
                  <ImpactItem
                    icon="🛡️"
                    title="100% Ad-Free & Safe"
                    desc={t("impactSafe")}
                  />
                  <ImpactItem
                    icon="☁️"
                    title="Cloud Curriculum Sync"
                    desc="সব পাঠ ও অগ্রগতি Supabase cloud-এ সুরক্ষিত রাখা।"
                  />
                </View>
              </View>

              <View style={styles.card}>
                <View style={styles.historyHeader}>
                  <Text style={styles.cardTitle}>সহায়তার ইতিহাস</Text>
                  {isAuthenticated ? (
                    <Pressable onPress={() => void loadHistory()}>
                      <Text style={styles.refreshLink}>↻ রিফ্রেশ</Text>
                    </Pressable>
                  ) : null}
                </View>

                {!isAuthenticated ? (
                  <Text style={styles.emptyText}>
                    Parent account-এ login করলে আপনার সংরক্ষিত donations এখানে দেখাবে।
                  </Text>
                ) : loadingHistory ? (
                  <ActivityIndicator size="small" color="#6D4EC9" />
                ) : history.length === 0 ? (
                  <Text style={styles.emptyText}>
                    এখনো কোনো donation রেকর্ড নেই।
                  </Text>
                ) : (
                  <View style={styles.historyList}>
                    {history.map((item) => (
                      <View key={item.id} style={styles.historyRow}>
                        <View>
                          <Text style={styles.historyAmount}>
                            ৳{item.amountBdt.toLocaleString()} · {item.paymentMethod}
                          </Text>
                          <Text style={styles.historyDate}>
                            {formatDate(item.createdAt, locale)}
                          </Text>
                        </View>
                        <View style={styles.statusPill}>
                          <Text style={styles.statusPillText}>{item.status}</Text>
                        </View>
                      </View>
                    ))}
                  </View>
                )}
              </View>
            </View>
          </View>
        </View>
      )}
    </WebAppShell>
  );
}

function ImpactItem({
  icon,
  title,
  desc,
}: {
  icon: string;
  title: string;
  desc: string;
}) {
  return (
    <View style={styles.impactItem}>
      <View style={styles.impactIconBox}>
        <Text style={styles.impactIcon}>{icon}</Text>
      </View>
      <View style={styles.impactCopy}>
        <Text style={styles.impactTitle}>{title}</Text>
        <Text style={styles.impactDesc}>{desc}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  gateShell: {
    alignItems: "center",
    paddingVertical: 20,
  },
  gateCard: {
    width: "100%",
    maxWidth: 480,
    padding: 28,
    borderRadius: 28,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#E4DDF0",
    alignItems: "center",
    gap: 14,
  },
  gateBadge: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: "#EFE9FF",
    alignItems: "center",
    justifyContent: "center",
  },
  gateBadgeIcon: {
    fontSize: 34,
  },
  gateTitle: {
    fontSize: 24,
    fontWeight: "900",
    color: "#1F192B",
  },
  gateDesc: {
    fontSize: 14,
    fontWeight: "600",
    color: "#5C546B",
    textAlign: "center",
    lineHeight: 22,
  },
  challengeBox: {
    width: "100%",
    padding: 18,
    borderRadius: 20,
    backgroundColor: "#F3EEFF",
    alignItems: "center",
    gap: 4,
  },
  challengeLabel: {
    fontSize: 12,
    fontWeight: "800",
    color: "#6B5B8C",
  },
  challengeExpr: {
    fontSize: 32,
    fontWeight: "900",
    color: "#4B308C",
  },
  gateInput: {
    width: "100%",
    minHeight: 54,
    borderRadius: 16,
    borderWidth: 2,
    borderColor: "#D9D1E8",
    backgroundColor: "#FAF9FD",
    textAlign: "center",
    fontSize: 20,
    fontWeight: "900",
    color: "#1F192B",
  },
  unlockBtn: {
    width: "100%",
    minHeight: 54,
    borderRadius: 18,
    backgroundColor: "#1E1928",
    alignItems: "center",
    justifyContent: "center",
  },
  unlockBtnText: {
    fontSize: 15,
    fontWeight: "900",
    color: "#FFFFFF",
  },
  gateNote: {
    fontSize: 12,
    fontWeight: "700",
    color: "#6E677D",
    textAlign: "center",
  },
  mainLayout: {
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
    backgroundColor: "#FFE6EF",
    borderWidth: 1,
    borderColor: "#F9CADC",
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
    color: "#B43767",
  },
  heroTitle: {
    fontSize: 28,
    fontWeight: "900",
    color: "#291420",
    lineHeight: 36,
  },
  heroText: {
    fontSize: 14,
    fontWeight: "600",
    color: "#5C394A",
    lineHeight: 22,
  },
  voluntaryTag: {
    alignSelf: "flex-start",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 14,
    backgroundColor: "#FFFFFF",
  },
  voluntaryTagText: {
    fontSize: 12,
    fontWeight: "800",
    color: "#B43767",
  },
  tigerImg: {
    width: 130,
    height: 130,
  },
  authNotice: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 14,
    padding: 16,
    borderRadius: 20,
    backgroundColor: "#FFF5DB",
    borderWidth: 1,
    borderColor: "#F3D992",
  },
  authNoticeCopy: {
    flex: 1,
    minWidth: 240,
    gap: 3,
  },
  authNoticeTitle: {
    fontSize: 14,
    fontWeight: "900",
    color: "#5C450D",
  },
  authNoticeText: {
    fontSize: 13,
    fontWeight: "600",
    color: "#6B541B",
    lineHeight: 20,
  },
  authLoginBtn: {
    paddingHorizontal: 16,
    paddingVertical: 11,
    borderRadius: 14,
    backgroundColor: "#1E1928",
  },
  authLoginBtnText: {
    fontSize: 13,
    fontWeight: "800",
    color: "#FFFFFF",
  },
  connectedNotice: {
    padding: 13,
    borderRadius: 16,
    backgroundColor: "#E5F6E3",
    borderWidth: 1,
    borderColor: "#B3DFAD",
  },
  connectedNoticeText: {
    fontSize: 13,
    fontWeight: "800",
    color: "#22631F",
  },
  columns: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 18,
  },
  columnsStack: {
    flexDirection: "column",
  },
  formCard: {
    flex: 1.1,
    width: "100%",
    padding: 22,
    borderRadius: 24,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#E4DDF0",
    gap: 12,
  },
  sideCol: {
    flex: 0.9,
    width: "100%",
    gap: 16,
  },
  card: {
    padding: 20,
    borderRadius: 24,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#E4DDF0",
    gap: 12,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: "900",
    color: "#1F192B",
  },
  fieldLabel: {
    fontSize: 12,
    fontWeight: "800",
    color: "#615873",
  },
  amountRow: {
    flexDirection: "row",
    gap: 10,
  },
  amountChip: {
    flex: 1,
    minHeight: 46,
    borderRadius: 14,
    borderWidth: 2,
    borderColor: "#E2DCEB",
    backgroundColor: "#FAF9FD",
    alignItems: "center",
    justifyContent: "center",
  },
  amountChipSelected: {
    backgroundColor: "#6D4EC9",
    borderColor: "#6D4EC9",
  },
  amountChipText: {
    fontSize: 15,
    fontWeight: "900",
    color: "#332B42",
  },
  amountChipTextSelected: {
    color: "#FFFFFF",
  },
  customInputWrap: {
    minHeight: 52,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 14,
    borderRadius: 16,
    borderWidth: 2,
    borderColor: "#DCD4EA",
    backgroundColor: "#FAF9FD",
    gap: 8,
  },
  currencySymbol: {
    fontSize: 18,
    fontWeight: "900",
    color: "#5D3EB3",
  },
  customInput: {
    flex: 1,
    fontSize: 17,
    fontWeight: "800",
    color: "#1F192B",
  },
  errorText: {
    fontSize: 12,
    fontWeight: "700",
    color: "#DC2626",
  },
  methodList: {
    gap: 8,
  },
  methodRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 13,
    borderRadius: 16,
    borderWidth: 2,
    borderColor: "#E5DFEE",
    backgroundColor: "#FAF9FD",
  },
  methodRowSelected: {
    borderColor: "#6D4EC9",
    backgroundColor: "#F3EEFF",
  },
  methodIcon: {
    fontSize: 22,
  },
  methodCopy: {
    flex: 1,
  },
  methodName: {
    fontSize: 15,
    fontWeight: "900",
    color: "#1F192B",
  },
  methodSub: {
    fontSize: 12,
    fontWeight: "600",
    color: "#6C647A",
  },
  radio: {
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 2,
    borderColor: "#BEB5CF",
  },
  radioSelected: {
    borderWidth: 5,
    borderColor: "#6D4EC9",
  },
  submitBtn: {
    marginTop: 6,
    minHeight: 54,
    borderRadius: 18,
    backgroundColor: "#E14981",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 18,
  },
  submitBtnText: {
    fontSize: 15,
    fontWeight: "900",
    color: "#FFFFFF",
  },
  disabled: {
    opacity: 0.6,
  },
  pressed: {
    transform: [{ scale: 0.98 }],
    opacity: 0.9,
  },
  disclaimer: {
    fontSize: 12,
    fontWeight: "600",
    color: "#6D657A",
    textAlign: "center",
  },
  impactList: {
    gap: 12,
  },
  impactItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  impactIconBox: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: "#F3EEFF",
    alignItems: "center",
    justifyContent: "center",
  },
  impactIcon: {
    fontSize: 20,
  },
  impactCopy: {
    flex: 1,
  },
  impactTitle: {
    fontSize: 14,
    fontWeight: "900",
    color: "#1F192B",
  },
  impactDesc: {
    fontSize: 12,
    fontWeight: "600",
    color: "#665E75",
    lineHeight: 18,
  },
  historyHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  refreshLink: {
    fontSize: 13,
    fontWeight: "800",
    color: "#5D3EB3",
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
    padding: 12,
    borderRadius: 14,
    backgroundColor: "#FAF9FD",
    borderWidth: 1,
    borderColor: "#EAE4F3",
  },
  historyAmount: {
    fontSize: 14,
    fontWeight: "900",
    color: "#1F192B",
  },
  historyDate: {
    fontSize: 12,
    fontWeight: "600",
    color: "#6D657A",
  },
  statusPill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 10,
    backgroundColor: "#FFF3BF",
  },
  statusPillText: {
    fontSize: 11,
    fontWeight: "900",
    color: "#8A5A00",
    textTransform: "uppercase",
  },
});
