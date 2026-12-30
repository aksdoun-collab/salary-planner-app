import React from 'react';
import {
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import Slider from '@react-native-community/slider';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { ALIGN_RTL, AppTheme, ROW_RTL } from '../theme';
import { PlannerState } from '../types';
import { fmt, fmtMoney } from '../storage';
import { GrowthChart, GrowthPoint } from '../components/GrowthChart';

interface SavingsScreenProps {
  theme: AppTheme;
  state: PlannerState;
  onChange: (patch: Partial<PlannerState>) => void;
}

const RETURN_PRESETS = [
  { val: 0, label: '0% حفظ' },
  { val: 4, label: '4% صكوك' },
  { val: 7, label: '7% متوازن' },
  { val: 10, label: '10% نمو' },
];

export function SavingsScreen({ theme, state, onChange }: SavingsScreenProps) {
  const income = Math.max(0, state.salary) + Math.max(0, state.extraIncome);
  const needsAmt = (income * state.needsPct) / 100;
  const monthlySave = (income * state.savingsPct) / 100;

  const years = Math.max(1, state.years);
  const monthlyRate = Math.max(0, state.annualReturn) / 100 / 12;
  const start = Math.max(0, state.currentSavings);

  const points: GrowthPoint[] = [{ year: 0, bal: start, contrib: start }];
  let bal = start;
  let contrib = start;

  for (let y = 1; y <= years; y++) {
    for (let m = 0; m < 12; m++) {
      bal = bal * (1 + monthlyRate) + monthlySave;
      contrib += monthlySave;
    }
    points.push({ year: y, bal, contrib });
  }

  const finalPoint = points[points.length - 1];
  const profit = Math.max(0, finalPoint.bal - finalPoint.contrib);

  const efGoal = needsAmt * 6;
  const efPct = efGoal > 0 ? Math.min(100, (start / efGoal) * 100) : 0;

  let efHint = '';
  if (efGoal <= 0) {
    efHint = 'أدخل راتبك الشهري لحساب صندوق الطوارئ المناسب لك.';
  } else if (start >= efGoal) {
    efHint = 'رائع! مدخراتك الحالية تغطي كامل صندوق الطوارئ (6 أشهر أساسيات).';
  } else if (monthlySave <= 0) {
    efHint = 'ارفع نسبة الادخار لبدء بناء صندوق الطوارئ.';
  } else {
    const months = Math.ceil((efGoal - start) / monthlySave);
    const yPart = Math.floor(months / 12);
    const mPart = months % 12;
    const duration =
      yPart > 0
        ? `${yPart} سنة${mPart > 0 ? ` و${mPart} شهر` : ''}`
        : `${months} شهر`;
    efHint = `بمعدل ادخارك الحالي (${fmtMoney(monthlySave, state.currency)} شهرياً)، يكتمل الصندوق خلال حوالي ${duration}.`;
  }

  const yearsLabel =
    years === 1
      ? 'سنة واحدة'
      : years === 2
      ? 'سنتان'
      : years <= 10
      ? `${years} سنوات`
      : `${years} سنة`;

  const parseNum = (t: string) => {
    const cleaned = t.replace(/[^0-9.]/g, '');
    const n = parseFloat(cleaned);
    return Number.isFinite(n) ? Math.max(0, n) : 0;
  };

  const tips = [
    {
      num: '1',
      title: 'ادفع لنفسك أولاً يوم الراتب',
      body:
        monthlySave > 0
          ? `اضبط تحويلاً بنكياً تلقائياً بمبلغ ${fmtMoney(monthlySave, state.currency)} يوم نزول الراتب قبل أن تبدأ بالصرف؛ هذا يضاعف التزامك بالادخار.`
          : 'خصص ولو 5%–10% من راتبك وحوّلها تلقائياً يوم نزول الراتب لبناء العادة.',
    },
    {
      num: '2',
      title: 'افصل بين حساب المصاريف والادخار',
      body: 'اجعل الراتب ينزل على حساب الالتزامات، واستخدم بطاقة مسبقة الدفع للرغبات بسقف أسبوعي ثابت حتى لا تختلط المصاريف.',
    },
    {
      num: '3',
      title: 'قسّم مبلغ الادخار الشهري بذكاء',
      body:
        start < efGoal
          ? `بما أن صندوق الطوارئ غير مكتمل، وجّه ${fmtMoney(monthlySave * 0.4, state.currency)} (40%) لحساب ادخاري مرن للطوارئ، و${fmtMoney(monthlySave * 0.6, state.currency)} (60%) للاستثمار طويل الأجل.`
          : `صندوق الطوارئ مكتمل! يمكنك توجيه كامل ادخارك (${fmtMoney(monthlySave, state.currency)}) لأدوات تنمية طويلة الأجل حسب تقبّلك للمخاطر.`,
    },
    {
      num: '4',
      title: 'راجع الاشتراكات وقاعدة 48 ساعة',
      body: 'أي رغبة تتجاوز 5% من راتبك انتظر 48 ساعة قبل شرائها. وألغِ الاشتراكات غير المستخدمة وحوّل قيمتها فوراً للادخار.',
    },
  ];

  return (
    <ScrollView
      contentContainerStyle={styles.container}
      showsVerticalScrollIndicator={false}
      keyboardDismissMode="on-drag"
      keyboardShouldPersistTaps="handled"
    >
      <View>
        <Text style={[styles.title, { color: theme.text, textAlign: ALIGN_RTL }]}>
          نمو المدخرات
        </Text>
        <Text style={[styles.subtitle, { color: theme.textMuted, textAlign: ALIGN_RTL }]}>
          توقع رصيدك المستقبلي وأفضل خطة عملية للتوفير من راتبك
        </Text>
      </View>

      {/* Growth Chart Card */}
      <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border }]}>
        <Text style={[styles.cardTitle, { color: theme.text, textAlign: ALIGN_RTL }]}>
          منحنى نمو الثروة التراكمي
        </Text>
        <GrowthChart theme={theme} points={points} years={years} />

        <View style={[styles.resultGrid, { flexDirection: ROW_RTL }]}>
          <View style={[styles.resultBox, { backgroundColor: theme.bg, borderColor: theme.border }]}>
            <Text style={[styles.resLabel, { color: theme.textMuted }]}>الرصيد النهائي</Text>
            <Text style={[styles.resVal, { color: theme.primary }]}>
              {fmt(finalPoint.bal)}
            </Text>
            <Text style={[styles.resUnit, { color: theme.textMuted }]}>{state.currency}</Text>
          </View>
          <View style={[styles.resultBox, { backgroundColor: theme.bg, borderColor: theme.border }]}>
            <Text style={[styles.resLabel, { color: theme.textMuted }]}>ما أودعته</Text>
            <Text style={[styles.resVal, { color: theme.needs }]}>
              {fmt(finalPoint.contrib)}
            </Text>
            <Text style={[styles.resUnit, { color: theme.textMuted }]}>{state.currency}</Text>
          </View>
          <View style={[styles.resultBox, { backgroundColor: theme.bg, borderColor: theme.border }]}>
            <Text style={[styles.resLabel, { color: theme.textMuted }]}>الأرباح</Text>
            <Text style={[styles.resVal, { color: theme.savings }]}>{fmt(profit)}</Text>
            <Text style={[styles.resUnit, { color: theme.textMuted }]}>{state.currency}</Text>
          </View>
        </View>
      </View>

      {/* Simulator Controls */}
      <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border }]}>
        <Text style={[styles.cardTitle, { color: theme.text, textAlign: ALIGN_RTL }]}>
          إعدادات المحاكي
        </Text>

        <View style={{ gap: 6 }}>
          <Text style={[styles.label, { color: theme.textMuted, textAlign: ALIGN_RTL }]}>
            المدخرات الحالية
          </Text>
          <View
            style={[
              styles.inputBox,
              { backgroundColor: theme.bg, borderColor: theme.border, flexDirection: ROW_RTL },
            ]}
          >
            <TextInput
              value={state.currentSavings === 0 ? '' : String(state.currentSavings)}
              onChangeText={(t) => onChange({ currentSavings: parseNum(t) })}
              placeholder="0"
              placeholderTextColor={theme.textMuted}
              keyboardType="decimal-pad"
              style={[styles.input, { color: theme.text }]}
            />
            <Text style={[styles.unit, { color: theme.textMuted }]}>{state.currency}</Text>
          </View>
        </View>

        <View style={{ gap: 2 }}>
          <View style={[styles.sliderTop, { flexDirection: ROW_RTL }]}>
            <Text style={[styles.label, { color: theme.textMuted }]}>مدة الادخار</Text>
            <Text style={[styles.sliderVal, { color: theme.text }]}>{yearsLabel}</Text>
          </View>
          <Slider
            value={state.years}
            minimumValue={1}
            maximumValue={20}
            step={1}
            minimumTrackTintColor={theme.primary}
            maximumTrackTintColor={theme.border}
            thumbTintColor={theme.primary}
            onValueChange={(v) => onChange({ years: Math.round(v) })}
          />
        </View>

        <View style={{ gap: 6 }}>
          <View style={[styles.sliderTop, { flexDirection: ROW_RTL }]}>
            <Text style={[styles.label, { color: theme.textMuted }]}>العائد السنوي المتوقع</Text>
            <Text style={[styles.sliderVal, { color: theme.savings }]}>{state.annualReturn}%</Text>
          </View>
          <Slider
            value={state.annualReturn}
            minimumValue={0}
            maximumValue={15}
            step={0.5}
            minimumTrackTintColor={theme.savings}
            maximumTrackTintColor={theme.border}
            thumbTintColor={theme.savings}
            onValueChange={(v) => onChange({ annualReturn: Math.round(v * 2) / 2 })}
          />
          <View style={[styles.presetRow, { flexDirection: ROW_RTL }]}>
            {RETURN_PRESETS.map((p) => {
              const active = state.annualReturn === p.val;
              return (
                <Pressable
                  key={p.val}
                  onPress={() => {
                    if (Platform.OS !== 'web') {
                      Haptics.selectionAsync().catch(() => {});
                    }
                    onChange({ annualReturn: p.val });
                  }}
                  style={[
                    styles.presetBtn,
                    {
                      backgroundColor: active ? theme.savingsSoft : theme.bg,
                      borderColor: active ? theme.savings : theme.border,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.presetText,
                      { color: active ? theme.savings : theme.textMuted },
                    ]}
                  >
                    {p.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>
      </View>

      {/* Emergency Fund Progress */}
      <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border }]}>
        <View style={[styles.efHeader, { flexDirection: ROW_RTL }]}>
          <View style={[styles.efTitleRow, { flexDirection: ROW_RTL }]}>
            <Ionicons name="shield-checkmark-outline" size={20} color={theme.success} />
            <Text style={[styles.cardTitle, { color: theme.text }]}>صندوق الطوارئ</Text>
          </View>
          <Text style={[styles.efNumbers, { color: theme.text }]}>
            {fmt(start)} / {fmt(efGoal)} {state.currency}
          </Text>
        </View>
        <View style={[styles.barTrack, { backgroundColor: theme.cardMuted }]}>
          <View
            style={[styles.barFill, { width: `${efPct}%`, backgroundColor: theme.success }]}
          />
        </View>
        <Text style={[styles.efHint, { color: theme.textMuted, textAlign: ALIGN_RTL }]}>
          {efHint}
        </Text>
      </View>

      {/* Actionable Arabic Tips */}
      <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border }]}>
        <Text style={[styles.cardTitle, { color: theme.text, textAlign: ALIGN_RTL }]}>
          أفضل طريقة عملية للتوفير من راتبك
        </Text>
        <View style={{ gap: 10 }}>
          {tips.map((tip) => (
            <View
              key={tip.num}
              style={[
                styles.tipCard,
                {
                  backgroundColor: theme.bg,
                  borderColor: theme.border,
                  flexDirection: ROW_RTL,
                },
              ]}
            >
              <View style={[styles.tipNum, { backgroundColor: theme.primary }]}>
                <Text style={[styles.tipNumText, { color: theme.primaryText }]}>{tip.num}</Text>
              </View>
              <View style={{ flex: 1, gap: 3 }}>
                <Text style={[styles.tipTitle, { color: theme.text, textAlign: ALIGN_RTL }]}>
                  {tip.title}
                </Text>
                <Text style={[styles.tipBody, { color: theme.textMuted, textAlign: ALIGN_RTL }]}>
                  {tip.body}
                </Text>
              </View>
            </View>
          ))}
        </View>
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
    gap: 14,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '700',
  },
  resultGrid: {
    gap: 8,
  },
  resultBox: {
    flex: 1,
    borderRadius: 12,
    borderWidth: 1,
    paddingVertical: 10,
    paddingHorizontal: 6,
    alignItems: 'center',
    gap: 2,
  },
  resLabel: {
    fontSize: 11,
    fontWeight: '500',
  },
  resVal: {
    fontSize: 15,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
    writingDirection: 'ltr',
  },
  resUnit: {
    fontSize: 11,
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
  sliderTop: {
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sliderVal: {
    fontSize: 14,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  presetRow: {
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 2,
  },
  presetBtn: {
    flex: 1,
    minWidth: '22%',
    paddingVertical: 8,
    paddingHorizontal: 6,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
  },
  presetText: {
    fontSize: 11,
    fontWeight: '700',
  },
  efHeader: {
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  efTitleRow: {
    alignItems: 'center',
    gap: 6,
  },
  efNumbers: {
    fontSize: 12,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
    writingDirection: 'ltr',
  },
  barTrack: {
    width: '100%',
    height: 10,
    borderRadius: 99,
    overflow: 'hidden',
  },
  barFill: {
    height: '100%',
    borderRadius: 99,
  },
  efHint: {
    fontSize: 12,
    lineHeight: 18,
  },
  tipCard: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 12,
    gap: 10,
    alignItems: 'flex-start',
  },
  tipNum: {
    width: 24,
    height: 24,
    borderRadius: 99,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  tipNumText: {
    fontSize: 12,
    fontWeight: '800',
  },
  tipTitle: {
    fontSize: 14,
    fontWeight: '700',
  },
  tipBody: {
    fontSize: 12,
    lineHeight: 19,
  },
});
