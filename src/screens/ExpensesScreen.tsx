import React, { useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { ALIGN_RTL, AppTheme, ROW_RTL } from '../theme';
import { CategoryKey, ExpenseItem, PlannerState } from '../types';
import { CATEGORY_META, fmt, fmtMoney } from '../storage';

interface ExpensesScreenProps {
  theme: AppTheme;
  state: PlannerState;
  onChange: (patch: Partial<PlannerState>) => void;
  onToast: (msg: string) => void;
}

const CAT_ORDER: CategoryKey[] = ['needs', 'wants', 'savings'];

function triggerHaptic() {
  if (Platform.OS !== 'web') {
    Haptics.selectionAsync().catch(() => {});
  }
}

export function ExpensesScreen({ theme, state, onChange, onToast }: ExpensesScreenProps) {
  const [modalVisible, setModalVisible] = useState(false);
  const [newName, setNewName] = useState('');
  const [newAmt, setNewAmt] = useState('');
  const [newCat, setNewCat] = useState<CategoryKey>('needs');

  const income = Math.max(0, state.salary) + Math.max(0, state.extraIncome);
  const targets: Record<CategoryKey, number> = {
    needs: (income * state.needsPct) / 100,
    wants: (income * state.wantsPct) / 100,
    savings: (income * state.savingsPct) / 100,
  };

  const actualTotals: Record<CategoryKey, number> = {
    needs: 0,
    wants: 0,
    savings: 0,
  };
  state.items.forEach((item) => {
    actualTotals[item.cat] += Math.max(0, item.amount);
  });

  const grandTotal = actualTotals.needs + actualTotals.wants + actualTotals.savings;
  const unallocated = income - grandTotal;

  const catColor = (cat: CategoryKey) =>
    cat === 'needs' ? theme.needs : cat === 'wants' ? theme.wants : theme.savings;

  const openAdd = (cat: CategoryKey) => {
    setNewCat(cat);
    setNewName('');
    setNewAmt('');
    setModalVisible(true);
  };

  const handleAdd = () => {
    const trimmed = newName.trim();
    const cleaned = newAmt.replace(/[^0-9.]/g, '');
    const amt = parseFloat(cleaned) || 0;
    if (!trimmed) {
      onToast('أدخل اسم البند أولاً');
      return;
    }
    const item: ExpenseItem = {
      id: state.nextId,
      cat: newCat,
      name: trimmed,
      amount: Math.max(0, amt),
    };
    triggerHaptic();
    onChange({
      items: [...state.items, item],
      nextId: state.nextId + 1,
    });
    setModalVisible(false);
    onToast('تمت إضافة البند ✓');
  };

  const updateItemAmount = (id: number, raw: string) => {
    const cleaned = raw.replace(/[^0-9.]/g, '');
    const amt = parseFloat(cleaned);
    const val = Number.isFinite(amt) ? Math.max(0, amt) : 0;
    onChange({
      items: state.items.map((item) => (item.id === id ? { ...item, amount: val } : item)),
    });
  };

  const deleteItem = (id: number) => {
    triggerHaptic();
    onChange({ items: state.items.filter((i) => i.id !== id) });
  };

  const autoScaleFromPlan = () => {
    const nextItems = state.items.map((i) => ({ ...i }));
    CAT_ORDER.forEach((cat) => {
      const catItems = nextItems.filter((i) => i.cat === cat);
      if (!catItems.length) return;
      const sum = catItems.reduce((a, b) => a + b.amount, 0);
      let assigned = 0;
      catItems.forEach((item, idx) => {
        if (idx === catItems.length - 1) {
          item.amount = Math.max(0, Math.round(targets[cat] - assigned));
        } else {
          const share =
            sum > 0 ? (item.amount / sum) * targets[cat] : targets[cat] / catItems.length;
          item.amount = Math.round(share / 50) * 50;
          assigned += item.amount;
        }
      });
    });
    triggerHaptic();
    onChange({ items: nextItems });
    onToast('تم توزيع البنود حسب خطتك ✓');
  };

  return (
    <View style={{ flex: 1 }}>
      <ScrollView
        contentContainerStyle={styles.container}
        showsVerticalScrollIndicator={false}
        keyboardDismissMode="on-drag"
        keyboardShouldPersistTaps="handled"
      >
        <View style={[styles.header, { flexDirection: ROW_RTL }]}>
          <View style={{ flex: 1 }}>
            <Text style={[styles.title, { color: theme.text, textAlign: ALIGN_RTL }]}>
              تفاصيل المصاريف
            </Text>
            <Text style={[styles.subtitle, { color: theme.textMuted, textAlign: ALIGN_RTL }]}>
              قارن مصاريفك الفعلية بالسقف المخطط لكل قسم
            </Text>
          </View>
          <Pressable
            onPress={() => openAdd('needs')}
            style={[styles.addBtn, { backgroundColor: theme.primary, flexDirection: ROW_RTL }]}
          >
            <Ionicons name="add" size={20} color={theme.primaryText} />
            <Text style={[styles.addBtnText, { color: theme.primaryText }]}>بند جديد</Text>
          </Pressable>
        </View>

        {/* Summary Card */}
        <View style={[styles.summaryCard, { backgroundColor: theme.card, borderColor: theme.border }]}>
          <View style={[styles.summaryRow, { flexDirection: ROW_RTL }]}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.summaryLabel, { color: theme.textMuted, textAlign: ALIGN_RTL }]}>
                إجمالي البنود المسجلة
              </Text>
              <Text style={[styles.summaryVal, { color: theme.text, textAlign: ALIGN_RTL }]}>
                {fmtMoney(grandTotal, state.currency)}
              </Text>
            </View>
            <View style={[styles.dividerV, { backgroundColor: theme.border }]} />
            <View style={{ flex: 1 }}>
              <Text style={[styles.summaryLabel, { color: theme.textMuted, textAlign: ALIGN_RTL }]}>
                المتبقي غير الموزّع
              </Text>
              <Text
                style={[
                  styles.summaryVal,
                  {
                    color:
                      unallocated < 0
                        ? theme.danger
                        : unallocated > 0
                        ? theme.success
                        : theme.text,
                    textAlign: ALIGN_RTL,
                  },
                ]}
              >
                {fmtMoney(unallocated, state.currency)}
              </Text>
            </View>
          </View>

          <Pressable
            onPress={autoScaleFromPlan}
            style={[
              styles.scaleBtn,
              { backgroundColor: theme.primarySoft, flexDirection: ROW_RTL },
            ]}
          >
            <Ionicons name="sparkles-outline" size={16} color={theme.primary} />
            <Text style={[styles.scaleBtnText, { color: theme.primary }]}>
              توزيع البنود تلقائياً حسب نسب الخطة
            </Text>
          </Pressable>
        </View>

        {/* Category Cards */}
        {CAT_ORDER.map((cat) => {
          const meta = CATEGORY_META[cat];
          const color = catColor(cat);
          const target = targets[cat];
          const actual = actualTotals[cat];
          const pctUsed = target > 0 ? Math.min(100, (actual / target) * 100) : actual > 0 ? 100 : 0;
          const catPct = state[`${cat}Pct` as 'needsPct' | 'wantsPct' | 'savingsPct'];

          let barColor = color;
          let statusText = '';
          let statusColor = theme.textMuted;

          if (cat === 'savings') {
            if (actual >= target && target > 0) {
              statusText = `حققت هدفك بفائض ${fmtMoney(actual - target, state.currency)}`;
              statusColor = theme.success;
              barColor = theme.success;
            } else {
              statusText = `متبقي لتحقيق الهدف ${fmtMoney(Math.max(0, target - actual), state.currency)}`;
              statusColor = theme.warning;
            }
          } else if (actual > target) {
            statusText = `تجاوزت السقف بـ ${fmtMoney(actual - target, state.currency)}`;
            statusColor = theme.danger;
            barColor = theme.danger;
          } else if (actual === target) {
            statusText = 'مطابق للسقف المخطط';
            statusColor = theme.success;
          } else {
            statusText = `متبقي ضمن السقف ${fmtMoney(target - actual, state.currency)}`;
            statusColor = theme.success;
          }

          const items = state.items.filter((i) => i.cat === cat);

          return (
            <View
              key={cat}
              style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border }]}
            >
              <View style={[styles.catHeader, { flexDirection: ROW_RTL }]}>
                <View style={[styles.catTitleRow, { flexDirection: ROW_RTL }]}>
                  <View style={[styles.dot, { backgroundColor: color }]} />
                  <Text style={[styles.catTitle, { color: theme.text }]}>{meta.title}</Text>
                </View>
                <View style={[styles.catHeaderLeft, { flexDirection: ROW_RTL }]}>
                  <View
                    style={[
                      styles.pctBadge,
                      { backgroundColor: theme.bg, borderColor: theme.border },
                    ]}
                  >
                    <Text style={[styles.pctText, { color: theme.text }]}>{catPct}%</Text>
                  </View>
                  <Pressable onPress={() => openAdd(cat)} hitSlop={8}>
                    <Ionicons name="add-circle" size={24} color={color} />
                  </Pressable>
                </View>
              </View>

              <View style={styles.progressWrap}>
                <View style={[styles.progressMeta, { flexDirection: ROW_RTL }]}>
                  <Text style={[styles.metaText, { color: theme.textMuted }]}>
                    الفعلي: <Text style={[styles.metaNum, { color: theme.text }]}>{fmt(actual)}</Text>
                  </Text>
                  <Text style={[styles.metaText, { color: theme.textMuted }]}>
                    المستهدف:{' '}
                    <Text style={[styles.metaNum, { color: theme.text }]}>{fmt(target)}</Text>
                  </Text>
                </View>
                <View style={[styles.barTrack, { backgroundColor: theme.cardMuted }]}>
                  <View
                    style={[
                      styles.barFill,
                      { width: `${pctUsed}%`, backgroundColor: barColor },
                    ]}
                  />
                </View>
                <Text style={[styles.statusText, { color: statusColor, textAlign: ALIGN_RTL }]}>
                  {statusText}
                </Text>
              </View>

              {items.length === 0 ? (
                <Text style={[styles.emptyText, { color: theme.textMuted }]}>
                  لا توجد بنود حالياً — اضغط + لإضافة بند
                </Text>
              ) : (
                <View>
                  {items.map((item, idx) => (
                    <View
                      key={item.id}
                      style={[
                        styles.itemRow,
                        {
                          flexDirection: ROW_RTL,
                          borderTopWidth: idx === 0 ? 1 : 0,
                          borderBottomWidth: 1,
                          borderColor: theme.border,
                        },
                      ]}
                    >
                      <Text
                        numberOfLines={2}
                        style={[styles.itemName, { color: theme.text, textAlign: ALIGN_RTL }]}
                      >
                        {item.name}
                      </Text>
                      <TextInput
                        value={item.amount === 0 ? '' : String(item.amount)}
                        onChangeText={(t) => updateItemAmount(item.id, t)}
                        placeholder="0"
                        placeholderTextColor={theme.textMuted}
                        keyboardType="decimal-pad"
                        style={[
                          styles.itemInput,
                          {
                            backgroundColor: theme.bg,
                            borderColor: theme.border,
                            color: theme.text,
                          },
                        ]}
                      />
                      <Pressable
                        onPress={() => deleteItem(item.id)}
                        hitSlop={8}
                        style={styles.delBtn}
                      >
                        <Ionicons name="trash-outline" size={18} color={theme.textMuted} />
                      </Pressable>
                    </View>
                  ))}
                </View>
              )}
            </View>
          );
        })}
      </ScrollView>

      {/* Add Item Modal */}
      <Modal
        visible={modalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setModalVisible(false)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.modalBackdrop}
        >
          <Pressable style={{ flex: 1 }} onPress={() => setModalVisible(false)} />
          <View
            style={[styles.sheet, { backgroundColor: theme.card, borderColor: theme.border }]}
          >
            <View style={[styles.handle, { backgroundColor: theme.border }]} />
            <View style={[styles.sheetHeader, { flexDirection: ROW_RTL }]}>
              <Text style={[styles.sheetTitle, { color: theme.text }]}>إضافة بند جديد</Text>
              <Pressable onPress={() => setModalVisible(false)} hitSlop={8}>
                <Ionicons name="close-circle" size={26} color={theme.textMuted} />
              </Pressable>
            </View>

            <Text style={[styles.fieldLabel, { color: theme.textMuted, textAlign: ALIGN_RTL }]}>
              التصنيف
            </Text>
            <View style={[styles.catPickerRow, { flexDirection: ROW_RTL }]}>
              {CAT_ORDER.map((c) => {
                const active = newCat === c;
                const clr = catColor(c);
                return (
                  <Pressable
                    key={c}
                    onPress={() => setNewCat(c)}
                    style={[
                      styles.catPickBtn,
                      {
                        borderColor: active ? clr : theme.border,
                        backgroundColor: active ? theme.cardMuted : theme.bg,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.catPickText,
                        { color: active ? clr : theme.textMuted },
                      ]}
                    >
                      {CATEGORY_META[c].short}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <Text style={[styles.fieldLabel, { color: theme.textMuted, textAlign: ALIGN_RTL }]}>
              اسم البند
            </Text>
            <TextInput
              value={newName}
              onChangeText={setNewName}
              placeholder="مثال: نادي رياضي، جمعية، تأمين سيارة"
              placeholderTextColor={theme.textMuted}
              style={[
                styles.modalInput,
                {
                  backgroundColor: theme.bg,
                  borderColor: theme.border,
                  color: theme.text,
                  textAlign: ALIGN_RTL,
                },
              ]}
            />

            <Text style={[styles.fieldLabel, { color: theme.textMuted, textAlign: ALIGN_RTL }]}>
              المبلغ الشهري ({state.currency})
            </Text>
            <TextInput
              value={newAmt}
              onChangeText={setNewAmt}
              placeholder="0"
              placeholderTextColor={theme.textMuted}
              keyboardType="decimal-pad"
              style={[
                styles.modalInput,
                {
                  backgroundColor: theme.bg,
                  borderColor: theme.border,
                  color: theme.text,
                  textAlign: 'right',
                  writingDirection: 'ltr',
                },
              ]}
            />

            <Pressable
              onPress={handleAdd}
              style={[styles.saveBtn, { backgroundColor: theme.primary }]}
            >
              <Text style={[styles.saveBtnText, { color: theme.primaryText }]}>حفظ البند</Text>
            </Pressable>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </View>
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
    gap: 10,
  },
  title: {
    fontSize: 24,
    fontWeight: '800',
  },
  subtitle: {
    fontSize: 13,
    marginTop: 2,
  },
  addBtn: {
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 12,
  },
  addBtnText: {
    fontSize: 13,
    fontWeight: '700',
  },
  summaryCard: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 16,
    gap: 14,
  },
  summaryRow: {
    alignItems: 'center',
    gap: 14,
  },
  dividerV: {
    width: 1,
    height: 36,
  },
  summaryLabel: {
    fontSize: 12,
    fontWeight: '500',
  },
  summaryVal: {
    fontSize: 18,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
    writingDirection: 'ltr',
    marginTop: 2,
  },
  scaleBtn: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: 12,
  },
  scaleBtnText: {
    fontSize: 13,
    fontWeight: '700',
  },
  card: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 16,
    gap: 12,
  },
  catHeader: {
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  catTitleRow: {
    alignItems: 'center',
    gap: 8,
  },
  catHeaderLeft: {
    alignItems: 'center',
    gap: 8,
  },
  dot: {
    width: 10,
    height: 10,
    borderRadius: 99,
  },
  catTitle: {
    fontSize: 15,
    fontWeight: '700',
  },
  pctBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 7,
    borderWidth: 1,
  },
  pctText: {
    fontSize: 12,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  progressWrap: {
    gap: 6,
  },
  progressMeta: {
    justifyContent: 'space-between',
  },
  metaText: {
    fontSize: 12,
  },
  metaNum: {
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
    writingDirection: 'ltr',
  },
  barTrack: {
    width: '100%',
    height: 8,
    borderRadius: 99,
    overflow: 'hidden',
  },
  barFill: {
    height: '100%',
    borderRadius: 99,
  },
  statusText: {
    fontSize: 12,
    fontWeight: '600',
  },
  emptyText: {
    textAlign: 'center',
    fontSize: 12,
    paddingVertical: 10,
  },
  itemRow: {
    alignItems: 'center',
    gap: 8,
    paddingVertical: 9,
  },
  itemName: {
    flex: 1,
    fontSize: 14,
    fontWeight: '500',
  },
  itemInput: {
    width: 86,
    height: 36,
    borderRadius: 9,
    borderWidth: 1,
    paddingHorizontal: 8,
    fontSize: 14,
    fontWeight: '700',
    textAlign: 'right',
    writingDirection: 'ltr',
    fontVariant: ['tabular-nums'],
    paddingVertical: 0,
  },
  delBtn: {
    width: 30,
    height: 30,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalBackdrop: {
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
    paddingBottom: 30,
    gap: 10,
  },
  handle: {
    width: 42,
    height: 4,
    borderRadius: 99,
    alignSelf: 'center',
    marginBottom: 4,
  },
  sheetHeader: {
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  sheetTitle: {
    fontSize: 18,
    fontWeight: '800',
  },
  fieldLabel: {
    fontSize: 13,
    fontWeight: '600',
    marginTop: 2,
  },
  catPickerRow: {
    gap: 8,
  },
  catPickBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1.5,
    alignItems: 'center',
  },
  catPickText: {
    fontSize: 13,
    fontWeight: '700',
  },
  modalInput: {
    height: 46,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 14,
    fontSize: 15,
    fontWeight: '600',
  },
  saveBtn: {
    height: 48,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 8,
  },
  saveBtnText: {
    fontSize: 15,
    fontWeight: '800',
  },
});
