import React, { useCallback, useRef, useState } from 'react';
import { AppState, Pressable, ScrollView, StyleSheet, Switch, Text, TextInput, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as Clipboard from 'expo-clipboard';
import { StrengthMeter } from '../components/StrengthMeter';
import { DEFAULT_OPTIONS, generatePassword, checkBreach } from '../services/passwordTools';

const toggles = [
  ['uppercase', 'Majuscules'], ['lowercase', 'Minuscules'],
  ['digits', 'Chiffres'], ['symbols', 'Symboles'],
  ['excludeSimilar', 'Écarter les caractères ambigus'],
];

function Action({ title, onPress, disabled, primary = false }) {
  return (
    <Pressable accessibilityRole="button" accessibilityState={{ disabled: !!disabled }}
      disabled={disabled} onPress={onPress}
      style={({ pressed }) => [s.button, primary && s.primary, (pressed || disabled) && s.faded]}>
      <Text style={[s.action, primary && s.white]}>{title}</Text>
    </Pressable>
  );
}

export function PasswordToolsScreen() {
  const [options, setOptions] = useState(DEFAULT_OPTIONS);
  const [length, setLength] = useState(String(DEFAULT_OPTIONS.length));
  const [password, setPassword] = useState('');
  const [shown, setShown] = useState(false);
  const [job, setJob] = useState('');
  const [notice, setNotice] = useState('');
  const [result, setResult] = useState(null);
  const active = useRef(null);

  // A stale lookup must never attach its verdict to the next password.
  const reset = useCallback((value = '') => {
    active.current?.abort();
    active.current = null;
    setJob('');
    setPassword(value);
    setShown(false);
    setNotice('');
    setResult(null);
  }, []);

  useFocusEffect(useCallback(() => {
    const subscription = AppState.addEventListener('change', state => {
      if (state !== 'active') reset();
    });
    return () => {
      subscription.remove();
      reset();
    };
  }, [reset]));

  async function run(task) {
    if (active.current) return;
    const token = new AbortController();
    active.current = token;
    setJob(task);
    setNotice('');
    if (task !== 'copy') setResult(null);
    try {
      if (task === 'generate') {
        const value = await generatePassword({ ...options, length: Number(length) });
        if (!token.signal.aborted) reset(value);
      } else if (task === 'check') {
        const data = await checkBreach(password, { signal: token.signal });
        if (!token.signal.aborted) setResult(data);
      } else {
        const copied = await Clipboard.setStringAsync(password);
        if (!token.signal.aborted) setNotice(copied === false ? 'Copie impossible.' : 'Copié dans le presse-papiers.');
      }
    } catch (err) {
      if (!token.signal.aborted) {
        setNotice(task === 'check' ? 'Vérification indisponible. Résultat inconnu.'
          : err instanceof RangeError ? err.message : 'Opération impossible. Réessayez.');
      }
    } finally {
      if (active.current === token) {
        active.current = null;
        setJob('');
      }
    }
  }

  return (
    <SafeAreaView style={s.screen}>
      <ScrollView style={s.screen} contentContainerStyle={s.body}
        keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets>
        <Pressable accessibilityRole="button" onPress={() => router.canGoBack() ? router.back() : router.replace('/dashboard')} style={s.back}>
          <Text style={s.kicker}>‹  TABLEAU DE BORD</Text>
        </Pressable>
        <Text style={s.heading}>Mots de passe</Text>
        <View style={s.card}>
          <Text style={s.title}>Créer un mot de passe</Text>
          <View style={s.row}>
            <Text style={s.text}>Longueur (8 à 64)</Text>
            <TextInput style={[s.input, s.length]} keyboardType="number-pad"
              value={length} onChangeText={setLength} maxLength={2} editable={!job}
              accessibilityLabel="Longueur du mot de passe" />
          </View>
          {toggles.map(([key, title]) => (
            <View key={key} style={s.row}>
              <Text style={s.text}>{title}</Text>
              <Switch accessibilityLabel={title} value={options[key]} disabled={!!job}
                trackColor={{ true: '#008577', false: '#B5C6CE' }}
                onValueChange={value => setOptions(prev => ({ ...prev, [key]: value }))} />
            </View>
          ))}
          <Action title={job === 'generate' ? 'Génération…' : 'Générer'} primary
            onPress={() => run('generate')} disabled={!!job} />
        </View>
        <View style={s.card}>
          <Text style={s.title}>Évaluer un mot de passe</Text>
          <TextInput style={s.input} value={password} autoCapitalize="none" autoCorrect={false}
            autoComplete="off" importantForAutofill="no" secureTextEntry={!shown}
            accessibilityLabel="Mot de passe" placeholder="Saisir ou générer"
            placeholderTextColor="#647587" onChangeText={value => {
              const wasShown = shown;
              reset(value);
              setShown(wasShown);
            }} />
          <View style={s.actions}>
            <Action title={shown ? 'Masquer' : 'Afficher'} onPress={() => setShown(!shown)} disabled={!password} />
            <Action title="Copier" disabled={!password || !!job} onPress={() => run('copy')} />
            <Action title="Effacer" onPress={() => reset()} disabled={!password && !job} />
          </View>
          <StrengthMeter password={password} />
          <Text style={s.note}>La copie peut rester dans le presse-papiers du téléphone après avoir quitté cet écran.</Text>
          <Text style={s.title}>Fuites de données</Text>
          <Text style={s.note}>Sur demande, seuls les 5 premiers caractères de l’empreinte sont envoyés à Pwned Passwords. La comparaison se fait ici.</Text>
          <Action primary title={job === 'check' ? 'Vérification…' : 'Vérifier les fuites'}
            onPress={() => run('check')} disabled={!password || !!job} />
          {result && <Text accessibilityLiveRegion="polite" style={result.breached ? s.warning : s.text}>
            {result.breached ? 'Présent dans les fuites (' + result.count + ' occurrences). Remplacez-le.'
              : 'Aucune correspondance connue. La sécurité du mot de passe reste à évaluer.'}
          </Text>}
          {!!notice && <Text accessibilityLiveRegion="polite" style={s.text}>{notice}</Text>}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#EDF3F7' },
  body: { padding: 18, paddingBottom: 44, gap: 14, maxWidth: 640, width: '100%', alignSelf: 'center' },
  back: { alignSelf: 'flex-start', minHeight: 44, justifyContent: 'center' },
  kicker: { color: '#036A62', fontWeight: '800', fontSize: 12, letterSpacing: 1.5 },
  heading: { color: '#102F45', fontSize: 30, fontWeight: '800' },
  card: { backgroundColor: '#FFFFFF', borderRadius: 18, padding: 16, gap: 10 },
  title: { fontSize: 18, fontWeight: '700', color: '#123751', marginVertical: 4 },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', minHeight: 36 },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  text: { color: '#244158', fontSize: 15, flexShrink: 1 },
  note: { color: '#4D6074', lineHeight: 20 },
  warning: { color: '#AC243F', fontWeight: '600' },
  input: { borderColor: '#A8BEC9', borderWidth: 1, borderRadius: 10, padding: 12, fontSize: 17, color: '#132F47' },
  length: { width: 68, textAlign: 'center' },
  button: { backgroundColor: '#E5F1F2', paddingHorizontal: 12, paddingVertical: 13, borderRadius: 10, alignItems: 'center', minHeight: 46 },
  action: { fontSize: 14, fontWeight: '700', color: '#145055' },
  primary: { backgroundColor: '#00665E' },
  white: { color: '#FFFFFF' },
  faded: { opacity: 0.55 },
});
export default PasswordToolsScreen;
