import { AccessibleText as Text } from './AccessibleText';
import React, { useState } from 'react';
import { Pressable, StyleSheet, View  } from 'react-native';
import DateTimePickerModal from 'react-native-modal-datetime-picker';
import { colors } from '../theme/palette';
import { isAdultBirthDate, latestAdultBirthDate, localDateString } from '../utils/validation';

interface AdultBirthDateFieldProps {
  label?: string;
  value: string;
  onChange: (value: string) => void;
}

export function AdultBirthDateField({
  label = 'Data de nascimento *',
  value,
  onChange,
}: AdultBirthDateFieldProps) {
  const [pickerVisible, setPickerVisible] = useState(false);
  const maximumDate = latestAdultBirthDate();
  const pickerDate = value ? new Date(`${value}T12:00:00`) : maximumDate;
  const displayedDate = value ? value.split('-').reverse().join('/') : 'Selecionar data';

  const confirmDate = (date: Date) => {
    setPickerVisible(false);
    const birthDate = localDateString(date);
    if (!isAdultBirthDate(birthDate)) return;
    onChange(birthDate);
  };

  return (
    <View style={styles.container}>
      <Text style={styles.label}>{label}</Text>
      <Pressable
        onPress={() => setPickerVisible(true)}
        style={styles.button}
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${displayedDate}`}
      >
        <Text style={[styles.buttonText, !value && styles.placeholder]}>{displayedDate}</Text>
      </Pressable>
      <Text style={styles.hint}>É necessário ter 18 anos ou mais para criar uma conta.</Text>
      <DateTimePickerModal
        isVisible={pickerVisible}
        mode="date"
        date={pickerDate}
        maximumDate={maximumDate}
        locale="pt-BR"
        confirmTextIOS="Confirmar"
        cancelTextIOS="Cancelar"
        onConfirm={confirmDate}
        onCancel={() => setPickerVisible(false)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: 6 },
  label: { color: colors.ink, fontSize: 14, fontWeight: '700' },
  button: {
    minHeight: 48,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: 8,
    backgroundColor: colors.paperLight,
    justifyContent: 'center',
    paddingHorizontal: 14,
  },
  buttonText: { color: colors.ink, fontSize: 16 },
  placeholder: { color: colors.inkSoft },
  hint: { color: colors.inkSoft, fontSize: 12 },
});
