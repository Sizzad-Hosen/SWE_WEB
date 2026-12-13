import React from "react";
import { Pressable, StyleSheet, Text, View } from "../web/dom";
import { useLanguage } from "../i18n/LanguageContext";
import type { AppLanguage } from "../i18n/translations";

export function LanguageToggle() {
  const { language, setLanguage } = useLanguage();

  const renderOption = (code: AppLanguage, label: string) => {
    const selected = language === code;
    return (
      <Pressable
        key={code}
        accessibilityRole="button"
        accessibilityLabel={code === "bn" ? "Bangla" : "English"}
        accessibilityState={{ selected }}
        onPress={() => setLanguage(code)}
        style={({ hovered, pressed }) => [
          styles.option,
          selected && styles.optionActive,
          hovered && !selected && styles.optionHover,
          pressed && styles.pressed,
        ]}
      >
        <Text style={[styles.label, selected && styles.labelActive]}>
          {label}
        </Text>
      </Pressable>
    );
  };

  return (
    <View style={styles.wrap} className="nctb-lang-toggle">
      {renderOption("bn", "Ban")}
      {renderOption("en", "Eng")}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flexDirection: "row",
    alignItems: "center",
    padding: 3,
    borderRadius: 999,
    backgroundColor: "rgba(255,255,255,0.92)",
    borderWidth: 1,
    borderColor: "rgba(79,70,229,0.18)",
    boxShadow: "0 10px 24px rgba(22, 24, 47, 0.12)",
  },
  option: {
    minWidth: 42,
    height: 30,
    paddingHorizontal: 10,
    borderRadius: 999,
    alignItems: "center",
    justifyContent: "center",
  },
  optionActive: {
    backgroundColor: "#4F46E5",
  },
  optionHover: {
    backgroundColor: "rgba(79,70,229,0.08)",
  },
  label: {
    fontSize: 12,
    fontWeight: "800",
    color: "#4B5170",
    letterSpacing: 0.3,
  },
  labelActive: {
    color: "#FFFFFF",
  },
  pressed: {
    transform: [{ scale: 0.97 }],
  },
});
