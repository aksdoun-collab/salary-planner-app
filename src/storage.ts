import AsyncStorage from '@react-native-async-storage/async-storage';
import { CategoryKey, CurrencyOption, PlannerState, RulePreset } from './types';

const STORAGE_KEY = 'salary_planner_mobile_v1';

export const CURRENCIES: CurrencyOption[] = [
  { code: 'SAR', label: 'ريال سعودي', symbol: 'ر.س' },
  { code: 'AED', label: 'درهم إماراتي', symbol: 'د.إ' },
  { code: 'KWD', label: 'دينار كويتي', symbol: 'د.ك' },
  { code: 'BHD', label: 'دينار بحريني', symbol: 'د.ب' },
  { code: 'QAR', label: 'ريال قطري', symbol: 'ر.ق' },
  { code: 'OMR', label: 'ريال عُماني', symbol: 'ر.ع' },
  { code: 'EGP', label: 'جنيه مصري', symbol: 'ج.م' },
  { code: 'USD', label: 'دولار أمريكي', symbol: '$' },
];

export const RULE_PRESETS: RulePreset[] = [
  { id: '50-30-20', label: 'المتوازنة', needs: 50, wants: 30, savings: 20, display: '50 / 30 / 20' },
  { id: '60-20-20', label: 'التزامات عالية', needs: 60, wants: 20, savings: 20, display: '60 / 20 / 20' },
  { id: '50-20-30', label: 'ادخار مكثف', needs: 50, wants: 20, savings: 30, display: '50 / 20 / 30' },
  { id: '70-20-10', label: 'بداية مرنة', needs: 70, wants: 20, savings: 10, display: '70 / 20 / 10' },
];

export const QUICK_SALARIES = [5000, 8000, 12000, 18000, 25000];

export const CATEGORY_META: Record<CategoryKey, { title: string; short: string; icon: string }> = {
  needs: { title: 'الأساسيات والالتزامات', short: 'أساسيات', icon: 'home-outline' },
  wants: { title: 'الرغبات والترفيه', short: 'رغبات', icon: 'cafe-outline' },
  savings: { title: 'الادخار والاستثمار', short: 'ادخار', icon: 'trending-up-outline' },
};

export function getDefaultState(): PlannerState {
  return {
    currency: 'ر.س',
    salary: 12000,
    extraIncome: 0,
    needsPct: 50,
    wantsPct: 30,
    savingsPct: 20,
    autoBalance: true,
    themeMode: 'system',
    currentSavings: 10000,
    years: 5,
    annualReturn: 5,
    items: [
      { id: 1, cat: 'needs', name: 'إيجار أو قسط سكن', amount: 2500 },
      { id: 2, cat: 'needs', name: 'مقاضي ومواد غذائية', amount: 1500 },
      { id: 3, cat: 'needs', name: 'فواتير كهرباء وماء وإنترنت', amount: 700 },
      { id: 4, cat: 'needs', name: 'مواصلات وبنزين', amount: 600 },
      { id: 5, cat: 'needs', name: 'التزامات وأقساط أخرى', amount: 700 },
      { id: 6, cat: 'wants', name: 'مطاعم وكافيهات', amount: 1200 },
      { id: 7, cat: 'wants', name: 'تسوق وملابس', amount: 1000 },
      { id: 8, cat: 'wants', name: 'ترفيه واشتراكات وسفر', amount: 1400 },
      { id: 9, cat: 'savings', name: 'صندوق الطوارئ', amount: 1200 },
      { id: 10, cat: 'savings', name: 'استثمار أو صكوك / أسهم', amount: 1200 },
    ],
    nextId: 11,
  };
}

export async function loadPlannerState(): Promise<PlannerState> {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    if (!raw) return getDefaultState();
    const parsed = JSON.parse(raw) as Partial<PlannerState>;
    return { ...getDefaultState(), ...parsed };
  } catch {
    return getDefaultState();
  }
}

export async function savePlannerState(state: PlannerState): Promise<void> {
  try {
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage write errors gracefully
  }
}

export function fmt(n: number): string {
  return Math.round(n || 0).toLocaleString('en-US');
}

export function fmtMoney(n: number, currency: string): string {
  return `${fmt(n)} ${currency}`;
}

export function detectRule(state: PlannerState): RulePreset | null {
  return (
    RULE_PRESETS.find(
      (r) =>
        r.needs === state.needsPct &&
        r.wants === state.wantsPct &&
        r.savings === state.savingsPct
    ) || null
  );
}

export function balancePercentages(
  state: PlannerState,
  changedKey: 'needsPct' | 'wantsPct' | 'savingsPct',
  rawVal: number
): Pick<PlannerState, 'needsPct' | 'wantsPct' | 'savingsPct'> {
  const newVal = Math.max(0, Math.min(100, Math.round(rawVal)));
  const current = {
    needsPct: state.needsPct,
    wantsPct: state.wantsPct,
    savingsPct: state.savingsPct,
  };

  if (!state.autoBalance) {
    current[changedKey] = newVal;
    return current;
  }

  const others = (['needsPct', 'wantsPct', 'savingsPct'] as const).filter(
    (k) => k !== changedKey
  );
  const remaining = 100 - newVal;
  const oldOtherSum = current[others[0]] + current[others[1]];
  current[changedKey] = newVal;

  if (oldOtherSum === 0) {
    current[others[0]] = Math.floor(remaining / 2);
    current[others[1]] = remaining - current[others[0]];
  } else {
    const v0 = Math.round((current[others[0]] / oldOtherSum) * remaining);
    current[others[0]] = Math.max(0, Math.min(remaining, v0));
    current[others[1]] = remaining - current[others[0]];
  }

  return current;
}

export function fixSumTo100(
  state: PlannerState
): Pick<PlannerState, 'needsPct' | 'wantsPct' | 'savingsPct'> {
  const sum = state.needsPct + state.wantsPct + state.savingsPct;
  if (sum === 0) return { needsPct: 50, wantsPct: 30, savingsPct: 20 };
  const needsPct = Math.round((state.needsPct / sum) * 100);
  const wantsPct = Math.round((state.wantsPct / sum) * 100);
  const savingsPct = Math.max(0, 100 - needsPct - wantsPct);
  return { needsPct, wantsPct, savingsPct };
}

export function buildSummaryText(state: PlannerState): string {
  const income = Math.max(0, state.salary) + Math.max(0, state.extraIncome);
  const rule = detectRule(state);
  const needsAmt = (income * state.needsPct) / 100;
  const wantsAmt = (income * state.wantsPct) / 100;
  const savingsAmt = (income * state.savingsPct) / 100;

  return [
    `خطة تقسيم الراتب (${rule ? rule.label : 'خطة مخصصة'})`,
    `إجمالي الدخل الشهري: ${fmtMoney(income, state.currency)}`,
    `• الأساسيات والالتزامات (${state.needsPct}%): ${fmtMoney(needsAmt, state.currency)}`,
    `• الرغبات والترفيه (${state.wantsPct}%): ${fmtMoney(wantsAmt, state.currency)}`,
    `• الادخار والاستثمار (${state.savingsPct}%): ${fmtMoney(savingsAmt, state.currency)}`,
    `الادخار السنوي المتوقع: ${fmtMoney(savingsAmt * 12, state.currency)}`,
    `صندوق الطوارئ المقترح (6 أشهر): ${fmtMoney(needsAmt * 6, state.currency)}`,
  ].join('\n');
}
