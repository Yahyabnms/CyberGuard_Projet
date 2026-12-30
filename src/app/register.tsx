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
import {
  validateEmail,
  validatePassword,
  validatePasswordConfirmation,
} from "../auth/authValidation";

export default function RegisterScreen() {
  const { register, isPending, error, clearError } = useAuth();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [fieldError, setFieldError] = useState<string | null>(null);

  const submit = async () => {
    clearError();
    if (!name.trim()) {
      setFieldError("Le nom est obligatoire.");
      return;
    }
    const validation =
      validateEmail(email) ||
      validatePassword(password) ||
      validatePasswordConfirmation(password, confirmPassword);
    if (validation) {
      setFieldError(validation);
      return;
    }
    setFieldError(null);
    await register({ name, email, password, confirmPassword }).catch(() => undefined);
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Créer un compte</Text>
      <TextInput style={styles.input} placeholder="Nom" value={name} onChangeText={setName} editable={!isPending} />
      <TextInput style={styles.input} placeholder="Adresse e-mail" value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" editable={!isPending} />
      <TextInput style={styles.input} placeholder="Mot de passe" value={password} onChangeText={setPassword} secureTextEntry editable={!isPending} />
      <TextInput style={styles.input} placeholder="Confirmer le mot de passe" value={confirmPassword} onChangeText={setConfirmPassword} secureTextEntry editable={!isPending} />
      {(fieldError || error) ? <Text style={styles.error}>{fieldError || error}</Text> : null}
      <Pressable style={[styles.button, isPending && styles.disabled]} onPress={submit} disabled={isPending}>
        {isPending ? <ActivityIndicator color="#fff" /> : <Text style={styles.buttonText}>S’inscrire</Text>}
      </Pressable>
      <Link href="/login" style={styles.link}>J’ai déjà un compte</Link>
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
