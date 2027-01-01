import { router } from "expo-router";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useAuth } from "../auth/AuthContext";

export default function DashboardScreen() {
  const { user, logout, isPending } = useAuth();

  const signOut = async () => {
    await logout();
    router.replace("/login");
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Dashboard</Text>
      <Text>Bienvenue, {user?.name}</Text>
      <Pressable style={styles.button} onPress={() => router.push("/vault")}>
        <Text style={styles.buttonText}>Coffre-fort</Text>
      </Pressable>
      <Pressable style={styles.button} onPress={() => router.push("/tools")}>
        <Text style={styles.buttonText}>Outils de mots de passe</Text>
      </Pressable>
      <Pressable style={styles.button} onPress={() => router.push("/settings")} disabled={isPending}>
        <Text style={styles.buttonText}>Paramètres</Text>
      </Pressable>
      <Pressable style={[styles.button, styles.danger]} onPress={signOut} disabled={isPending}>
        <Text style={styles.buttonText}>Se déconnecter</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: "center", padding: 24, gap: 16 },
  title: { fontSize: 28, fontWeight: "700" },
  button: { backgroundColor: "#155EEF", borderRadius: 10, padding: 15, alignItems: "center" },
  danger: { backgroundColor: "#B91C1C" },
  buttonText: { color: "#fff", fontWeight: "700" },
});
