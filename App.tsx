import React, { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  AlertHost,
  Animated,
  Image,
  StyleSheet,
  Text,
  View,
} from "./src/web/dom";
import { StatusBar } from "./src/web/status-bar";

import RootNavigator from "./src/navigation/RootNavigator";
import { useAppLayout } from "./src/theme/layout";
import { AuthProvider } from "./src/contexts/AuthContext";
import { LanguageProvider, useLanguage } from "./src/i18n/LanguageContext";
import { LanguageToggle } from "./src/components/LanguageToggle";
import { useGamificationStore } from "./src/features/gamification/store/gamificationStore";
import { useStudentStore } from "./src/features/student/store/studentStore";
import { useLessonSessionStore } from "./src/features/learning/store/lessonSessionStore";

function AppContent() {
  const [ready, setReady] = useState(false);
  const { isPhone, isCompact } = useAppLayout();
  const { t } = useLanguage();
  const logoSize = isCompact ? 168 : isPhone ? 196 : 240;

  const logoScale = useRef(new Animated.Value(0.9)).current;
  const logoOpacity = useRef(new Animated.Value(0)).current;

  const loadProgress = useGamificationStore(
    (state) => state.loadLocalProgress,
  );
  const loadStudent = useStudentStore(
    (state) => state.loadStudent,
  );
  const loadLessonSessions = useLessonSessionStore(
    (state) => state.loadSessions,
  );

  useEffect(() => {
    Animated.parallel([
      Animated.timing(logoOpacity, {
        toValue: 1,
        duration: 450,
        useNativeDriver: true,
      }),
      Animated.spring(logoScale, {
        toValue: 1,
        friction: 6,
        tension: 55,
        useNativeDriver: true,
      }),
    ]).start();
  }, [logoOpacity, logoScale]);

  useEffect(() => {
    let active = true;

    Promise.all([
      loadProgress(),
      loadStudent(),
      loadLessonSessions(),
    ])
      .catch((error) => {
        console.warn("Local restore failed", error);
      })
      .finally(() => {
        if (active) {
          setReady(true);
        }
      });

    return () => {
      active = false;
    };
  }, [
    loadLessonSessions,
    loadProgress,
    loadStudent,
  ]);

  if (!ready) {
    return (
      <View style={styles.loading}>
        <StatusBar style="dark" />

        <View style={styles.starRow}>
          <Text style={styles.star}>★</Text>
          <Text style={styles.smallStar}>★</Text>
          <Text style={styles.star}>★</Text>
        </View>

        <Animated.View
          style={[
            styles.logoCard,
            {
              width: logoSize,
              height: logoSize,
              borderRadius: Math.round(logoSize * 0.2),
              opacity: logoOpacity,
              transform: [{ scale: logoScale }],
            },
          ]}
        >
          <Image
            source="/splash-icon.png"
            style={[styles.logo, { width: logoSize - 30, height: logoSize - 30 }]}
            resizeMode="contain"
          />
        </Animated.View>

        <Text style={styles.title}>NCTB Kids</Text>
        <Text style={styles.subtitle}>
          {t("tagline")}
        </Text>

        <View style={styles.loadingRow}>
          <ActivityIndicator
            size="small"
            color="#4F46E5"
          />
          <Text style={styles.loadingText}>
            {t("loadingWorld")}
          </Text>
        </View>

        <View style={styles.dotRow}>
          <View style={[styles.dot, styles.blueDot]} />
          <View style={[styles.dot, styles.yellowDot]} />
          <View style={[styles.dot, styles.pinkDot]} />
        </View>
      </View>
    );
  }

  return (
    <>
      <StatusBar style="dark" />
      <RootNavigator />
    </>
  );
}

export default function App() {
  return (
    <LanguageProvider>
      <AuthProvider>
        <AppContent />
        <View className="nctb-lang-float">
          <LanguageToggle />
        </View>
        <AlertHost />
      </AuthProvider>
    </LanguageProvider>
  );
}

const styles = StyleSheet.create({
  loading: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 28,
    backgroundColor: "transparent",
  },
  starRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    marginBottom: 10,
  },
  star: {
    fontSize: 24,
    color: "#FFBF1A",
  },
  smallStar: {
    fontSize: 16,
    color: "#F65B9A",
  },
  logoCard: {
    width: 240,
    height: 240,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 48,
    backgroundColor: "#FFFFFF",
    shadowColor: "#5B4A7A",
    shadowOffset: {
      width: 0,
      height: 10,
    },
    shadowOpacity: 0.14,
    shadowRadius: 22,
    elevation: 8,
  },
  logo: {
    width: 210,
    height: 210,
  },
  title: {
    marginTop: 24,
    fontSize: 34,
    fontWeight: "900",
    letterSpacing: 0.3,
    color: "#16182F",
  },
  subtitle: {
    marginTop: 7,
    fontSize: 17,
    lineHeight: 24,
    fontWeight: "800",
    color: "#4F46E5",
    textAlign: "center",
  },
  loadingRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginTop: 30,
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderRadius: 22,
    backgroundColor: "#EEF0FF",
  },
  loadingText: {
    fontSize: 14,
    fontWeight: "800",
    color: "#3730A3",
  },
  dotRow: {
    flexDirection: "row",
    gap: 8,
    marginTop: 20,
  },
  dot: {
    width: 9,
    height: 9,
    borderRadius: 5,
  },
  blueDot: {
    backgroundColor: "#4F46E5",
  },
  yellowDot: {
    backgroundColor: "#F97316",
  },
  pinkDot: {
    backgroundColor: "#2563EB",
  },
});
