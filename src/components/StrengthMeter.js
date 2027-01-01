import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { scorePassword } from '../services/passwordTools';

const colors = ['#BE3648', '#C34C1B', '#A46403', '#007D78', '#106349'];

export function StrengthMeter({ password = '' }) {
  const { score, label, feedback } = scorePassword(password);
  const caption = password ? label + '  ·  ' + score + '/4' : 'Estimation locale';
  return (
    <View>
      <View style={styles.row}>
        {colors.map((color, index) => (
          <View key={color} style={[styles.bar, {
            backgroundColor: password && index <= score ? colors[score] : '#DDE6EC',
          }]} />
        ))}
      </View>
      <Text accessibilityLiveRegion="polite" style={styles.label}>{caption}</Text>
      {!!password && feedback.map(item => <Text key={item} style={styles.tip}>{item}</Text>)}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 5, marginVertical: 8 },
  bar: { flex: 1, height: 6, borderRadius: 3 },
  label: { fontWeight: '700', color: '#17334A' },
  tip: { marginTop: 4, color: '#4D6074' },
});
export default StrengthMeter;
