export type CategoryKey = 'needs' | 'wants' | 'savings';

export type TabKey = 'plan' | 'expenses' | 'savings' | 'settings';

export type ThemeMode = 'system' | 'light' | 'dark';

export interface ExpenseItem {
  id: number;
  cat: CategoryKey;
  name: string;
  amount: number;
}

export interface PlannerState {
  currency: string;
  salary: number;
  extraIncome: number;
  needsPct: number;
  wantsPct: number;
  savingsPct: number;
  autoBalance: boolean;
  themeMode: ThemeMode;
  currentSavings: number;
  years: number;
  annualReturn: number;
  items: ExpenseItem[];
  nextId: number;
}

export interface CurrencyOption {
  code: string;
  label: string;
  symbol: string;
}

export interface RulePreset {
  id: string;
  label: string;
  needs: number;
  wants: number;
  savings: number;
  display: string;
}
