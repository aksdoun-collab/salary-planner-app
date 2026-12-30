import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  useColorScheme,
  View,
} from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import { DARK_THEME, LIGHT_THEME, ROW_RTL } from './src/theme';
import { PlannerState, TabKey } from './src/types';
import { getDefaultState, loadPlannerState, savePlannerState } from './src/storage';
import { PlanScreen } from './src/screens/PlanScreen';
import { ExpensesScreen } from './src/screens/ExpensesScreen';
import { SavingsScreen } from './src/screens/SavingsScreen';
import { SettingsScreen } from './src/screens/SettingsScreen';
import { CurrencyModal } from './src/components/CurrencyModal';

const TABS: Array<{
  key: TabKey;
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
  activeIcon: keyof typeof Ionicons.glyphMap;
}> = [
  { key: 'plan', label: 'التقسيم', icon: 'pie-chart-outline', activeIcon: 'pie-chart' },
  { key: 'expenses', label: 'المصاريف', icon: 'receipt-outline', activeIcon: 'receipt' },
  { key: 'savings', label: 'الادخار', icon: 'trending-up-outline', activeIcon: 'trending-up' },
  { key: 'settings', label: 'الإعدادات', icon: 'settings-outline', activeIcon: 'settings' },
];

function MainApp() {
  const systemScheme = useColorScheme();
  const [ready, setReady] = useState(false);
  const [state, setState] = useState<PlannerState>(getDefaultState);
  const [tab, setTab] = useState<TabKey>('plan');
  const [currencyOpen, setCurrencyOpen] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const toastOpacity = useRef(new Animated.Value(0)).current;
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    let active = true;
    loadPlannerState().then((loaded) => {
      if (active) {
        setState(loaded);
        setReady(true);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  const isDark =
    state.themeMode === 'dark' ||
    (state.themeMode === 'system' && systemScheme === 'dark');
  const theme = isDark ? DARK_THEME : LIGHT_THEME;

  const updateState = useCallback((patch: Partial<PlannerState>) => {
    setState((prev) => {
      const next = { ...prev, ...patch };
      savePlannerState(next);
      return next;
    });
  }, []);

  const resetAll = useCallback(() => {
    const fresh = getDefaultState();
    setState(fresh);
    savePlannerState(fresh);
  }, []);

  const showToast = useCallback(
    (msg: string) => {
      if (toastTimer.current) clearTimeout(toastTimer.current);
      setToastMsg(msg);
      Animated.timing(toastOpacity, {
        toValue: 1,
        duration: 180,
        useNativeDriver: true,
      }).start();
      toastTimer.current = setTimeout(() => {
        Animated.timing(toastOpacity, {
          toValue: 0,
          duration: 220,
          useNativeDriver: true,
        }).start(() => setToastMsg(null));
      }, 2000);
    },
    [toastOpacity]
  );

  if (!ready) {
    return (
      <View style={[styles.loading, { backgroundColor: theme.bg }]}>
        <ActivityIndicator size="large" color={theme.primary} />
      </View>
    );
  }

  return (
    <SafeAreaView
      style={[styles.root, { backgroundColor: theme.bg }]}
      edges={['top', 'left', 'right']}
    >
      <StatusBar style={isDark ? 'light' : 'dark'} />

      <View style={styles.content}>
        {tab === 'plan' && (
          <PlanScreen
            theme={theme}
            state={state}
            onChange={updateState}
            onToast={showToast}
            onOpenCurrency={() => setCurrencyOpen(true)}
          />
        )}
        {tab === 'expenses' && (
          <ExpensesScreen
            theme={theme}
            state={state}
            onChange={updateState}
            onToast={showToast}
          />
        )}
        {tab === 'savings' && (
          <SavingsScreen theme={theme} state={state} onChange={updateState} />
        )}
        {tab === 'settings' && (
          <SettingsScreen
            theme={theme}
            state={state}
            onChange={updateState}
            onReset={resetAll}
            onOpenCurrency={() => setCurrencyOpen(true)}
            onToast={showToast}
          />
        )}
      </View>

      {/* Bottom Tab Navigation */}
      <SafeAreaView
        edges={['bottom']}
        style={[
          styles.tabBarWrap,
          { backgroundColor: theme.tabBar, borderTopColor: theme.border },
        ]}
      >
        <View style={[styles.tabBar, { flexDirection: ROW_RTL }]}>
          {TABS.map((t) => {
            const active = tab === t.key;
            return (
              <Pressable
                key={t.key}
                onPress={() => setTab(t.key)}
                style={styles.tabBtn}
                accessibilityRole="tab"
                accessibilityState={{ selected: active }}
              >
                <View
                  style={[
                    styles.tabIconWrap,
                    active && { backgroundColor: theme.primarySoft },
                  ]}
                >
                  <Ionicons
                    name={active ? t.activeIcon : t.icon}
                    size={21}
                    color={active ? theme.primary : theme.textMuted}
                  />
                </View>
                <Text
                  style={[
                    styles.tabLabel,
                    {
                      color: active ? theme.primary : theme.textMuted,
                      fontWeight: active ? '700' : '500',
                    },
                  ]}
                >
                  {t.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </SafeAreaView>

      {/* Currency Picker Modal */}
      <CurrencyModal
        visible={currencyOpen}
        theme={theme}
        selected={state.currency}
        onSelect={(symbol) => {
          updateState({ currency: symbol });
          showToast(`تم تغيير العملة إلى ${symbol}`);
        }}
        onClose={() => setCurrencyOpen(false)}
      />

      {/* Toast Feedback */}
      {toastMsg && (
        <Animated.View
          pointerEvents="none"
          style={[
            styles.toast,
            {
              backgroundColor: theme.primary,
              opacity: toastOpacity,
              bottom: Platform.OS === 'ios' ? 104 : 84,
            },
          ]}
        >
          <Text style={[styles.toastText, { color: theme.primaryText }]}>{toastMsg}</Text>
        </Animated.View>
      )}
    </SafeAreaView>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <MainApp />
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  loading: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    flex: 1,
  },
  tabBarWrap: {
    borderTopWidth: 1,
  },
  tabBar: {
    height: 64,
    alignItems: 'center',
    justifyContent: 'space-around',
    paddingHorizontal: 8,
  },
  tabBtn: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
    paddingVertical: 6,
  },
  tabIconWrap: {
    paddingHorizontal: 14,
    paddingVertical: 4,
    borderRadius: 99,
  },
  tabLabel: {
    fontSize: 11,
  },
  toast: {
    position: 'absolute',
    alignSelf: 'center',
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 99,
    shadowColor: '#000',
    shadowOpacity: 0.18,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
    elevation: 6,
  },
  toastText: {
    fontSize: 13,
    fontWeight: '700',
  },
});
