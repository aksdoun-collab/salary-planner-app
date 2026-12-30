import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, G } from 'react-native-svg';
import { AppTheme, ROW_RTL } from '../theme';
import { fmt } from '../storage';
import { CategoryKey } from '../types';

interface DonutChartProps {
  theme: AppTheme;
  currency: string;
  income: number;
  needsPct: number;
  wantsPct: number;
  savingsPct: number;
  needsAmt: number;
  wantsAmt: number;
  savingsAmt: number;
}

const SIZE = 210;
const CENTER = SIZE / 2;
const RADIUS = 78;
const CIRC = 2 * Math.PI * RADIUS;

export function DonutChart({
  theme,
  currency,
  income,
  needsPct,
  wantsPct,
  savingsPct,
  needsAmt,
  wantsAmt,
  savingsAmt,
}: DonutChartProps) {
  const [selected, setSelected] = useState<CategoryKey | null>(null);

  const sumPct = needsPct + wantsPct + savingsPct;
  const denom = sumPct > 0 ? sumPct : 100;

  const needsLen = (needsPct / denom) * CIRC;
  const wantsLen = (wantsPct / denom) * CIRC;
  const savingsLen = (savingsPct / denom) * CIRC;

  const toggle = (cat: CategoryKey) => {
    setSelected((prev) => (prev === cat ? null : cat));
  };

  const segments: Array<{
    key: CategoryKey;
    label: string;
    short: string;
    pct: number;
    amt: number;
    len: number;
    offset: number;
    color: string;
  }> = [
    {
      key: 'needs',
      label: 'الأساسيات',
      short: 'أساسيات',
      pct: needsPct,
      amt: needsAmt,
      len: needsLen,
      offset: 0,
      color: theme.needs,
    },
    {
      key: 'wants',
      label: 'الرغبات',
      short: 'رغبات',
      pct: wantsPct,
      amt: wantsAmt,
      len: wantsLen,
      offset: -needsLen,
      color: theme.wants,
    },
    {
      key: 'savings',
      label: 'الادخار',
      short: 'ادخار',
      pct: savingsPct,
      amt: savingsAmt,
      len: savingsLen,
      offset: -(needsLen + wantsLen),
      color: theme.savings,
    },
  ];

  const active = selected ? segments.find((s) => s.key === selected) : null;

  return (
    <View style={styles.wrapper}>
      <View style={styles.svgWrap}>
        <Svg width={SIZE} height={SIZE} viewBox={`0 0 ${SIZE} ${SIZE}`}>
          <G rotation={-90} origin={`${CENTER}, ${CENTER}`}>
            <Circle
              cx={CENTER}
              cy={CENTER}
              r={RADIUS}
              fill="none"
              stroke={theme.border}
              strokeWidth={24}
            />
            {segments.map((seg) =>
              seg.len > 0.5 ? (
                <Circle
                  key={seg.key}
                  cx={CENTER}
                  cy={CENTER}
                  r={RADIUS}
                  fill="none"
                  stroke={seg.color}
                  strokeWidth={selected === seg.key ? 29 : 24}
                  strokeDasharray={[seg.len, CIRC]}
                  strokeDashoffset={seg.offset}
                  opacity={selected && selected !== seg.key ? 0.32 : 1}
                  onPress={() => toggle(seg.key)}
                />
              ) : null
            )}
          </G>
        </Svg>
        <Pressable
          style={styles.centerOverlay}
          onPress={() => setSelected(null)}
          accessibilityLabel="إجمالي الدخل الشهري"
        >
          <Text style={[styles.centerLabel, { color: theme.textMuted }]}>
            {active ? active.label : 'إجمالي الدخل'}
          </Text>
          <Text style={[styles.centerValue, { color: theme.text }]}>
            {fmt(active ? active.amt : income)}
          </Text>
          <Text style={[styles.centerSub, { color: active ? active.color : theme.textMuted }]}>
            {active ? `${currency} (${active.pct}%)` : `${currency} / شهرياً`}
          </Text>
        </Pressable>
      </View>

      {/* Stacked Allocation Bar */}
      <View style={[styles.stackedBar, { backgroundColor: theme.cardMuted, flexDirection: ROW_RTL }]}>
        {segments.map((seg) => (
          <View
            key={seg.key}
            style={{
              flex: Math.max(0, seg.pct),
              backgroundColor: seg.color,
              height: '100%',
              opacity: selected && selected !== seg.key ? 0.35 : 1,
            }}
          />
        ))}
      </View>

      {/* Interactive Legend Pills */}
      <View style={[styles.legendRow, { flexDirection: ROW_RTL }]}>
        {segments.map((seg) => {
          const isSel = selected === seg.key;
          return (
            <Pressable
              key={seg.key}
              onPress={() => toggle(seg.key)}
              style={[
                styles.legendCard,
                {
                  backgroundColor: isSel ? theme.cardMuted : theme.bg,
                  borderColor: isSel ? seg.color : theme.border,
                },
              ]}
            >
              <View style={[styles.legendHeader, { flexDirection: ROW_RTL }]}>
                <View style={[styles.dot, { backgroundColor: seg.color }]} />
                <Text style={[styles.legendLabel, { color: theme.textMuted }]}>{seg.short}</Text>
              </View>
              <Text style={[styles.legendAmt, { color: theme.text }]}>{fmt(seg.amt)}</Text>
              <Text style={[styles.legendPct, { color: seg.color }]}>{seg.pct}%</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    alignItems: 'center',
    width: '100%',
    gap: 14,
  },
  svgWrap: {
    width: SIZE,
    height: SIZE,
    alignItems: 'center',
    justifyContent: 'center',
  },
  centerOverlay: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 18,
  },
  centerLabel: {
    fontSize: 12,
    fontWeight: '500',
  },
  centerValue: {
    fontSize: 22,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
    writingDirection: 'ltr',
    marginTop: 2,
  },
  centerSub: {
    fontSize: 12,
    fontWeight: '600',
    marginTop: 2,
  },
  stackedBar: {
    width: '100%',
    height: 10,
    borderRadius: 99,
    overflow: 'hidden',
  },
  legendRow: {
    width: '100%',
    gap: 8,
  },
  legendCard: {
    flex: 1,
    paddingVertical: 10,
    paddingHorizontal: 6,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    gap: 3,
  },
  legendHeader: {
    alignItems: 'center',
    gap: 5,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 99,
  },
  legendLabel: {
    fontSize: 12,
    fontWeight: '500',
  },
  legendAmt: {
    fontSize: 14,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
    writingDirection: 'ltr',
  },
  legendPct: {
    fontSize: 11,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
});
