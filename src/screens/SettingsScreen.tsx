import React from 'react';
import {
  Alert,
  Platform,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Switch,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Clipboard from 'expo-clipboard';
import { ALIGN_RTL, AppTheme, ROW_RTL } from '../theme';
import { PlannerState, ThemeMode } from '../types';
import { buildSummaryText, CURRENCIES, fixSumTo100 } from '../storage';

interface SettingsScreenProps {
  theme: AppTheme;
  state: PlannerState;
  onChange: (patch: Partial<PlannerState>) => void;
  onReset: () => void;
  onOpenCurrency: () => void;
  onToast: (msg: string) => void;
}

const THEME_MODES: Array<{ key: ThemeMode; label: string; icon: keyof typeof Ionicons.glyphMap }> = [
  { key: 'system', label: 'تلقائي', icon: 'phone-portrait-outline' },
  { key: 'light', label: 'فاتح', icon: 'sunny-outline' },
  { key: 'dark', label: 'داكن', icon: 'moon-outline' },
];

export function SettingsScreen({
  theme,
  state,
  onChange,
  onReset,
  onOpenCurrency,
  onToast,
}: SettingsScreenProps) {
  const currentCurrency = CURRENCIES.find((c) => c.symbol === state.currency);

  const confirmReset = () => {
    if (Platform.OS === 'web') {
      onReset();
      onToast('تمت إعادة ضبط البيانات');
      return;
    }
    Alert.alert(
      'إعادة ضبط البيانات',
      'هل تريد استعادة القيم والبنود الافتراضية؟ سيتم حذف تعديلاتك الحالية.',
      [
        { text: 'إلغاء', style: 'cancel' },
        {
          text: 'إعادة ضبط',
          style: 'destructive',
          onPress: () => {
            onReset();
            onToast('تمت إعادة ضبط البيانات');
          },
        },
      ]
    );
  };

  const handleCopy = async () => {
    await Clipboard.setStringAsync(buildSummaryText(state));
    onToast('تم نسخ ملخص خطتك ✓');
  };

  const handleShare = async () => {
    try {
      await Share.share({ message: buildSummaryText(state) });
    } catch {
      // Cancelled
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
      <View>
        <Text style={[styles.title, { color: theme.text, textAlign: ALIGN_RTL }]}>الإعدادات</Text>
        <Text style={[styles.subtitle, { color: theme.textMuted, textAlign: ALIGN_RTL }]}>
          تخصيص العملة، المظهر، ومشاركة خطتك المالية
        </Text>
      </View>

      {/* Appearance */}
      <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border }]}>
        <Text style={[styles.sectionTitle, { color: theme.text, textAlign: ALIGN_RTL }]}>
          المظهر
        </Text>
        <View style={[styles.themeRow, { flexDirection: ROW_RTL }]}>
          {THEME_MODES.map((m) => {
            const active = state.themeMode === m.key;
            return (
              <Pressable
                key={m.key}
                onPress={() => onChange({ themeMode: m.key })}
                style={[
                  styles.themeBtn,
                  {
                    backgroundColor: active ? theme.primarySoft : theme.bg,
                    borderColor: active ? theme.primary : theme.border,
                  },
                ]}
              >
                <Ionicons
                  name={m.icon}
                  size={20}
                  color={active ? theme.primary : theme.textMuted}
                />
                <Text
                  style={[
                    styles.themeLabel,
                    { color: active ? theme.primary : theme.textMuted },
                  ]}
                >
                  {m.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      {/* Preferences */}
      <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border }]}>
        <Text style={[styles.sectionTitle, { color: theme.text, textAlign: ALIGN_RTL }]}>
          التفضيلات العامة
        </Text>

        <Pressable
          onPress={onOpenCurrency}
          style={[styles.row, { flexDirection: ROW_RTL, borderBottomColor: theme.border }]}
        >
          <View style={[styles.rowIcon, { backgroundColor: theme.primarySoft }]}>
            <Ionicons name="cash-outline" size={18} color={theme.primary} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.rowTitle, { color: theme.text, textAlign: ALIGN_RTL }]}>
              العملة
            </Text>
            <Text style={[styles.rowSub, { color: theme.textMuted, textAlign: ALIGN_RTL }]}>
              {currentCurrency ? `${currentCurrency.label} (${currentCurrency.symbol})` : state.currency}
            </Text>
          </View>
          <Ionicons name="chevron-back" size={18} color={theme.textMuted} />
        </Pressable>

        <View style={[styles.row, { flexDirection: ROW_RTL, borderBottomWidth: 0 }]}>
          <View style={[styles.rowIcon, { backgroundColor: theme.needsSoft }]}>
            <Ionicons name="options-outline" size={18} color={theme.needs} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.rowTitle, { color: theme.text, textAlign: ALIGN_RTL }]}>
              موازنة النسب تلقائياً
            </Text>
            <Text style={[styles.rowSub, { color: theme.textMuted, textAlign: ALIGN_RTL }]}>
              تعديل النسب الأخرى تلقائياً ليبقى المجموع 100%
            </Text>
          </View>
          <Switch
            value={state.autoBalance}
            onValueChange={(v) =>
              onChange({ autoBalance: v, ...(v ? fixSumTo100(state) : {}) })
            }
            trackColor={{ false: theme.border, true: theme.primary }}
            thumbColor="#FFFFFF"
          />
        </View>
      </View>

      {/* Data & Export */}
      <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border }]}>
        <Text style={[styles.sectionTitle, { color: theme.text, textAlign: ALIGN_RTL }]}>
          الخطة والبيانات
        </Text>

        <Pressable
          onPress={handleCopy}
          style={[styles.row, { flexDirection: ROW_RTL, borderBottomColor: theme.border }]}
        >
          <View style={[styles.rowIcon, { backgroundColor: theme.savingsSoft }]}>
            <Ionicons name="copy-outline" size={18} color={theme.savings} />
          </View>
          <Text style={[styles.rowTitle, { color: theme.text, flex: 1, textAlign: ALIGN_RTL }]}>
            نسخ ملخص الخطة إلى الحافظة
          </Text>
          <Ionicons name="chevron-back" size={18} color={theme.textMuted} />
        </Pressable>

        <Pressable
          onPress={handleShare}
          style={[styles.row, { flexDirection: ROW_RTL, borderBottomColor: theme.border }]}
        >
          <View style={[styles.rowIcon, { backgroundColor: theme.wantsSoft }]}>
            <Ionicons name="share-social-outline" size={18} color={theme.wants} />
          </View>
          <Text style={[styles.rowTitle, { color: theme.text, flex: 1, textAlign: ALIGN_RTL }]}>
            مشاركة الخطة عبر التطبيقات
          </Text>
          <Ionicons name="chevron-back" size={18} color={theme.textMuted} />
        </Pressable>

        <Pressable
          onPress={confirmReset}
          style={[styles.row, { flexDirection: ROW_RTL, borderBottomWidth: 0 }]}
        >
          <View style={[styles.rowIcon, { backgroundColor: theme.dangerSoft }]}>
            <Ionicons name="refresh-outline" size={18} color={theme.danger} />
          </View>
          <Text style={[styles.rowTitle, { color: theme.danger, flex: 1, textAlign: ALIGN_RTL }]}>
            إعادة ضبط البيانات للقيم الافتراضية
          </Text>
        </Pressable>
      </View>

      {/* About Note */}
      <View style={[styles.aboutBox, { borderColor: theme.border, backgroundColor: theme.cardMuted }]}>
        <Text style={[styles.aboutTitle, { color: theme.text }]}>مخطط الراتب — الإصدار 1.0.0</Text>
        <Text style={[styles.aboutBody, { color: theme.textMuted }]}>
          تُحفظ جميع بياناتك محلياً على جهازك فقط ولا يتم إرسالها لأي خادم خارجي.
          الأرقام والنسب لأغراض التخطيط المالي الشخصي وليست استشارة استثمارية.
        </Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 28,
    gap: 14,
  },
  title: {
    fontSize: 24,
    fontWeight: '800',
  },
  subtitle: {
    fontSize: 13,
    marginTop: 2,
  },
  card: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 16,
    gap: 10,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '700',
    marginBottom: 2,
  },
  themeRow: {
    gap: 8,
  },
  themeBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 14,
    borderWidth: 1.5,
    alignItems: 'center',
    gap: 5,
  },
  themeLabel: {
    fontSize: 13,
    fontWeight: '700',
  },
  row: {
    alignItems: 'center',
    gap: 12,
    paddingVertical: 11,
    borderBottomWidth: 1,
  },
  rowIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowTitle: {
    fontSize: 14,
    fontWeight: '600',
  },
  rowSub: {
    fontSize: 12,
    marginTop: 1,
  },
  aboutBox: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 14,
    gap: 4,
    alignItems: 'center',
  },
  aboutTitle: {
    fontSize: 13,
    fontWeight: '700',
  },
  aboutBody: {
    fontSize: 12,
    lineHeight: 19,
    textAlign: 'center',
  },
});
