import React from 'react';
import {
  Platform,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import Slider from '@react-native-community/slider';
import { Ionicons } from '@expo/vector-icons';
import * as Clipboard from 'expo-clipboard';
import * as Haptics from 'expo-haptics';
import { ALIGN_RTL, AppTheme, ROW_RTL } from '../theme';
import { PlannerState } from '../types';
import {
  balancePercentages,
  buildSummaryText,
  detectRule,
  fixSumTo100,
  fmt,
  fmtMoney,
  QUICK_SALARIES,
  RULE_PRESETS,
} from '../storage';
import { DonutChart } from '../components/DonutChart';

interface PlanScreenProps {
  theme: AppTheme;
  state: PlannerState;
  onChange: (patch: Partial<PlannerState>) => void;
  onToast: (msg: string) => void;
  onOpenCurrency: () => void;
}

function triggerHaptic() {
  if (Platform.OS !== 'web') {
    Haptics.selectionAsync().catch(() => {});
  }
}

export function PlanScreen({
  theme,
  state,
  onChange,
  onToast,
  onOpenCurrency,
}: PlanScreenProps) {
  const income = Math.max(0, state.salary) + Math.max(0, state.extraIncome);
  const needsAmt = (income * state.needsPct) / 100;
  const wantsAmt = (income * state.wantsPct) / 100;
  const savingsAmt = (income * state.savingsPct) / 100;
  const sumPct = state.needsPct + state.wantsPct + state.savingsPct;
  const activeRule = detectRule(state);

  const actualNeeds = state.items
    .filter((i) => i.cat === 'needs')
    .reduce((a, b) => a + Math.max(0, b.amount), 0);
  const actualSum = state.items.reduce((a, b) => a + Math.max(0, b.amount), 0);

  let insight = '';
  if (income <= 0) {
    insight = 'أدخل صافي راتبك الشهري لتحصل على توزيع تلقائي وخطة ادخار فورية.';
  } else if (sumPct !== 100) {
    insight = `مجموع النسب الحالية ${sumPct}%. يُفضّل ضبطه إلى 100% لتوزيع كامل دخلك بدقة.`;
  } else if (actualNeeds > needsAmt) {
    const pct = Math.round((actualNeeds / income) * 100);
    insight = `مصاريفك الأساسية الفعلية تبلغ ${pct}% من دخلك (أعلى من السقف بـ ${fmtMoney(actualNeeds - needsAmt, state.currency)}). جرّب خطة 60/20/20 أو راجع التزاماتك.`;
  } else if (actualSum > income) {
    insight = `إجمالي البنود المسجلة يتجاوز دخلك بـ ${fmtMoney(actualSum - income, state.currency)}. راجع بنود الرغبات لاستعادة التوازن.`;
  } else if (state.savingsPct >= 25) {
    insight = `وتيرة ادخار ممتازة (${state.savingsPct}%)! ستجمع ${fmtMoney(savingsAmt * 12, state.currency)} خلال سنة واحدة قبل أي عوائد.`;
  } else if (state.savingsPct < 10) {
    insight = `نسبة ادخارك منخفضة (${state.savingsPct}%). زيادة 5% فقط تضيف ${fmtMoney(income * 0.05 * 12, state.currency)} سنوياً لرصيدك.`;
  } else {
    insight = `خطة متوازنة: تخصص ${fmtMoney(needsAmt, state.currency)} للأساسيات، ${fmtMoney(wantsAmt, state.currency)} للرغبات، وتدخر ${fmtMoney(savingsAmt * 12, state.currency)} سنوياً.`;
  }

  const handleCopy = async () => {
    await Clipboard.setStringAsync(buildSummaryText(state));
    triggerHaptic();
    onToast('تم نسخ ملخص خطتك ✓');
  };

  const handleShare = async () => {
    try {
      await Share.share({ message: buildSummaryText(state) });
    } catch {
      // Cancelled by user
    }
  };

  const handleSlider = (key: 'needsPct' | 'wantsPct' | 'savingsPct', val: number) => {
    const updated = balancePercentages(state, key, val);
    onChange(updated);
  };

  const parseNum = (txt: string) => {
    const cleaned = txt.replace(/[^0-9.]/g, '');
    const n = parseFloat(cleaned);
    return Number.isFinite(n) ? Math.max(0, n) : 0;
  };

  return (
    <ScrollView
      contentContainerStyle={styles.container}
      showsVerticalScrollIndicator={false}
      keyboardDismissMode="on-drag"
      keyboardShouldPersistTaps="handled"
    >
      {/* Top Action Header */}
      <View style={[styles.header, { flexDirection: ROW_RTL }]}>
        <View style={{ flex: 1 }}>
          <Text style={[styles.title, { color: theme.text, textAlign: ALIGN_RTL }]}>
            مخطط الراتب
          </Text>
          <Text style={[styles.subtitle, { color: theme.textMuted, textAlign: ALIGN_RTL }]}>
            تقسيم تلقائي لدخلك الشهري وخطة ادخار واضحة
          </Text>
        </View>
        <Pressable
          onPress={onOpenCurrency}
          style={[
            styles.currencyPill,
            { backgroundColor: theme.card, borderColor: theme.border, flexDirection: ROW_RTL },
          ]}
        >
          <Text style={[styles.currencyText, { color: theme.text }]}>{state.currency}</Text>
          <Ionicons name="chevron-down" size={14} color={theme.textMuted} />
        </Pressable>
      </View>

      {/* Income Card */}
      <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border }]}>
        <View style={[styles.inputsRow, { flexDirection: ROW_RTL }]}>
          <View style={styles.inputCol}>
            <Text style={[styles.label, { color: theme.text, textAlign: ALIGN_RTL }]}>
              صافي الراتب الشهري
            </Text>
            <View
              style={[
                styles.inputBox,
                { backgroundColor: theme.bg, borderColor: theme.border, flexDirection: ROW_RTL },
              ]}
            >
              <TextInput
                value={state.salary === 0 ? '' : String(state.salary)}
                onChangeText={(t) => onChange({ salary: parseNum(t) })}
                placeholder="0"
                placeholderTextColor={theme.textMuted}
                keyboardType="decimal-pad"
                style={[styles.input, { color: theme.text }]}
              />
              <Text style={[styles.unit, { color: theme.textMuted }]}>{state.currency}</Text>
            </View>
          </View>

          <View style={styles.inputCol}>
            <Text style={[styles.label, { color: theme.text, textAlign: ALIGN_RTL }]}>
              دخل إضافي (اختياري)
            </Text>
            <View
              style={[
                styles.inputBox,
                { backgroundColor: theme.bg, borderColor: theme.border, flexDirection: ROW_RTL },
              ]}
            >
              <TextInput
                value={state.extraIncome === 0 ? '' : String(state.extraIncome)}
                onChangeText={(t) => onChange({ extraIncome: parseNum(t) })}
                placeholder="0"
                placeholderTextColor={theme.textMuted}
                keyboardType="decimal-pad"
                style={[styles.input, { color: theme.text }]}
              />
              <Text style={[styles.unit, { color: theme.textMuted }]}>{state.currency}</Text>
            </View>
          </View>
        </View>

        {/* Quick Salary Presets */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={[styles.chipsRow, { flexDirection: ROW_RTL }]}
        >
          {QUICK_SALARIES.map((amt) => {
            const active = state.salary === amt;
            return (
              <Pressable
                key={amt}
                onPress={() => {
                  triggerHaptic();
                  onChange({ salary: amt });
                }}
                style={[
                  styles.chip,
                  {
                    backgroundColor: active ? theme.primarySoft : theme.bg,
                    borderColor: active ? theme.primary : theme.border,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.chipText,
                    { color: active ? theme.primary : theme.textMuted },
                  ]}
                >
                  {fmt(amt)}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      {/* Donut Visualization Card */}
      <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border }]}>
        <View style={[styles.cardHeader, { flexDirection: ROW_RTL }]}>
          <Text style={[styles.cardTitle, { color: theme.text }]}>التوزيع المرئي للراتب</Text>
          <Text style={[styles.cardHint, { color: theme.textMuted }]}>اضغط على القسم للتفاصيل</Text>
        </View>
        <DonutChart
          theme={theme}
          currency={state.currency}
          income={income}
          needsPct={state.needsPct}
          wantsPct={state.wantsPct}
          savingsPct={state.savingsPct}
          needsAmt={needsAmt}
          wantsAmt={wantsAmt}
          savingsAmt={savingsAmt}
        />
      </View>

      {/* Strategy Rules & Sliders Card */}
      <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border }]}>
        <View style={[styles.cardHeader, { flexDirection: ROW_RTL }]}>
          <Text style={[styles.cardTitle, { color: theme.text }]}>طريقة تقسيم الراتب</Text>
          <View style={[styles.ruleBadge, { backgroundColor: theme.primarySoft }]}>
            <Text style={[styles.ruleBadgeText, { color: theme.primary }]}>
              {activeRule ? activeRule.label : 'خطة مخصصة'}
            </Text>
          </View>
        </View>

        <View style={[styles.rulesGrid, { flexDirection: ROW_RTL }]}>
          {RULE_PRESETS.map((rule) => {
            const active = activeRule?.id === rule.id;
            return (
              <Pressable
                key={rule.id}
                onPress={() => {
                  triggerHaptic();
                  onChange({
                    needsPct: rule.needs,
                    wantsPct: rule.wants,
                    savingsPct: rule.savings,
                  });
                }}
                style={[
                  styles.ruleBtn,
                  {
                    backgroundColor: active ? theme.primarySoft : theme.bg,
                    borderColor: active ? theme.primary : theme.border,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.ruleNums,
                    { color: active ? theme.primary : theme.text },
                  ]}
                >
                  {rule.display}
                </Text>
                <Text style={[styles.ruleLabel, { color: theme.textMuted }]}>{rule.label}</Text>
              </Pressable>
            );
          })}
        </View>

        {/* 3 Sliders */}
        <View style={styles.slidersWrap}>
          {(
            [
              {
                key: 'needsPct' as const,
                title: 'الأساسيات والالتزامات',
                color: theme.needs,
                amt: needsAmt,
                pct: state.needsPct,
              },
              {
                key: 'wantsPct' as const,
                title: 'الرغبات والترفيه',
                color: theme.wants,
                amt: wantsAmt,
                pct: state.wantsPct,
              },
              {
                key: 'savingsPct' as const,
                title: 'الادخار والاستثمار',
                color: theme.savings,
                amt: savingsAmt,
                pct: state.savingsPct,
              },
            ]
          ).map((s) => (
            <View key={s.key} style={styles.sliderBlock}>
              <View style={[styles.sliderTop, { flexDirection: ROW_RTL }]}>
                <View style={[styles.sliderLabelRow, { flexDirection: ROW_RTL }]}>
                  <View style={[styles.dot, { backgroundColor: s.color }]} />
                  <Text style={[styles.sliderTitle, { color: theme.text }]}>{s.title}</Text>
                </View>
                <View style={[styles.sliderValues, { flexDirection: ROW_RTL }]}>
                  <View
                    style={[
                      styles.pctBadge,
                      { backgroundColor: theme.bg, borderColor: theme.border },
                    ]}
                  >
                    <Text style={[styles.pctText, { color: theme.text }]}>{s.pct}%</Text>
                  </View>
                  <Text style={[styles.sliderAmt, { color: theme.text }]}>
                    {fmtMoney(s.amt, state.currency)}
                  </Text>
                </View>
              </View>
              <Slider
                value={s.pct}
                minimumValue={0}
                maximumValue={100}
                step={1}
                minimumTrackTintColor={s.color}
                maximumTrackTintColor={theme.border}
                thumbTintColor={s.color}
                onValueChange={(val) => handleSlider(s.key, val)}
              />
            </View>
          ))}
        </View>

        <View style={[styles.autoBalanceRow, { flexDirection: ROW_RTL, borderTopColor: theme.border }]}>
          <Text style={[styles.autoBalanceText, { color: theme.textMuted }]}>
            موازنة تلقائية ليبقى المجموع 100%
          </Text>
          <Switch
            value={state.autoBalance}
            onValueChange={(v) => {
              onChange({
                autoBalance: v,
                ...(v ? fixSumTo100(state) : {}),
              });
            }}
            trackColor={{ false: theme.border, true: theme.primary }}
            thumbColor="#FFFFFF"
          />
        </View>

        {sumPct !== 100 && (
          <View
            style={[
              styles.warnBox,
              { borderColor: theme.warning, backgroundColor: theme.bg, flexDirection: ROW_RTL },
            ]}
          >
            <Text style={[styles.warnText, { color: theme.warning, flex: 1, textAlign: ALIGN_RTL }]}>
              مجموع النسب {sumPct}% ({sumPct > 100 ? `فائض ${sumPct - 100}%` : `ناقص ${100 - sumPct}%`})
            </Text>
            <Pressable onPress={() => onChange(fixSumTo100(state))}>
              <Text style={[styles.warnBtn, { color: theme.primary }]}>ضبط تلقائي</Text>
            </Pressable>
          </View>
        )}
      </View>

      {/* KPI 2x2 Grid */}
      <View style={styles.kpiGrid}>
        <View style={[styles.kpiRow, { flexDirection: ROW_RTL }]}>
          <View style={[styles.kpiCard, { backgroundColor: theme.card, borderColor: theme.border }]}>
            <Text style={[styles.kpiLabel, { color: theme.textMuted, textAlign: ALIGN_RTL }]}>
              الادخار الشهري
            </Text>
            <Text style={[styles.kpiVal, { color: theme.savings, textAlign: ALIGN_RTL }]}>
              {fmtMoney(savingsAmt, state.currency)}
            </Text>
            <Text style={[styles.kpiSub, { color: theme.textMuted, textAlign: ALIGN_RTL }]}>
              يومياً تقريباً: {fmt(savingsAmt / 30)}
            </Text>
          </View>

          <View style={[styles.kpiCard, { backgroundColor: theme.card, borderColor: theme.border }]}>
            <Text style={[styles.kpiLabel, { color: theme.textMuted, textAlign: ALIGN_RTL }]}>
              الادخار السنوي
            </Text>
            <Text style={[styles.kpiVal, { color: theme.text, textAlign: ALIGN_RTL }]}>
              {fmtMoney(savingsAmt * 12, state.currency)}
            </Text>
            <Text style={[styles.kpiSub, { color: theme.textMuted, textAlign: ALIGN_RTL }]}>
              بدون احتساب العوائد
            </Text>
          </View>
        </View>

        <View style={[styles.kpiRow, { flexDirection: ROW_RTL }]}>
          <View style={[styles.kpiCard, { backgroundColor: theme.card, borderColor: theme.border }]}>
            <Text style={[styles.kpiLabel, { color: theme.textMuted, textAlign: ALIGN_RTL }]}>
              صندوق الطوارئ (6 أشهر)
            </Text>
            <Text style={[styles.kpiVal, { color: theme.needs, textAlign: ALIGN_RTL }]}>
              {fmtMoney(needsAmt * 6, state.currency)}
            </Text>
            <Text style={[styles.kpiSub, { color: theme.textMuted, textAlign: ALIGN_RTL }]}>
              لتغطية الأساسيات
            </Text>
          </View>

          <View style={[styles.kpiCard, { backgroundColor: theme.card, borderColor: theme.border }]}>
            <Text style={[styles.kpiLabel, { color: theme.textMuted, textAlign: ALIGN_RTL }]}>
              الدخل السنوي
            </Text>
            <Text style={[styles.kpiVal, { color: theme.text, textAlign: ALIGN_RTL }]}>
              {fmtMoney(income * 12, state.currency)}
            </Text>
            <Text style={[styles.kpiSub, { color: theme.textMuted, textAlign: ALIGN_RTL }]}>
              إجمالي الصافي
            </Text>
          </View>
        </View>
      </View>

      {/* Insight Card */}
      <View
        style={[
          styles.insightCard,
          { backgroundColor: theme.card, borderColor: theme.border, flexDirection: ROW_RTL },
        ]}
      >
        <View style={[styles.insightIcon, { backgroundColor: theme.primarySoft }]}>
          <Ionicons name="bulb-outline" size={20} color={theme.primary} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={[styles.insightHeading, { color: theme.textMuted, textAlign: ALIGN_RTL }]}>
            قراءة ذكية لخطتك
          </Text>
          <Text style={[styles.insightBody, { color: theme.text, textAlign: ALIGN_RTL }]}>
            {insight}
          </Text>
        </View>
      </View>

      {/* Copy & Share Actions */}
      <View style={[styles.actionsRow, { flexDirection: ROW_RTL }]}>
        <Pressable
          onPress={handleCopy}
          style={[
            styles.actionBtn,
            { backgroundColor: theme.primary, flexDirection: ROW_RTL },
          ]}
        >
          <Ionicons name="copy-outline" size={18} color={theme.primaryText} />
          <Text style={[styles.actionBtnText, { color: theme.primaryText }]}>نسخ الخطة</Text>
        </Pressable>
        <Pressable
          onPress={handleShare}
          style={[
            styles.actionBtn,
            {
              backgroundColor: theme.card,
              borderWidth: 1,
              borderColor: theme.border,
              flexDirection: ROW_RTL,
            },
          ]}
        >
          <Ionicons name="share-outline" size={18} color={theme.text} />
          <Text style={[styles.actionBtnText, { color: theme.text }]}>مشاركة</Text>
        </Pressable>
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
  header: {
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    marginBottom: 2,
  },
  title: {
    fontSize: 24,
    fontWeight: '800',
  },
  subtitle: {
    fontSize: 13,
    marginTop: 2,
  },
  currencyPill: {
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
    borderWidth: 1,
  },
  currencyText: {
    fontSize: 13,
    fontWeight: '700',
  },
  card: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 16,
    gap: 14,
  },
  cardHeader: {
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '700',
  },
  cardHint: {
    fontSize: 12,
  },
  inputsRow: {
    gap: 10,
  },
  inputCol: {
    flex: 1,
    gap: 6,
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
  },
  inputBox: {
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    height: 46,
    gap: 6,
  },
  input: {
    flex: 1,
    fontSize: 16,
    fontWeight: '700',
    textAlign: 'right',
    writingDirection: 'ltr',
    fontVariant: ['tabular-nums'],
    paddingVertical: 0,
  },
  unit: {
    fontSize: 12,
    fontWeight: '600',
  },
  chipsRow: {
    gap: 8,
    paddingVertical: 2,
  },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 10,
    borderWidth: 1,
  },
  chipText: {
    fontSize: 13,
    fontWeight: '600',
    fontVariant: ['tabular-nums'],
    writingDirection: 'ltr',
  },
  ruleBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 99,
  },
  ruleBadgeText: {
    fontSize: 12,
    fontWeight: '700',
  },
  rulesGrid: {
    flexWrap: 'wrap',
    gap: 8,
  },
  ruleBtn: {
    width: '48.5%',
    paddingVertical: 11,
    paddingHorizontal: 10,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: 'center',
    gap: 2,
  },
  ruleNums: {
    fontSize: 15,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
    writingDirection: 'ltr',
  },
  ruleLabel: {
    fontSize: 12,
  },
  slidersWrap: {
    gap: 10,
  },
  sliderBlock: {
    gap: 2,
  },
  sliderTop: {
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  sliderLabelRow: {
    alignItems: 'center',
    gap: 7,
  },
  dot: {
    width: 9,
    height: 9,
    borderRadius: 99,
  },
  sliderTitle: {
    fontSize: 13,
    fontWeight: '600',
  },
  sliderValues: {
    alignItems: 'center',
    gap: 8,
  },
  pctBadge: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
    borderWidth: 1,
  },
  pctText: {
    fontSize: 12,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
    writingDirection: 'ltr',
  },
  sliderAmt: {
    fontSize: 13,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
    writingDirection: 'ltr',
  },
  autoBalanceRow: {
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 12,
    borderTopWidth: 1,
  },
  autoBalanceText: {
    fontSize: 13,
    fontWeight: '500',
  },
  warnBox: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 9,
    alignItems: 'center',
    gap: 8,
  },
  warnText: {
    fontSize: 12,
    fontWeight: '600',
  },
  warnBtn: {
    fontSize: 12,
    fontWeight: '700',
    textDecorationLine: 'underline',
  },
  kpiGrid: {
    gap: 10,
  },
  kpiRow: {
    gap: 10,
  },
  kpiCard: {
    flex: 1,
    borderRadius: 16,
    borderWidth: 1,
    padding: 14,
    gap: 4,
  },
  kpiLabel: {
    fontSize: 12,
    fontWeight: '500',
  },
  kpiVal: {
    fontSize: 17,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
    writingDirection: 'ltr',
  },
  kpiSub: {
    fontSize: 11,
  },
  insightCard: {
    borderRadius: 18,
    borderWidth: 1,
    padding: 14,
    alignItems: 'flex-start',
    gap: 12,
  },
  insightIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  insightHeading: {
    fontSize: 12,
    fontWeight: '600',
    marginBottom: 2,
  },
  insightBody: {
    fontSize: 13,
    lineHeight: 20,
  },
  actionsRow: {
    gap: 10,
  },
  actionBtn: {
    flex: 1,
    height: 48,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  actionBtnText: {
    fontSize: 15,
    fontWeight: '700',
  },
});
