import React from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { ALIGN_RTL, AppTheme, ROW_RTL } from '../theme';
import { CURRENCIES } from '../storage';

interface CurrencyModalProps {
  visible: boolean;
  theme: AppTheme;
  selected: string;
  onSelect: (symbol: string) => void;
  onClose: () => void;
}

export function CurrencyModal({
  visible,
  theme,
  selected,
  onSelect,
  onClose,
}: CurrencyModalProps) {
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose}>
        <Pressable
          style={[styles.sheet, { backgroundColor: theme.card, borderColor: theme.border }]}
          onPress={(e) => e.stopPropagation()}
        >
          <View style={[styles.handle, { backgroundColor: theme.border }]} />
          <View style={[styles.header, { flexDirection: ROW_RTL }]}>
            <Text style={[styles.title, { color: theme.text }]}>اختر العملة</Text>
            <Pressable onPress={onClose} hitSlop={10}>
              <Ionicons name="close-circle" size={26} color={theme.textMuted} />
            </Pressable>
          </View>

          <ScrollView style={styles.list} showsVerticalScrollIndicator={false}>
            {CURRENCIES.map((c) => {
              const active = c.symbol === selected;
              return (
                <Pressable
                  key={c.code}
                  onPress={() => {
                    onSelect(c.symbol);
                    onClose();
                  }}
                  style={[
                    styles.row,
                    {
                      flexDirection: ROW_RTL,
                      backgroundColor: active ? theme.primarySoft : 'transparent',
                      borderColor: active ? theme.primary : theme.border,
                    },
                  ]}
                >
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.label, { color: theme.text, textAlign: ALIGN_RTL }]}>
                      {c.label}
                    </Text>
                    <Text style={[styles.code, { color: theme.textMuted, textAlign: ALIGN_RTL }]}>
                      {c.code}
                    </Text>
                  </View>
                  <View style={[styles.badge, { backgroundColor: theme.cardMuted }]}>
                    <Text style={[styles.symbol, { color: theme.text }]}>{c.symbol}</Text>
                  </View>
                  {active && (
                    <Ionicons
                      name="checkmark-circle"
                      size={22}
                      color={theme.primary}
                      style={{ marginHorizontal: 4 }}
                    />
                  )}
                </Pressable>
              );
            })}
          </ScrollView>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'flex-end',
  },
  sheet: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderWidth: 1,
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 28,
    maxHeight: '72%',
  },
  handle: {
    width: 42,
    height: 4,
    borderRadius: 99,
    alignSelf: 'center',
    marginBottom: 14,
  },
  header: {
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
  },
  list: {
    gap: 8,
  },
  row: {
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 14,
    borderWidth: 1,
    marginBottom: 8,
    gap: 10,
  },
  label: {
    fontSize: 15,
    fontWeight: '600',
  },
  code: {
    fontSize: 12,
    marginTop: 1,
  },
  badge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  symbol: {
    fontSize: 13,
    fontWeight: '700',
  },
});
