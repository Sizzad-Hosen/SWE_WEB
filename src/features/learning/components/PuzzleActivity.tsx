import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Animated,
  Image,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "../../../web/dom";
import * as Speech from "../../../web/speech";

import type { PuzzleActivity as PuzzleActivityType } from "../data/curriculum";
import MimiCharacter from "./MimiCharacter";

type Props = {
  activity: PuzzleActivityType;
  attempts: number;
  completed: boolean;
  onAttempt: (correct: boolean) => void;
  onComplete: () => void;
};

const BANGLA_TO_ENGLISH_DIGITS: Record<string, string> = {
  "০": "0",
  "১": "1",
  "২": "2",
  "৩": "3",
  "৪": "4",
  "৫": "5",
  "৬": "6",
  "৭": "7",
  "৮": "8",
  "৯": "9",
};

function normalizeAnswer(raw: string): string {
  return raw
    .trim()
    .replace(/[০-৯]/g, (d) => BANGLA_TO_ENGLISH_DIGITS[d] ?? d)
    .replace(/\s+/g, " ")
    .toLowerCase();
}

function speakText(text: string) {
  if (!text.trim()) return;
  void Speech.stop();
  const hasBangla = /[\u0980-\u09FF]/.test(text);
  Speech.speak(text, {
    language: hasBangla ? "bn-BD" : "en-US",
    rate: hasBangla ? 0.78 : 0.88,
    pitch: 1.04,
  });
}

export default function PuzzleActivity({
  activity,
  attempts,
  completed,
  onAttempt,
  onComplete,
}: Props) {
  const entrance = useRef(new Animated.Value(0)).current;
  const completedRef = useRef(completed);

  const isOrdering =
    (activity.mode === "ordering" || activity.mode === "word_order") &&
    activity.words.length > 0;
  const hasOptions = !isOrdering && activity.options.length >= 2;

  const [selectedOption, setSelectedOption] = useState<string | null>(null);
  const [typedAnswer, setTypedAnswer] = useState("");
  const [pickedIndices, setPickedIndices] = useState<number[]>([]);
  const [wrongMessage, setWrongMessage] = useState("");
  const [solved, setSolved] = useState(completed);

  useEffect(() => {
    completedRef.current = completed;
    if (completed) setSolved(true);
  }, [completed]);

  useEffect(() => {
    Animated.spring(entrance, {
      toValue: 1,
      friction: 6,
      tension: 55,
      useNativeDriver: true,
    }).start();

    const speechTarget =
      activity.voiceText?.trim() ||
      activity.prompt?.trim() ||
      activity.title;
    const timer = setTimeout(() => {
      speakText(speechTarget);
    }, 300);

    return () => {
      clearTimeout(timer);
      void Speech.stop();
    };
  }, [activity.id, activity.prompt, activity.title, activity.voiceText, entrance]);

  const validAnswers = useMemo(() => {
    const list = [
      activity.correctAnswer,
      ...(activity.acceptedAnswers ?? []),
    ]
      .map((item) => normalizeAnswer(item))
      .filter(Boolean);
    return new Set(list);
  }, [activity.acceptedAnswers, activity.correctAnswer]);

  const markSolved = () => {
    if (completedRef.current) return;
    completedRef.current = true;
    setSolved(true);
    setWrongMessage("");
    onAttempt(true);
    onComplete();
    speakText("দারুণ করেছ! সঠিক উত্তর হয়েছে।");
  };

  const markWrong = (msg: string) => {
    setWrongMessage(msg);
    onAttempt(false);
    speakText(activity.hint?.trim() || "আবার চেষ্টা করো।");
  };

  const handleOptionSelect = (option: string) => {
    if (solved) return;
    setSelectedOption(option);
    if (validAnswers.has(normalizeAnswer(option))) {
      markSolved();
    } else {
      markWrong(activity.hint?.trim() || "এই উত্তরটি সঠিক নয়। আবার চেষ্টা করো!");
    }
  };

  const handleSubmitInput = () => {
    if (solved) return;
    if (!typedAnswer.trim()) {
      setWrongMessage("প্রথমে উত্তরটি লিখো।");
      return;
    }
    if (validAnswers.has(normalizeAnswer(typedAnswer))) {
      markSolved();
    } else {
      markWrong(activity.hint?.trim() || "উত্তরটি মেলেনি। আবার ভেবে দেখো!");
    }
  };

  const handleToggleWord = (index: number) => {
    if (solved) return;
    setWrongMessage("");
    setPickedIndices((prev) =>
      prev.includes(index) ? prev.filter((i) => i !== index) : [...prev, index],
    );
  };

  const handleCheckOrder = () => {
    if (solved) return;
    if (pickedIndices.length < activity.words.length) {
      setWrongMessage("সবগুলো অংশ সাজিয়ে তারপর যাচাই করো।");
      return;
    }
    const chosen = pickedIndices.map((idx) => normalizeAnswer(activity.words[idx] ?? ""));
    const targetOrder = (
      activity.correctOrder.length > 0 ? activity.correctOrder : activity.words
    ).map((w) => normalizeAnswer(w));

    const isExactMatch =
      chosen.length === targetOrder.length &&
      chosen.every((val, i) => val === targetOrder[i]);

    if (isExactMatch) {
      markSolved();
    } else {
      markWrong(activity.hint?.trim() || "ক্রমটি ঠিক হয়নি। আবার সাজিয়ে দেখো!");
    }
  };

  const opacity = entrance.interpolate({ inputRange: [0, 1], outputRange: [0, 1] });
  const translateY = entrance.interpolate({ inputRange: [0, 1], outputRange: [24, 0] });

  const displayEquation =
    activity.expression?.trim() ||
    activity.pattern?.trim() ||
    activity.sequenceText?.trim();

  const countQuantity =
    typeof activity.quantity === "number" && activity.quantity > 0
      ? Math.min(activity.quantity, 24)
      : 0;

  return (
    <Animated.View
      style={[
        styles.container,
        { opacity, transform: [{ translateY }] },
      ]}
    >
      <View style={styles.coachRow}>
        <MimiCharacter emotion={solved ? "celebrate" : "happy"} size={115} />
        <View style={styles.coachBubble}>
          <Text style={styles.modeTag}>PUZZLE CHALLENGE</Text>
          <Text style={styles.title}>{activity.title}</Text>
          {activity.prompt ? (
            <Text style={styles.prompt}>{activity.prompt}</Text>
          ) : null}
          <Pressable
            onPress={() =>
              speakText(
                activity.voiceText?.trim() || activity.prompt || activity.title,
              )
            }
            style={styles.listenChip}
          >
            <Text style={styles.listenChipText}>🔊 আবার শুনি</Text>
          </Pressable>
        </View>
      </View>

      {activity.countItem?.imageUrl ? (
        <View style={styles.visualCard}>
          <Image
            source={{ uri: activity.countItem.imageUrl }}
            style={styles.visualImage}
            resizeMode="contain"
          />
        </View>
      ) : activity.mode === "counting" && countQuantity > 0 ? (
        <View style={styles.emojiCountGrid}>
          {Array.from({ length: countQuantity }).map((_, i) => (
            <Text key={i} style={styles.countEmoji}>
              {activity.countItem?.emoji || "⭐"}
            </Text>
          ))}
        </View>
      ) : null}

      {displayEquation ? (
        <View style={styles.expressionCard}>
          <Text style={styles.expressionText}>{displayEquation}</Text>
        </View>
      ) : null}

      {hasOptions ? (
        <View style={styles.optionsGrid}>
          {activity.options.map((option, idx) => {
            const isSelected = selectedOption === option;
            const isCorrect =
              solved && validAnswers.has(normalizeAnswer(option));
            const isWrong =
              isSelected && !solved && !validAnswers.has(normalizeAnswer(option));

            return (
              <Pressable
                key={`${option}-${idx}`}
                disabled={solved}
                onPress={() => handleOptionSelect(option)}
                style={({ pressed }) => [
                  styles.optionCard,
                  isCorrect && styles.optionCorrect,
                  isWrong && styles.optionWrong,
                  pressed && !solved && styles.pressed,
                ]}
              >
                <View style={styles.optionIndex}>
                  <Text style={styles.optionIndexText}>
                    {String.fromCharCode(65 + idx)}
                  </Text>
                </View>
                <Text
                  style={[
                    styles.optionText,
                    isCorrect && styles.optionTextCorrect,
                  ]}
                >
                  {option}
                </Text>
                {isCorrect ? <Text style={styles.checkIcon}>✓</Text> : null}
              </Pressable>
            );
          })}
        </View>
      ) : isOrdering ? (
        <View style={styles.orderingBox}>
          <Text style={styles.subLabel}>তোমার সাজানো উত্তর:</Text>
          <View style={styles.slotsRow}>
            {pickedIndices.length === 0 ? (
              <Text style={styles.placeholderSlot}>
                নিচের কার্ডগুলোতে একে একে চাপ দাও...
              </Text>
            ) : (
              pickedIndices.map((wordIdx, pos) => (
                <Pressable
                  key={`slot-${wordIdx}-${pos}`}
                  disabled={solved}
                  onPress={() => handleToggleWord(wordIdx)}
                  style={styles.pickedChip}
                >
                  <Text style={styles.pickedChipText}>
                    {activity.words[wordIdx]}
                  </Text>
                </Pressable>
              ))
            )}
          </View>

          <Text style={styles.subLabel}>কার্ড বেছে নাও:</Text>
          <View style={styles.wordsPool}>
            {activity.words.map((word, idx) => {
              const used = pickedIndices.includes(idx);
              return (
                <Pressable
                  key={`word-${word}-${idx}`}
                  disabled={solved || used}
                  onPress={() => handleToggleWord(idx)}
                  style={[
                    styles.wordChip,
                    used && styles.wordChipUsed,
                  ]}
                >
                  <Text
                    style={[
                      styles.wordChipText,
                      used && styles.wordChipTextUsed,
                    ]}
                  >
                    {word}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          {!solved ? (
            <View style={styles.orderActions}>
              <Pressable
                onPress={() => {
                  setPickedIndices([]);
                  setWrongMessage("");
                }}
                style={styles.resetButton}
              >
                <Text style={styles.resetButtonText}>↻ আবার সাজাই</Text>
              </Pressable>
              <Pressable
                onPress={handleCheckOrder}
                style={styles.submitButton}
              >
                <Text style={styles.submitButtonText}>উত্তর যাচাই করি ✓</Text>
              </Pressable>
            </View>
          ) : null}
        </View>
      ) : (
        <View style={styles.inputSection}>
          <Text style={styles.subLabel}>তোমার উত্তর লিখো:</Text>
          <View style={styles.inputRow}>
            <TextInput
              value={typedAnswer}
              editable={!solved}
              onChangeText={(val) => {
                setTypedAnswer(val);
                setWrongMessage("");
              }}
              onSubmitEditing={handleSubmitInput}
              placeholder="উত্তর লিখো (যেমন: 12 বা ১২)"
              style={styles.textInput}
            />
            {activity.unit ? (
              <Text style={styles.unitText}>{activity.unit}</Text>
            ) : null}
          </View>
          {!solved ? (
            <Pressable onPress={handleSubmitInput} style={styles.submitButton}>
              <Text style={styles.submitButtonText}>উত্তর জমা দাও ✓</Text>
            </Pressable>
          ) : null}
        </View>
      )}

      {wrongMessage && !solved ? (
        <View style={styles.hintCard}>
          <Text style={styles.hintIcon}>💡</Text>
          <View style={styles.hintCopy}>
            <Text style={styles.hintTitle}>ইঙ্গিত</Text>
            <Text style={styles.hintText}>{wrongMessage}</Text>
          </View>
        </View>
      ) : null}

      {solved ? (
        <View style={styles.successCard}>
          <Text style={styles.successIcon}>🎉</Text>
          <View style={styles.successCopy}>
            <Text style={styles.successTitle}>চমৎকার! সঠিক উত্তর!</Text>
            <Text style={styles.successSub}>
              {Math.max(1, attempts + (attempts === 0 ? 1 : 0))} বার চেষ্টায় শেষ করেছ
            </Text>
          </View>
        </View>
      ) : null}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 16,
  },
  coachRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    padding: 16,
    borderRadius: 22,
    backgroundColor: "#F6F1FF",
    borderWidth: 1,
    borderColor: "#E4D9FA",
  },
  coachBubble: {
    flex: 1,
    gap: 6,
  },
  modeTag: {
    fontSize: 11,
    fontWeight: "800",
    letterSpacing: 1.2,
    color: "#6D4EC9",
  },
  title: {
    fontSize: 20,
    fontWeight: "900",
    color: "#1F1A28",
    lineHeight: 28,
  },
  prompt: {
    fontSize: 15,
    fontWeight: "700",
    color: "#433C52",
    lineHeight: 22,
  },
  listenChip: {
    alignSelf: "flex-start",
    marginTop: 4,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 14,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#D8CBF5",
  },
  listenChipText: {
    fontSize: 12,
    fontWeight: "800",
    color: "#5C3EB5",
  },
  visualCard: {
    padding: 14,
    borderRadius: 20,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#E4DFEC",
    alignItems: "center",
  },
  visualImage: {
    width: "100%",
    maxHeight: 240,
    borderRadius: 12,
  },
  emojiCountGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "center",
    gap: 10,
    padding: 16,
    borderRadius: 20,
    backgroundColor: "#FFF9E5",
    borderWidth: 1,
    borderColor: "#F6DE93",
  },
  countEmoji: {
    fontSize: 32,
  },
  expressionCard: {
    padding: 18,
    borderRadius: 20,
    backgroundColor: "#EEF6FF",
    borderWidth: 2,
    borderColor: "#C5DFF9",
    alignItems: "center",
  },
  expressionText: {
    fontSize: 26,
    fontWeight: "900",
    color: "#164E87",
    textAlign: "center",
    lineHeight: 36,
  },
  optionsGrid: {
    gap: 10,
  },
  optionCard: {
    minHeight: 58,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 18,
    backgroundColor: "#FFFFFF",
    borderWidth: 2,
    borderColor: "#E2DCEB",
  },
  optionCorrect: {
    backgroundColor: "#E7F7E5",
    borderColor: "#4CAF50",
  },
  optionWrong: {
    backgroundColor: "#FFF0F0",
    borderColor: "#E55353",
  },
  pressed: {
    transform: [{ scale: 0.98 }],
    opacity: 0.9,
  },
  optionIndex: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: "#F1EBFF",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
  },
  optionIndexText: {
    fontSize: 14,
    fontWeight: "900",
    color: "#6043B3",
  },
  optionText: {
    flex: 1,
    fontSize: 17,
    fontWeight: "800",
    color: "#221D2B",
  },
  optionTextCorrect: {
    color: "#1B5E20",
  },
  checkIcon: {
    fontSize: 20,
    fontWeight: "900",
    color: "#2E7D32",
  },
  orderingBox: {
    gap: 12,
    padding: 16,
    borderRadius: 20,
    backgroundColor: "#FAF8FD",
    borderWidth: 1,
    borderColor: "#E4DFEC",
  },
  subLabel: {
    fontSize: 13,
    fontWeight: "800",
    color: "#574F66",
  },
  slotsRow: {
    minHeight: 58,
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    gap: 8,
    padding: 12,
    borderRadius: 16,
    backgroundColor: "#FFFFFF",
    borderWidth: 2,
    borderColor: "#D8CEE8",
  },
  placeholderSlot: {
    fontSize: 13,
    fontWeight: "700",
    color: "#8E869B",
  },
  pickedChip: {
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 14,
    backgroundColor: "#6D4EC9",
  },
  pickedChipText: {
    fontSize: 15,
    fontWeight: "800",
    color: "#FFFFFF",
  },
  wordsPool: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  wordChip: {
    paddingHorizontal: 15,
    paddingVertical: 10,
    borderRadius: 14,
    backgroundColor: "#FFFFFF",
    borderWidth: 2,
    borderColor: "#CFC4E3",
  },
  wordChipUsed: {
    opacity: 0.35,
  },
  wordChipText: {
    fontSize: 15,
    fontWeight: "800",
    color: "#2B2536",
  },
  wordChipTextUsed: {
    color: "#8A8299",
  },
  orderActions: {
    flexDirection: "row",
    gap: 10,
    marginTop: 4,
  },
  resetButton: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 16,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#D5CEE0",
    justifyContent: "center",
  },
  resetButtonText: {
    fontSize: 13,
    fontWeight: "800",
    color: "#4F485C",
  },
  inputSection: {
    gap: 10,
    padding: 16,
    borderRadius: 20,
    backgroundColor: "#FAF8FD",
    borderWidth: 1,
    borderColor: "#E4DFEC",
  },
  inputRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  textInput: {
    flex: 1,
    minHeight: 54,
    paddingHorizontal: 16,
    borderRadius: 16,
    borderWidth: 2,
    borderColor: "#CFC6E0",
    backgroundColor: "#FFFFFF",
    fontSize: 18,
    fontWeight: "800",
    color: "#221D2B",
  },
  unitText: {
    fontSize: 16,
    fontWeight: "800",
    color: "#574F66",
  },
  submitButton: {
    flex: 1,
    minHeight: 50,
    borderRadius: 16,
    backgroundColor: "#54B948",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 18,
  },
  submitButtonText: {
    fontSize: 15,
    fontWeight: "900",
    color: "#FFFFFF",
  },
  hintCard: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
    padding: 14,
    borderRadius: 18,
    backgroundColor: "#FFF5DB",
    borderWidth: 1,
    borderColor: "#F5DC93",
  },
  hintIcon: {
    fontSize: 20,
  },
  hintCopy: {
    flex: 1,
  },
  hintTitle: {
    fontSize: 13,
    fontWeight: "900",
    color: "#6B5210",
  },
  hintText: {
    marginTop: 2,
    fontSize: 14,
    fontWeight: "700",
    color: "#5B4817",
    lineHeight: 20,
  },
  successCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 16,
    borderRadius: 20,
    backgroundColor: "#E4F6E2",
    borderWidth: 1,
    borderColor: "#A5DCA0",
  },
  successIcon: {
    fontSize: 28,
  },
  successCopy: {
    flex: 1,
  },
  successTitle: {
    fontSize: 16,
    fontWeight: "900",
    color: "#1B5E20",
  },
  successSub: {
    marginTop: 2,
    fontSize: 13,
    fontWeight: "700",
    color: "#2E7D32",
  },
});
