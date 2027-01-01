import React, { useRef, useState, useLayoutEffect } from 'react';
import { Button, Text, View } from 'react-native';
import { generatePassword } from '../services/passwordTools';
import { StrengthMeter } from './StrengthMeter';

// Mount inside the unlocked edit form. The form owns its draft and save action.
export default function VaultPasswordHelper({ password, onChangePassword, disabled = false }) {
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const pending = useRef(null);
  useLayoutEffect(() => () => {
    pending.current?.abort();
  }, [password, disabled]);

  async function generate() {
    if (busy || disabled) return;
    const request = new AbortController();
    pending.current = request;
    setError('');
    setBusy(true);
    try {
      const result = await generatePassword();
      if (!request.signal.aborted) onChangePassword(result);
    } catch {
      if (!request.signal.aborted) setError('Génération indisponible.');
    } finally {
      pending.current = null;
      setBusy(false);
    }
  }
  return (
    <View>
      <StrengthMeter password={password} />
      <Button title="Générer un nouveau mot de passe" disabled={busy || disabled} onPress={generate} />
      {!!error && <Text accessibilityRole="alert">{error}</Text>}
    </View>
  );
}
