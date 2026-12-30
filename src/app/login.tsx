import { useState } from "react";
import { Link } from "expo-router";
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useAuth } from "../auth/AuthContext";
import { validateEmail } from "../auth/authValidation";

export default function LoginScreen() {
  const { login, isPending, error, clearError } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fieldError, setFieldError] = useState<string | null>(null);

  const submit = async () => {
    clearError();
    const emailError = validateEmail(email);
    if (emailError) {
      setFieldError(emailError);
      return;
    }
    if (!password) {
      setFieldError("Le mot de passe est obligatoire.");
      return;
    }
    setFieldError(null);
    await login({ email, password }).catch(() => undefined);
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Connexion CyberGuard</Text>
      <TextInput
        style={styles.input}
        placeholder="Adresse e-mail"
        value={email}
        onChangeText={setEmail}
        autoCapitalize="none"
        keyboardType="email-address"
        editable={!isPending}
      />
      <TextInput
        style={styles.input}
        placeholder="Mot de passe"
        value={password}
        onChangeText={setPassword}
        secureTextEntry
        editable={!isPending}
      />
      {(fieldError || error) ? (
        <Text style={styles.error}>{fieldError || error}</Text>
      ) : null}
      <Pressable
        style={[styles.button, isPending && styles.disabled]}
        onPress={submit}
        disabled={isPending}
      >
        {isPending ? (
          <ActivityIndicator color="#fff" />
        ) : (
          <Text style={styles.buttonText}>Se connecter</Text>
        )}
      </Pressable>
      <Link href="/register" style={styles.link}>
        Créer un compte
      </Link>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: "center", padding: 24, gap: 12 },
  title: { fontSize: 24, fontWeight: "700", marginBottom: 12 },
  input: { borderWidth: 1, borderColor: "#CBD5E1", borderRadius: 10, padding: 14 },
  error: { color: "#B91C1C" },
  button: { backgroundColor: "#155EEF", borderRadius: 10, padding: 15, alignItems: "center" },
  disabled: { opacity: 0.6 },
  buttonText: { color: "#fff", fontWeight: "700" },
  link: { color: "#155EEF", textAlign: "center", marginTop: 8 },
});
