import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Line, Path, Text as SvgText } from 'react-native-svg';
import { AppTheme, ROW_RTL } from '../theme';

export interface GrowthPoint {
  year: number;
  bal: number;
  contrib: number;
}

interface GrowthChartProps {
  theme: AppTheme;
  points: GrowthPoint[];
  years: number;
}

const W = 340;
const H = 200;
const PAD_L = 48;
const PAD_R = 16;
const PAD_T = 16;
const PAD_B = 28;
const PLOT_W = W - PAD_L - PAD_R;
const PLOT_H = H - PAD_T - PAD_B;

function formatCompact(val: number): string {
  if (val >= 1_000_000) return `${(val / 1_000_000).toFixed(1)}M`;
  if (val >= 1_000) return `${Math.round(val / 1_000)}k`;
  return `${Math.round(val)}`;
}

export function GrowthChart({ theme, points, years }: GrowthChartProps) {
  if (!points.length) return null;

  const maxVal = Math.max(1000, points[points.length - 1].bal * 1.12);
  const xFor = (yr: number) => PAD_L + (yr / Math.max(1, years)) * PLOT_W;
  const yFor = (val: number) => PAD_T + PLOT_H - (val / maxVal) * PLOT_H;

  const balLine = points
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${xFor(p.year).toFixed(1)} ${yFor(p.bal).toFixed(1)}`)
    .join(' ');
  const balArea = `${balLine} L ${xFor(years).toFixed(1)} ${(PAD_T + PLOT_H).toFixed(1)} L ${PAD_L} ${(PAD_T + PLOT_H).toFixed(1)} Z`;

  const conLine = points
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${xFor(p.year).toFixed(1)} ${yFor(p.contrib).toFixed(1)}`)
    .join(' ');
  const conArea = `${conLine} L ${xFor(years).toFixed(1)} ${(PAD_T + PLOT_H).toFixed(1)} L ${PAD_L} ${(PAD_T + PLOT_H).toFixed(1)} Z`;

  const ticks = [0, 1, 2, 3, 4].map((i) => (maxVal / 4) * i);
  const xStep = years <= 5 ? 1 : years <= 10 ? 2 : 5;
  const xLabels: number[] = [];
  for (let y = 0; y <= years; y += xStep) xLabels.push(y);
  if (xLabels[xLabels.length - 1] !== years) xLabels.push(years);

  const last = points[points.length - 1];

  return (
    <View style={styles.container}>
      <View style={[styles.legend, { flexDirection: ROW_RTL }]}>
        <View style={[styles.legendItem, { flexDirection: ROW_RTL }]}>
          <View style={[styles.swatch, { backgroundColor: theme.savings }]} />
          <Text style={[styles.legendText, { color: theme.textMuted }]}>إجمالي الرصيد</Text>
        </View>
        <View style={[styles.legendItem, { flexDirection: ROW_RTL }]}>
          <View style={[styles.swatch, { backgroundColor: theme.needs }]} />
          <Text style={[styles.legendText, { color: theme.textMuted }]}>إجمالي الإيداعات</Text>
        </View>
      </View>

      <Svg width="100%" height={H} viewBox={`0 0 ${W} ${H}`}>
        {ticks.map((val, idx) => {
          const y = yFor(val);
          return (
            <React.Fragment key={idx}>
              <Line
                x1={PAD_L}
                y1={y}
                x2={W - PAD_R}
                y2={y}
                stroke={theme.border}
                strokeWidth={1}
                strokeDasharray={idx === 0 ? undefined : [4, 4]}
              />
              <SvgText
                x={PAD_L - 6}
                y={y + 4}
                textAnchor="end"
                fontSize={11}
                fill={theme.textMuted}
              >
                {formatCompact(val)}
              </SvgText>
            </React.Fragment>
          );
        })}

        {xLabels.map((yr) => (
          <SvgText
            key={yr}
            x={xFor(yr)}
            y={H - 8}
            textAnchor="middle"
            fontSize={11}
            fill={theme.textMuted}
          >
            {yr === 0 ? 'الآن' : `${yr} س`}
          </SvgText>
        ))}

        <Path d={balArea} fill={theme.savings} fillOpacity={0.18} />
        <Path d={conArea} fill={theme.needs} fillOpacity={0.14} />

        <Path
          d={balLine}
          fill="none"
          stroke={theme.savings}
          strokeWidth={3}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <Path
          d={conLine}
          fill="none"
          stroke={theme.needs}
          strokeWidth={2}
          strokeDasharray={[6, 4]}
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        <Circle cx={xFor(years)} cy={yFor(last.bal)} r={5} fill={theme.savings} />
        <Circle cx={xFor(years)} cy={yFor(last.contrib)} r={4} fill={theme.needs} />
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
    gap: 8,
  },
  legend: {
    gap: 16,
    alignItems: 'center',
    justifyContent: 'flex-start',
  },
  legendItem: {
    alignItems: 'center',
    gap: 6,
  },
  swatch: {
    width: 12,
    height: 6,
    borderRadius: 3,
  },
  legendText: {
    fontSize: 12,
    fontWeight: '500',
  },
});
