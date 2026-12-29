import { useMemo, useState } from 'react';
import {
  FlatList,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { OTHER_OPTION_ID, OTHER_OPTION_LABEL } from '@/constants/catalog';
import { colors } from '@/constants/theme';

export interface PickerOption {
  id: string;
  label: string;
  hint?: string;
}

export function CascadePicker({
  label,
  valueLabel,
  placeholder,
  options,
  disabled,
  error,
  onSelect,
  onFreeText,
}: {
  label: string;
  valueLabel?: string;
  placeholder: string;
  options: PickerOption[];
  disabled?: boolean;
  error?: string;
  onSelect: (option: PickerOption) => void;
  onFreeText: (value: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [freeMode, setFreeMode] = useState(false);
  const [freeValue, setFreeValue] = useState('');

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    const list = needle
      ? options.filter((item) => item.label.toLowerCase().includes(needle) || item.hint?.toLowerCase().includes(needle))
      : options;
    return [...list, { id: OTHER_OPTION_ID, label: OTHER_OPTION_LABEL }];
  }, [options, query]);

  function close() {
    setOpen(false);
    setQuery('');
    setFreeMode(false);
    setFreeValue('');
  }

  return (
    <View style={styles.wrap}>
      <Text style={styles.label}>{label}</Text>
      <Pressable
        disabled={disabled}
        onPress={() => setOpen(true)}
        style={[styles.trigger, disabled && styles.triggerOff, error ? styles.triggerError : null]}
      >
        <Text style={[styles.triggerText, !valueLabel && styles.placeholder]}>{valueLabel || placeholder}</Text>
        <Text style={styles.chevron}>▾</Text>
      </Pressable>
      {error ? <Text style={styles.error}>{error}</Text> : null}

      <Modal visible={open} animationType="slide" transparent onRequestClose={close}>
        <View style={styles.backdrop}>
          <View style={styles.sheet}>
            <View style={styles.handle} />
            <Text style={styles.sheetTitle}>{label}</Text>
            {freeMode ? (
              <View style={styles.freeBox}>
                <TextInput
                  autoFocus
                  value={freeValue}
                  onChangeText={setFreeValue}
                  placeholder="Saisie libre"
                  placeholderTextColor="#8A8175"
                  style={styles.search}
                />
                <Pressable
                  style={styles.confirm}
                  onPress={() => {
                    const trimmed = freeValue.trim();
                    if (!trimmed) return;
                    onFreeText(trimmed);
                    close();
                  }}
                >
                  <Text style={styles.confirmLabel}>Valider</Text>
                </Pressable>
              </View>
            ) : (
              <>
                <TextInput
                  value={query}
                  onChangeText={setQuery}
                  placeholder="Rechercher"
                  placeholderTextColor="#8A8175"
                  style={styles.search}
                />
                <FlatList
                  data={filtered}
                  keyExtractor={(item) => item.id}
                  keyboardShouldPersistTaps="handled"
                  renderItem={({ item }) => (
                    <Pressable
                      style={styles.row}
                      onPress={() => {
                        if (item.id === OTHER_OPTION_ID) {
                          setFreeMode(true);
                          return;
                        }
                        onSelect(item);
                        close();
                      }}
                    >
                      <Text style={[styles.rowLabel, item.id === OTHER_OPTION_ID && styles.other]}>{item.label}</Text>
                      {item.hint ? <Text style={styles.hint}>{item.hint}</Text> : null}
                    </Pressable>
                  )}
                />
              </>
            )}
            <Pressable onPress={close} style={styles.close}>
              <Text style={styles.closeLabel}>Fermer</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 6 },
  label: { color: '#3F3A33', fontSize: 13, fontWeight: '600' },
  trigger: {
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 14,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  triggerOff: { opacity: 0.45 },
  triggerError: { borderColor: colors.danger },
  triggerText: { color: colors.ink, fontSize: 16, flex: 1 },
  placeholder: { color: '#8A8175' },
  chevron: { color: colors.muted, fontSize: 16 },
  error: { color: colors.danger, fontSize: 12 },
  backdrop: { flex: 1, backgroundColor: 'rgba(28,25,21,0.45)', justifyContent: 'flex-end' },
  sheet: {
    maxHeight: '82%',
    backgroundColor: colors.bg,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 16,
    gap: 10,
  },
  handle: {
    alignSelf: 'center',
    width: 42,
    height: 4,
    borderRadius: 99,
    backgroundColor: colors.line,
  },
  sheetTitle: { color: colors.ink, fontSize: 18, fontWeight: '700' },
  search: {
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 16,
    color: colors.ink,
  },
  row: {
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: colors.line,
  },
  rowLabel: { color: colors.ink, fontSize: 16, fontWeight: '600' },
  other: { color: colors.accent },
  hint: { color: colors.muted, fontSize: 12, marginTop: 2 },
  close: { alignItems: 'center', paddingVertical: 10 },
  closeLabel: { color: colors.muted, fontWeight: '700' },
  freeBox: { gap: 10 },
  confirm: {
    backgroundColor: colors.accent,
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
  },
  confirmLabel: { color: colors.headerText, fontWeight: '700' },
});
