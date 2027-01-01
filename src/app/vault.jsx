import VaultPasswordHelper from "../components/VaultPasswordHelper";
import { useEffect, useMemo, useState } from "react";
import { AppState, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { router } from "expo-router";
import { openVault, search, upsert } from "../services/vault";
import { createVaultSession } from "../services/vaultSession";

async function authenticate() {
  if (Platform.OS === "web") return false;
  const { authenticateAsync } = await import("expo-local-authentication");
  const result = await authenticateAsync({
    promptMessage: "Unlock CyberGuard vault",
    biometricsSecurityLevel: "strong",
    disableDeviceFallback: false,
  });
  return result.success === true;
}

export default function VaultScreen() {
  const [state, publish] = useState({ locked: true });
  const [query, setQuery] = useState("");
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({ title: "", username: "", password: "", notes: "" });
  const [visible, setVisible] = useState(false);
  const [invalid, setInvalid] = useState(false);

  const session = useMemo(() => createVaultSession({
    authenticate,
    open: openVault,
    publish,
    foreground: () => AppState.currentState === "active",
  }), []);

  useEffect(() => {
    const subscription = AppState.addEventListener("change", (status) => {
      if (status !== "active") session.obscure();
    });
    return () => {
      subscription.remove();
      session.lock();
    };
  }, [session]);

  if (Platform.OS === "web") {
    return (
      <View style={styles.locked}>
        <Text style={styles.title}>Coffre-fort mobile</Text>
        <Text style={styles.copy}>
          Le coffre-fort chiffré utilise SQLite et les protections natives. Testez cette fonctionnalité sur Android ou iOS.
        </Text>
        <Pressable style={styles.secondary} onPress={() => router.back()}>
          <Text>Retour</Text>
        </Pressable>
      </View>
    );
  }

  async function submit() {
    if (!form.title.trim() || !form.password) {
      setInvalid(true);
      return;
    }
    if (await state.save(upsert(state.entries, editing?.id, form))) {
      setEditing(null);
      setForm({ title: "", username: "", password: "", notes: "" });
    }
  }

  async function remove(entry) {
    await state.save(state.entries.filter((item) => item.id !== entry.id));
  }

  if (state.locked) {
    return (
      <View style={styles.locked}>
        <Text style={styles.title}>Vault locked</Text>
        <Text style={styles.copy}>
          Use your device lock to open this vault. It locks after 1 minute of inactivity or when the app is backgrounded.
        </Text>
        {state.error ? <Text style={styles.error}>{state.error}</Text> : null}
        <Pressable style={styles.primary} disabled={state.busy} onPress={() => void session.unlock()}>
          <Text style={styles.primaryText}>{state.busy ? "Unlocking…" : "Unlock vault"}</Text>
        </Pressable>
        <Pressable style={styles.secondary} onPress={() => router.back()}>
          <Text>Retour</Text>
        </Pressable>
      </View>
    );
  }

  const results = search(state.entries, query);

  return (
    <ScrollView
      style={styles.page}
      contentContainerStyle={styles.content}
      onTouchStart={() => state.touch()}
      onTouchMove={() => state.touch()}
    >
      <Text style={styles.title}>Saved logins</Text>
      <Text style={styles.label}>{results.length} of {state.entries.length} logins</Text>

      {editing ? (
        <View style={styles.card}>
          <Text style={styles.subtitle}>{editing.id ? "Edit login" : "New login"}</Text>
          <TextInput style={styles.input} placeholder="Title *" value={form.title}
            editable={!state.busy} onChangeText={(title) => setForm({ ...form, title })} />
          <TextInput style={styles.input} placeholder="Username or email" value={form.username}
            editable={!state.busy} onChangeText={(username) => setForm({ ...form, username })} />
          <TextInput style={styles.input} placeholder="Password *" value={form.password}
            editable={!state.busy} secureTextEntry={!visible}
            onChangeText={(password) => setForm({ ...form, password })} />
          <Pressable style={styles.secondary} onPress={() => setVisible(!visible)}>
            <Text>{visible ? "Hide password" : "Show password"}</Text>
          </Pressable>
          <VaultPasswordHelper
            key={editing.id ?? "new"}
            password={form.password}
            disabled={state.busy}
            onChangePassword={(password) => setForm((draft) => ({ ...draft, password }))}
          />
          <TextInput style={styles.input} placeholder="Notes" value={form.notes}
            editable={!state.busy} multiline onChangeText={(notes) => setForm({ ...form, notes })} />
          {invalid ? <Text style={styles.error}>A title and password are required.</Text> : null}
          {state.error ? <Text style={styles.error}>{state.error}</Text> : null}
          <Pressable style={styles.primary} disabled={state.busy} onPress={() => void submit()}>
            <Text style={styles.primaryText}>{state.busy ? "Saving…" : "Save login"}</Text>
          </Pressable>
          <Pressable style={styles.secondary} disabled={state.busy} onPress={() => setEditing(null)}>
            <Text>Cancel</Text>
          </Pressable>
        </View>
      ) : (
        <Pressable style={styles.primary} onPress={() => {
          setInvalid(false);
          setEditing({});
          setForm({ title: "", username: "", password: "", notes: "" });
        }}>
          <Text style={styles.primaryText}>Add login</Text>
        </Pressable>
      )}

      <TextInput style={styles.input} placeholder="Search by title or username"
        value={query} onChangeText={setQuery} />
      {results.map((entry) => (
        <View key={entry.id} style={styles.card}>
          <Text style={styles.subtitle}>{entry.title}</Text>
          <Text>{entry.username || "—"}</Text>
          <Pressable style={styles.secondary} onPress={() => {
            setInvalid(false);
            setEditing(entry);
            setForm({ title: entry.title, username: entry.username, password: entry.password, notes: entry.notes });
          }}>
            <Text>Edit login</Text>
          </Pressable>
          <Pressable style={styles.danger} disabled={state.busy} onPress={() => void remove(entry)}>
            <Text style={styles.dangerText}>Delete login</Text>
          </Pressable>
        </View>
      ))}

      <Pressable style={styles.secondary} onPress={session.lock}>
        <Text>Lock vault</Text>
      </Pressable>
      <Pressable style={styles.secondary} onPress={() => router.back()}>
        <Text>Retour</Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: "#F4F7FB" },
  content: { padding: 22, gap: 12, paddingBottom: 40 },
  locked: { flex: 1, justifyContent: "center", padding: 24, gap: 14, backgroundColor: "#F4F7FB" },
  title: { fontSize: 28, fontWeight: "800", color: "#112B46" },
  subtitle: { fontSize: 18, fontWeight: "700", color: "#112B46" },
  label: { color: "#41617A", fontWeight: "700" },
  copy: { color: "#334D65", lineHeight: 22 },
  card: { backgroundColor: "white", borderRadius: 12, borderWidth: 1, borderColor: "#BDD0DD", padding: 14, gap: 10 },
  input: { backgroundColor: "white", borderWidth: 1, borderColor: "#BDD0DD", borderRadius: 10, padding: 12 },
  primary: { backgroundColor: "#00695F", borderRadius: 10, padding: 14, alignItems: "center" },
  primaryText: { color: "white", fontWeight: "700" },
  secondary: { backgroundColor: "#DBEFEC", borderRadius: 10, padding: 12, alignItems: "center" },
  danger: { backgroundColor: "#A3293B", borderRadius: 10, padding: 12, alignItems: "center" },
  dangerText: { color: "white", fontWeight: "700" },
  error: { color: "#A3293B", fontWeight: "600" },
});
