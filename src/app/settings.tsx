import { useEffect, useState } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { router } from "expo-router";
import { Pressable, StyleSheet, Text, View } from "react-native";
import {
  DEFAULT_INACTIVITY_DELAY_MS,
  INACTIVITY_DELAY_KEY,
} from "../integrations/inactivityPolicy";
import { appThemeProvider, type AppTheme } from "../integrations/themeProvider";
import { useAuth } from "../auth/AuthContext";

const delays = [
  { label: "1 minute", value: 60 * 1000 },
  { label: "5 minutes", value: DEFAULT_INACTIVITY_DELAY_MS },
  { label: "15 minutes", value: 15 * 60 * 1000 },
];

export default function SettingsScreen() {
  const { setInactivityDelayMs } = useAuth();
  const [theme, setTheme] = useState<AppTheme>(appThemeProvider.getTheme());
  const [delayMs, setDelayMs] = useState(DEFAULT_INACTIVITY_DELAY_MS);

  useEffect(() => {
    void AsyncStorage.getItem(INACTIVITY_DELAY_KEY).then((saved) => {
      if (saved) setDelayMs(Number(saved));
    });
  }, []);

  const changeTheme = (nextTheme: AppTheme) => {
    setTheme(nextTheme);
    appThemeProvider.setTheme(nextTheme);
  };

  const changeDelay = async (nextDelayMs: number) => {
    setDelayMs(nextDelayMs);
    await setInactivityDelayMs(nextDelayMs);
  };

  return (
    <View style={[styles.container, theme === "dark" && styles.dark]}>
      <Text style={styles.title}>Paramètres</Text>
      <Text style={styles.section}>Thème</Text>
      <View style={styles.row}>
        <Pressable style={styles.option} onPress={() => changeTheme("light")}>
          <Text>Clair</Text>
        </Pressable>
        <Pressable style={styles.option} onPress={() => changeTheme("dark")}>
          <Text>Sombre</Text>
        </Pressable>
      </View>
      <Text style={styles.section}>Verrouillage automatique</Text>
      {delays.map((delay) => (
        <Pressable
          key={delay.value}
          style={[styles.delay, delayMs === delay.value && styles.selected]}
          onPress={() => void changeDelay(delay.value)}
        >
          <Text>{delay.label}</Text>
        </Pressable>
      ))}
      <Pressable style={styles.back} onPress={() => router.back()}>
        <Text style={styles.backText}>Retour au dashboard</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 24, paddingTop: 60, gap: 12, backgroundColor: "#fff" },
  dark: { backgroundColor: "#111827" },
  title: { fontSize: 28, fontWeight: "700", marginBottom: 12 },
  section: { marginTop: 12, fontWeight: "700" },
  row: { flexDirection: "row", gap: 10 },
  option: { borderWidth: 1, borderColor: "#CBD5E1", borderRadius: 10, padding: 12 },
  delay: { borderWidth: 1, borderColor: "#CBD5E1", borderRadius: 10, padding: 12 },
  selected: { backgroundColor: "#DBEAFE", borderColor: "#155EEF" },
  back: { marginTop: 24, backgroundColor: "#155EEF", borderRadius: 10, padding: 15, alignItems: "center" },
  backText: { color: "#fff", fontWeight: "700" },
});
