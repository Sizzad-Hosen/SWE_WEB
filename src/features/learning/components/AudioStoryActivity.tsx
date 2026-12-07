import React, { useEffect, useState } from "react";
import { View, Text, Pressable, StyleSheet } from "../../../web/dom";
import * as Speech from "../../../web/speech";

type Props = {
  activity: {
    payload: {
      title: string;
      text: string;
      audio?: string;
    };
  };
  onComplete?: () => void;
};

export default function AudioStoryActivity({ activity, onComplete }: Props) {
  const data = activity.payload;
  const [playing, setPlaying] = useState(false);
  const [listened, setListened] = useState(false);

  useEffect(() => {
    return () => {
      void Speech.stop();
    };
  }, []);

  function playAudio() {
    void Speech.stop();
    setPlaying(true);
    const hasBangla = /[\u0980-\u09FF]/.test(data.text);
    Speech.speak(data.text, {
      language: hasBangla ? "bn-BD" : "en-US",
      rate: hasBangla ? 0.78 : 0.88,
      pitch: 1.05,
      onDone: () => {
        setPlaying(false);
        setListened(true);
        onComplete?.();
      },
      onStopped: () => setPlaying(false),
      onError: () => {
        setPlaying(false);
        setListened(true);
        onComplete?.();
      },
    });
  }

  return (
    <View style={styles.container}>
      <View style={styles.iconCircle}>
        <Text style={styles.emoji}>{playing ? "🔊" : "🎧"}</Text>
      </View>

      <Text style={styles.title}>{data.title}</Text>

      <View style={styles.textCard}>
        <Text style={styles.text}>{data.text}</Text>
      </View>

      <Pressable
        style={[styles.button, listened && styles.buttonDone]}
        onPress={playAudio}
      >
        <Text style={styles.buttonText}>
          {playing ? "শুনছি..." : listened ? "✓ আবার শুনি" : "শুনুন 🔊"}
        </Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 20,
    alignItems: "center",
    gap: 16,
  },
  iconCircle: {
    width: 88,
    height: 88,
    borderRadius: 44,
    backgroundColor: "#FFF3BF",
    alignItems: "center",
    justifyContent: "center",
  },
  emoji: {
    fontSize: 44,
  },
  title: {
    fontSize: 22,
    fontWeight: "900",
    color: "#211D26",
    textAlign: "center",
  },
  textCard: {
    width: "100%",
    padding: 18,
    borderRadius: 20,
    backgroundColor: "#FAF8FD",
    borderWidth: 1,
    borderColor: "#E5DFEE",
  },
  text: {
    fontSize: 19,
    fontWeight: "700",
    textAlign: "center",
    lineHeight: 30,
    color: "#2E2836",
  },
  button: {
    backgroundColor: "#FFAA1F",
    paddingHorizontal: 28,
    paddingVertical: 14,
    borderRadius: 20,
  },
  buttonDone: {
    backgroundColor: "#54B948",
  },
  buttonText: {
    fontSize: 17,
    fontWeight: "900",
    color: "#FFFFFF",
  },
});
