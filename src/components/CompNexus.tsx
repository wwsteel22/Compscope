import React, { useState, useMemo } from 'react';
import { View, Text, StyleSheet, Pressable, ScrollView, TextInput } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { DollarSign, ChevronDown, User, TrendingUp, Globe, Calendar, Plus, Trash2, AlertTriangle, X } from 'lucide-react-native';

interface CompNexusProps {
  onClose: () => void;
}

// ═══════════════════════════════════════════════════════════════════════════════
// STRICT BLACK & GREEN COLOR SCHEME
// ═══════════════════════════════════════════════════════════════════════════════

const COLORS = {
  background: '#000000',       // Deep Black
  backgroundAlt: '#020617',    // Slate Black
  cardBg: '#0a0a0a',           // Card background
  textPrimary: '#FFFFFF',      // Pure White (headers)
  textSecondary: '#94A3B8',    // Muted Grey (labels)
  textMuted: '#64748B',        // Dimmer grey
  accent: '#10B981',           // CompScope Green
  accentDim: '#064E3B',        // Dim green (borders)
  negative: '#EF4444',         // Red for losses
  border: '#064E3B',           // Dim green structural lines
  borderHighlight: '#10B981',  // Accent borders
};

// ═══════════════════════════════════════════════════════════════════════════════
// COMPENSATION DATA - 2026 FICC Benchmarks (USD Base)
// ═══════════════════════════════════════════════════════════════════════════════

type DeskType =
  | 'EGB_TRADING' | 'SSA_TRADING' | 'EUR_IRS_TRADING' | 'GILTS_TRADING'
  | 'GBP_INFLATION' | 'GBP_IRS_TRADING' | 'EUR_INFLATION' | 'NON_LINEAR'
  | 'HF_RATES_SALES' | 'RM_RATES_SALES' | 'CB_RATES_SALES' | 'PI_SOLUTIONS';

type LevelType = 'VP' | 'DIRECTOR' | 'MD';
type CurrencyType = 'USD' | 'GBP' | 'EUR';
type ViewMode = 'COMP' | 'ARB';
type AssetType = 'CASH' | 'STOCK';
type VestingLogic = 'LINEAR' | 'GRADED' | 'CLIFF';
type Jurisdiction = 'LONDON' | 'MILAN' | 'PARIS' | 'MADRID';

interface CompRange { low: number; high: number; }
interface DeferredTranche {
  id: string;
  asset: AssetType;
  grossAmount: number;
  grantDate: Date;
  vestingLogic: VestingLogic;
  vestingMonths: number;
}

const DESK_LABELS: Record<DeskType, string> = {
  EGB_TRADING: 'EGB Trading', SSA_TRADING: 'SSA Trading', EUR_IRS_TRADING: 'EUR IRS Trading',
  GILTS_TRADING: 'Gilts Trading', GBP_INFLATION: 'GBP Inflation Trading', GBP_IRS_TRADING: 'GBP IRS Trading',
  EUR_INFLATION: 'EUR Inflation Trading', NON_LINEAR: 'Non-Linear Trading', HF_RATES_SALES: 'Hedge Fund Rates Sales',
  RM_RATES_SALES: 'Real Money Rates Sales', CB_RATES_SALES: 'Central Banks Rates Sales', PI_SOLUTIONS: 'P&I Solutions Sales',
};

const DESK_CATEGORIES: Record<string, DeskType[]> = {
  'TRADING': ['EGB_TRADING', 'SSA_TRADING', 'EUR_IRS_TRADING', 'GILTS_TRADING', 'GBP_INFLATION', 'GBP_IRS_TRADING', 'EUR_INFLATION', 'NON_LINEAR'],
  'SALES': ['HF_RATES_SALES', 'RM_RATES_SALES', 'CB_RATES_SALES', 'PI_SOLUTIONS'],
};

const LEVEL_LABELS: Record<LevelType, string> = { VP: 'Vice President', DIRECTOR: 'Director', MD: 'Managing Director' };

// Director level capped at $1M across all desks
const COMP_DATA: Record<DeskType, Record<LevelType, CompRange>> = {
  EGB_TRADING: { VP: { low: 450000, high: 800000 }, DIRECTOR: { low: 600000, high: 1000000 }, MD: { low: 900000, high: 2500000 } },
  SSA_TRADING: { VP: { low: 350000, high: 600000 }, DIRECTOR: { low: 600000, high: 1000000 }, MD: { low: 900000, high: 2000000 } },
  EUR_IRS_TRADING: { VP: { low: 500000, high: 800000 }, DIRECTOR: { low: 600000, high: 1000000 }, MD: { low: 900000, high: 2500000 } },
  GILTS_TRADING: { VP: { low: 350000, high: 650000 }, DIRECTOR: { low: 550000, high: 1000000 }, MD: { low: 900000, high: 2000000 } },
  GBP_INFLATION: { VP: { low: 400000, high: 700000 }, DIRECTOR: { low: 550000, high: 1000000 }, MD: { low: 900000, high: 2000000 } },
  GBP_IRS_TRADING: { VP: { low: 350000, high: 650000 }, DIRECTOR: { low: 500000, high: 1000000 }, MD: { low: 900000, high: 2000000 } },
  EUR_INFLATION: { VP: { low: 450000, high: 800000 }, DIRECTOR: { low: 650000, high: 1000000 }, MD: { low: 900000, high: 2500000 } },
  NON_LINEAR: { VP: { low: 450000, high: 750000 }, DIRECTOR: { low: 700000, high: 1000000 }, MD: { low: 900000, high: 3000000 } },
  HF_RATES_SALES: { VP: { low: 450000, high: 800000 }, DIRECTOR: { low: 650000, high: 1000000 }, MD: { low: 900000, high: 2500000 } },
  RM_RATES_SALES: { VP: { low: 400000, high: 650000 }, DIRECTOR: { low: 500000, high: 1000000 }, MD: { low: 900000, high: 1800000 } },
  CB_RATES_SALES: { VP: { low: 300000, high: 550000 }, DIRECTOR: { low: 500000, high: 1000000 }, MD: { low: 800000, high: 1500000 } },
  PI_SOLUTIONS: { VP: { low: 450000, high: 700000 }, DIRECTOR: { low: 650000, high: 1000000 }, MD: { low: 900000, high: 2200000 } },
};

// Alpha desks with top-heavy median skew (Director level only)
const ALPHA_MEDIAN_OVERRIDES: Partial<Record<DeskType, number>> = {
  NON_LINEAR: 950000,      // Range: 700k - 1.0m, Median: $950k
  EUR_IRS_TRADING: 925000, // Range: 600k - 1.0m, Median: $925k
  PI_SOLUTIONS: 925000,    // Range: 650k - 1.0m, Median: $925k
  EGB_TRADING: 900000,     // Range: 600k - 1.0m, Median: $900k
};

const CURRENCY_RATES: Record<CurrencyType, number> = { USD: 1.0, GBP: 1 / 1.25, EUR: 1 / 1.08 };
const CURRENCY_SYMBOLS: Record<CurrencyType, string> = { USD: '$', GBP: '£', EUR: '€' };

// ═══════════════════════════════════════════════════════════════════════════════
// 2026 EUROPEAN TAX ENGINE (preserved from TheArb)
// ═══════════════════════════════════════════════════════════════════════════════

const JURISDICTION_CONFIG: Record<Jurisdiction, { label: string; flag: string; regime: string; description: string }> = {
  LONDON: { label: 'London', flag: '🇬🇧', regime: 'Standard UK', description: '45% IT + 2% NI (£125k+)' },
  MILAN: { label: 'Milan', flag: '🇮🇹', regime: 'Lavoratori Rimpatriati', description: '50% taxable base exemption' },
  PARIS: { label: 'Paris', flag: '🇫🇷', regime: 'Art. 155 B Impatriate', description: '30% premium exemption' },
  MADRID: { label: 'Madrid', flag: '🇪🇸', regime: 'Beckham Law', description: '24% flat (first €600k)' },
};

const EUR_TO_GBP = 1 / 1.17;

function calculateTax(grossGBP: number, jurisdiction: Jurisdiction): { netIncome: number; effectiveRate: number } {
  let taxAmount: number;
  switch (jurisdiction) {
    case 'LONDON':
      taxAmount = grossGBP * 0.47;
      break;
    case 'MILAN':
      taxAmount = grossGBP * 0.50 * 0.43;
      break;
    case 'PARIS':
      taxAmount = grossGBP * 0.70 * 0.45;
      break;
    case 'MADRID':
      const thresholdGBP = 600000 * EUR_TO_GBP;
      taxAmount = grossGBP <= thresholdGBP ? grossGBP * 0.24 : thresholdGBP * 0.24 + (grossGBP - thresholdGBP) * 0.47;
      break;
  }
  return { netIncome: grossGBP - taxAmount, effectiveRate: (taxAmount / grossGBP) * 100 };
}

function getVestedAmount(tranche: DeferredTranche, monthsElapsed: number): number {
  const { grossAmount, vestingLogic, vestingMonths } = tranche;
  if (monthsElapsed >= vestingMonths) return grossAmount;
  if (monthsElapsed <= 0) return 0;
  switch (vestingLogic) {
    case 'CLIFF': return 0;
    case 'LINEAR': return (grossAmount / vestingMonths) * monthsElapsed;
    case 'GRADED':
      if (monthsElapsed < 12) return 0;
      if (monthsElapsed < 24) return grossAmount * 0.25;
      if (monthsElapsed < 36) return grossAmount * 0.50;
      return grossAmount;
  }
}

function calculateForfeiture(tranches: DeferredTranche[]): number {
  const today = new Date();
  return tranches.reduce((sum, tranche) => {
    const monthsElapsed = Math.floor((today.getTime() - tranche.grantDate.getTime()) / (1000 * 60 * 60 * 24 * 30));
    return sum + (tranche.grossAmount - getVestedAmount(tranche, monthsElapsed));
  }, 0);
}

function calculateQuarterlyFlows(tranches: DeferredTranche[], jurisdiction: Jurisdiction) {
  const flows: { quarter: string; gross: number; net: number }[] = [];
  const today = new Date();
  for (let q = 0; q < 12; q++) {
    let quarterGross = 0;
    for (const tranche of tranches) {
      const monthsAtStart = Math.floor((today.getTime() - tranche.grantDate.getTime()) / (1000 * 60 * 60 * 24 * 30)) + q * 3;
      const vestedStart = getVestedAmount(tranche, monthsAtStart);
      const vestedEnd = getVestedAmount(tranche, monthsAtStart + 3);
      quarterGross += vestedEnd - vestedStart;
    }
    const taxResult = calculateTax(quarterGross, jurisdiction);
    flows.push({ quarter: `Q${q + 1}`, gross: quarterGross, net: taxResult.netIncome });
  }
  return flows;
}

const formatCurrency = (value: number, currency: CurrencyType): string => {
  const converted = value * CURRENCY_RATES[currency];
  const symbol = CURRENCY_SYMBOLS[currency];
  return converted >= 1000000 ? `${symbol}${(converted / 1000000).toFixed(1)}M` : `${symbol}${(converted / 1000).toFixed(0)}k`;
};

const formatGBP = (value: number): string => value >= 1000000 ? `£${(value / 1000000).toFixed(2)}M` : `£${(value / 1000).toFixed(0)}k`;

const calculateMarketMedian = (level: LevelType): number => {
  const midpoints = (Object.keys(COMP_DATA) as DeskType[]).map(desk => (COMP_DATA[desk][level].low + COMP_DATA[desk][level].high) / 2);
  midpoints.sort((a, b) => a - b);
  const mid = Math.floor(midpoints.length / 2);
  return midpoints.length % 2 !== 0 ? midpoints[mid] : (midpoints[mid - 1] + midpoints[mid]) / 2;
};

// ═══════════════════════════════════════════════════════════════════════════════
// UNIFIED COMP NEXUS COMPONENT
// ═══════════════════════════════════════════════════════════════════════════════

export const CompNexus: React.FC<CompNexusProps> = ({ onClose }) => {
  const insets = useSafeAreaInsets();

  // View mode toggle
  const [viewMode, setViewMode] = useState<ViewMode>('COMP');

  // Comp state
  const [selectedDesk, setSelectedDesk] = useState<DeskType>('EUR_IRS_TRADING');
  const [selectedLevel, setSelectedLevel] = useState<LevelType>('VP');
  const [selectedCurrency, setSelectedCurrency] = useState<CurrencyType>('USD');
  const [showDeskPicker, setShowDeskPicker] = useState(false);
  const [showLevelPicker, setShowLevelPicker] = useState(false);
  const [userCompInput, setUserCompInput] = useState<string>('');

  // Arb state
  const [jurisdiction, setJurisdiction] = useState<Jurisdiction>('LONDON');
  const [showJurisdictionPicker, setShowJurisdictionPicker] = useState(false);
  const [tranches, setTranches] = useState<DeferredTranche[]>([
    { id: '1', asset: 'CASH', grossAmount: 250000, grantDate: new Date(2024, 0, 1), vestingLogic: 'LINEAR', vestingMonths: 36 },
    { id: '2', asset: 'STOCK', grossAmount: 500000, grantDate: new Date(2024, 6, 1), vestingLogic: 'GRADED', vestingMonths: 36 },
  ]);
  const [showAddTranche, setShowAddTranche] = useState(false);
  const [newTranche, setNewTranche] = useState({ asset: 'CASH' as AssetType, grossAmount: '', vestingLogic: 'LINEAR' as VestingLogic });

  // Comp calculations
  const calculatedComp = useMemo(() => {
    const base = COMP_DATA[selectedDesk][selectedLevel];
    // Apply alpha median override for Director level on specific desks
    const alphaOverride = selectedLevel === 'DIRECTOR' ? ALPHA_MEDIAN_OVERRIDES[selectedDesk] : undefined;
    const median = alphaOverride ?? Math.round((base.low + base.high) / 2);
    return { low: base.low, median, high: base.high };
  }, [selectedDesk, selectedLevel]);

  const marketMedian = useMemo(() => calculateMarketMedian(selectedLevel), [selectedLevel]);

  const userPercentile = useMemo(() => {
    const userComp = parseInt(userCompInput.replace(/[^0-9]/g, ''), 10);
    if (!userComp || isNaN(userComp)) return null;
    const { low, median, high } = calculatedComp;
    if (userComp <= low) return Math.max(1, Math.round((userComp / low) * 25));
    if (userComp <= median) return Math.round(25 + ((userComp - low) / (median - low)) * 25);
    if (userComp <= high) return Math.round(50 + ((userComp - median) / (high - median)) * 25);
    return Math.min(99, Math.round(75 + ((userComp - high) / (high - median)) * 25));
  }, [userCompInput, calculatedComp]);

  // Arb calculations
  const totalGross = useMemo(() => tranches.reduce((sum, t) => sum + t.grossAmount, 0), [tranches]);
  const forfeiture = useMemo(() => calculateForfeiture(tranches), [tranches]);
  const quarterlyFlows = useMemo(() => calculateQuarterlyFlows(tranches, jurisdiction), [tranches, jurisdiction]);
  const total36MonthNet = useMemo(() => quarterlyFlows.reduce((sum, q) => sum + q.net, 0), [quarterlyFlows]);
  const londonNet = useMemo(() => calculateQuarterlyFlows(tranches, 'LONDON').reduce((sum, q) => sum + q.net, 0), [tranches]);
  const taxAlpha = total36MonthNet - londonNet;
  const maxQuarterNet = useMemo(() => Math.max(...quarterlyFlows.map(q => q.net), 1), [quarterlyFlows]);

  const addTranche = () => {
    if (!newTranche.grossAmount) return;
    setTranches([...tranches, { id: Date.now().toString(), asset: newTranche.asset, grossAmount: parseInt(newTranche.grossAmount, 10), grantDate: new Date(), vestingLogic: newTranche.vestingLogic, vestingMonths: 36 }]);
    setNewTranche({ asset: 'CASH', grossAmount: '', vestingLogic: 'LINEAR' });
    setShowAddTranche(false);
  };

  const getPercentileColor = (p: number) => p >= 50 ? COLORS.accent : COLORS.negative;

  return (
    <View style={styles.wrapper}>
      <ScrollView contentContainerStyle={[styles.scrollContent, { paddingBottom: insets.bottom + 24 }]} showsVerticalScrollIndicator={false}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.titleRow}>
          <DollarSign size={18} color={COLORS.accent} />
          <Text style={styles.title}>COMP NEXUS</Text>
        </View>
        <Pressable onPress={onClose} style={styles.closeButton} hitSlop={12}>
          <X size={20} color={COLORS.textMuted} />
        </Pressable>
      </View>

      {/* Mode Toggle */}
      <View style={styles.modeToggle}>
        <Pressable style={[styles.modeBtn, viewMode === 'COMP' && styles.modeBtnActive]} onPress={() => setViewMode('COMP')}>
          <DollarSign size={14} color={viewMode === 'COMP' ? COLORS.accent : COLORS.textMuted} />
          <Text style={[styles.modeBtnText, viewMode === 'COMP' && styles.modeBtnTextActive]}>BENCHMARKS</Text>
        </Pressable>
        <Pressable style={[styles.modeBtn, viewMode === 'ARB' && styles.modeBtnActive]} onPress={() => setViewMode('ARB')}>
          <Globe size={14} color={viewMode === 'ARB' ? COLORS.accent : COLORS.textMuted} />
          <Text style={[styles.modeBtnText, viewMode === 'ARB' && styles.modeBtnTextActive]}>TAX ARB</Text>
        </Pressable>
      </View>

      {viewMode === 'COMP' ? (
        <>
          {/* Currency Toggle */}
          <View style={styles.currencyRow}>
            {(['USD', 'GBP', 'EUR'] as CurrencyType[]).map(c => (
              <Pressable key={c} style={[styles.currencyBtn, selectedCurrency === c && styles.currencyBtnActive]} onPress={() => setSelectedCurrency(c)}>
                <Text style={[styles.currencyBtnText, selectedCurrency === c && styles.currencyBtnTextActive]}>{CURRENCY_SYMBOLS[c]} {c}</Text>
              </Pressable>
            ))}
          </View>

          {/* Desk Selector */}
          <View style={[styles.section, styles.dropdownSection]}>
            <Text style={styles.sectionLabel}>DESK</Text>
            <Pressable style={styles.selector} onPress={() => { setShowDeskPicker(!showDeskPicker); setShowLevelPicker(false); }}>
              <Text style={styles.selectorText}>{DESK_LABELS[selectedDesk]}</Text>
              <ChevronDown size={16} color={COLORS.accent} />
            </Pressable>
            {showDeskPicker && (
              <ScrollView style={styles.pickerDropdown} nestedScrollEnabled>
                {Object.entries(DESK_CATEGORIES).map(([category, desks]) => (
                  <View key={category}>
                    <Text style={styles.categoryHeader}>{category}</Text>
                    {desks.map(desk => (
                      <Pressable key={desk} style={[styles.pickerItem, selectedDesk === desk && styles.pickerItemActive]} onPress={() => { setSelectedDesk(desk); setShowDeskPicker(false); }}>
                        <Text style={[styles.pickerItemText, selectedDesk === desk && styles.pickerItemTextActive]}>{DESK_LABELS[desk]}</Text>
                      </Pressable>
                    ))}
                  </View>
                ))}
              </ScrollView>
            )}
          </View>

          {/* Level Selector */}
          <View style={styles.section}>
            <Text style={styles.sectionLabel}>LEVEL</Text>
            <Pressable style={styles.selector} onPress={() => { setShowLevelPicker(!showLevelPicker); setShowDeskPicker(false); }}>
              <Text style={styles.selectorText}>{LEVEL_LABELS[selectedLevel]}</Text>
              <ChevronDown size={16} color={COLORS.accent} />
            </Pressable>
            {showLevelPicker && (
              <View style={styles.pickerDropdownSmall}>
                {(Object.keys(LEVEL_LABELS) as LevelType[]).map(level => (
                  <Pressable key={level} style={[styles.pickerItem, selectedLevel === level && styles.pickerItemActive]} onPress={() => { setSelectedLevel(level); setShowLevelPicker(false); }}>
                    <Text style={[styles.pickerItemText, selectedLevel === level && styles.pickerItemTextActive]}>{LEVEL_LABELS[level]}</Text>
                  </Pressable>
                ))}
              </View>
            )}
          </View>

          {/* Comp Results - High Density Grid */}
          <View style={styles.resultsGrid}>
            <View style={styles.resultCell}>
              <Text style={styles.resultLabel}>LOW</Text>
              <Text style={styles.resultValue}>{formatCurrency(calculatedComp.low, selectedCurrency)}</Text>
            </View>
            <View style={[styles.resultCell, styles.resultCellMain]}>
              <Text style={styles.resultLabelMain}>MEDIAN</Text>
              <Text style={styles.resultValueMain}>{formatCurrency(calculatedComp.median, selectedCurrency)}</Text>
            </View>
            <View style={styles.resultCell}>
              <Text style={styles.resultLabel}>HIGH</Text>
              <Text style={styles.resultValue}>{formatCurrency(calculatedComp.high, selectedCurrency)}</Text>
            </View>
          </View>

          {/* Market Median */}
          <View style={styles.marketMedianRow}>
            <Text style={styles.marketMedianLabel}>Market Median ({LEVEL_LABELS[selectedLevel]})</Text>
            <Text style={styles.marketMedianValue}>{formatCurrency(marketMedian, selectedCurrency)}</Text>
          </View>

          {/* Your Comp Input */}
          <View style={styles.yourCompSection}>
            <View style={styles.yourCompHeader}>
              <User size={14} color={COLORS.accent} />
              <Text style={styles.yourCompTitle}>YOUR COMP</Text>
            </View>
            <View style={styles.inputRow}>
              <Text style={styles.inputSymbol}>{CURRENCY_SYMBOLS[selectedCurrency]}</Text>
              <TextInput style={styles.compInput} value={userCompInput} onChangeText={setUserCompInput} placeholder="Enter total comp" placeholderTextColor={COLORS.textMuted} keyboardType="numeric" maxLength={10} />
            </View>
            {userPercentile !== null && (
              <View style={styles.percentileRow}>
                <TrendingUp size={14} color={getPercentileColor(userPercentile)} />
                <Text style={[styles.percentileValue, { color: getPercentileColor(userPercentile) }]}>{userPercentile}th PERCENTILE</Text>
              </View>
            )}
          </View>
        </>
      ) : (
        <>
          {/* Jurisdiction Selector */}
          <View style={styles.section}>
            <Text style={styles.sectionLabel}>JURISDICTION</Text>
            <Pressable style={styles.jurisdictionSelector} onPress={() => setShowJurisdictionPicker(!showJurisdictionPicker)}>
              <Text style={styles.jurisdictionFlag}>{JURISDICTION_CONFIG[jurisdiction].flag}</Text>
              <View style={styles.jurisdictionInfo}>
                <Text style={styles.jurisdictionLabel}>{JURISDICTION_CONFIG[jurisdiction].label}</Text>
                <Text style={styles.jurisdictionRegime}>{JURISDICTION_CONFIG[jurisdiction].regime}</Text>
              </View>
              <ChevronDown size={16} color={COLORS.accent} />
            </Pressable>
            {showJurisdictionPicker && (
              <View style={styles.pickerDropdownSmall}>
                {(Object.keys(JURISDICTION_CONFIG) as Jurisdiction[]).map(j => (
                  <Pressable key={j} style={[styles.pickerItem, jurisdiction === j && styles.pickerItemActive]} onPress={() => { setJurisdiction(j); setShowJurisdictionPicker(false); }}>
                    <Text style={styles.pickerFlag}>{JURISDICTION_CONFIG[j].flag}</Text>
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.pickerItemText, jurisdiction === j && styles.pickerItemTextActive]}>{JURISDICTION_CONFIG[j].label}</Text>
                      <Text style={styles.pickerDesc}>{JURISDICTION_CONFIG[j].description}</Text>
                    </View>
                  </Pressable>
                ))}
              </View>
            )}
          </View>

          {/* Deferred Tranches */}
          <View style={styles.section}>
            <View style={styles.sectionHeaderRow}>
              <Text style={styles.sectionLabel}>DEFERRED TRANCHES</Text>
              <Pressable style={styles.addBtn} onPress={() => setShowAddTranche(!showAddTranche)}>
                <Plus size={12} color={COLORS.accent} />
                <Text style={styles.addBtnText}>ADD</Text>
              </Pressable>
            </View>

            {showAddTranche && (
              <View style={styles.addForm}>
                <View style={styles.formRow}>
                  {(['CASH', 'STOCK'] as AssetType[]).map(a => (
                    <Pressable key={a} style={[styles.formBtn, newTranche.asset === a && styles.formBtnActive]} onPress={() => setNewTranche({ ...newTranche, asset: a })}>
                      <Text style={[styles.formBtnText, newTranche.asset === a && styles.formBtnTextActive]}>{a}</Text>
                    </Pressable>
                  ))}
                </View>
                <TextInput style={styles.amountInput} placeholder="Gross Amount (£)" placeholderTextColor={COLORS.textMuted} value={newTranche.grossAmount} onChangeText={v => setNewTranche({ ...newTranche, grossAmount: v })} keyboardType="numeric" />
                <View style={styles.formRow}>
                  {(['LINEAR', 'GRADED', 'CLIFF'] as VestingLogic[]).map(v => (
                    <Pressable key={v} style={[styles.formBtn, newTranche.vestingLogic === v && styles.formBtnActive]} onPress={() => setNewTranche({ ...newTranche, vestingLogic: v })}>
                      <Text style={[styles.formBtnText, newTranche.vestingLogic === v && styles.formBtnTextActive]}>{v}</Text>
                    </Pressable>
                  ))}
                </View>
                <Pressable style={styles.confirmBtn} onPress={addTranche}>
                  <Text style={styles.confirmBtnText}>ADD TRANCHE</Text>
                </Pressable>
              </View>
            )}

            {tranches.map(t => (
              <View key={t.id} style={styles.trancheCard}>
                <View style={styles.trancheHeader}>
                  <Text style={styles.trancheAsset}>{t.asset}</Text>
                  <Text style={styles.trancheAmount}>{formatGBP(t.grossAmount)}</Text>
                  <Pressable onPress={() => setTranches(tranches.filter(x => x.id !== t.id))} hitSlop={8}>
                    <Trash2 size={14} color={COLORS.textMuted} />
                  </Pressable>
                </View>
                <Text style={styles.trancheDetail}>{t.vestingLogic} • {t.vestingMonths}mo • Grant: {t.grantDate.toLocaleDateString('en-GB', { month: 'short', year: 'numeric' })}</Text>
              </View>
            ))}
          </View>

          {/* Position Summary - High Density Grid */}
          <View style={styles.metricsGrid}>
            <View style={styles.metricCell}>
              <Text style={styles.metricLabel}>Total Gross</Text>
              <Text style={styles.metricValue}>{formatGBP(totalGross)}</Text>
            </View>
            <View style={styles.metricCell}>
              <View style={styles.metricLabelRow}>
                <AlertTriangle size={10} color={COLORS.negative} />
                <Text style={[styles.metricLabel, { color: COLORS.negative }]}>Forfeiture</Text>
              </View>
              <Text style={[styles.metricValue, { color: COLORS.negative }]}>-{formatGBP(forfeiture)}</Text>
            </View>
            <View style={[styles.metricCell, styles.metricCellFull]}>
              <Text style={styles.metricLabel}>36mo Net ({JURISDICTION_CONFIG[jurisdiction].label})</Text>
              <Text style={styles.metricValueLarge}>{formatGBP(total36MonthNet)}</Text>
            </View>
            {jurisdiction !== 'LONDON' && (
              <View style={[styles.metricCell, styles.metricCellFull]}>
                <View style={styles.metricLabelRow}>
                  <TrendingUp size={10} color={COLORS.accent} />
                  <Text style={[styles.metricLabel, { color: COLORS.accent }]}>Tax Alpha vs London</Text>
                </View>
                <Text style={[styles.metricValueLarge, { color: COLORS.accent }]}>+{formatGBP(taxAlpha)}</Text>
              </View>
            )}
          </View>

          {/* Quarterly Timeline */}
          <View style={styles.section}>
            <View style={styles.sectionHeaderRow}>
              <Calendar size={12} color={COLORS.accent} />
              <Text style={styles.sectionLabel}>36-MONTH LIQUIDITY</Text>
            </View>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chartScroll}>
              <View style={styles.chartContainer}>
                {quarterlyFlows.map(flow => (
                  <View key={flow.quarter} style={styles.chartBar}>
                    <Text style={styles.chartValue}>{flow.net > 0 ? formatGBP(flow.net) : '-'}</Text>
                    <View style={[styles.bar, { height: flow.net > 0 ? (flow.net / maxQuarterNet) * 80 : 2, backgroundColor: flow.net > 0 ? COLORS.accent : COLORS.border }]} />
                    <Text style={styles.chartLabel}>{flow.quarter}</Text>
                  </View>
                ))}
              </View>
            </ScrollView>
          </View>

          {/* Jurisdiction Comparison */}
          <View style={styles.comparisonGrid}>
            {(Object.keys(JURISDICTION_CONFIG) as Jurisdiction[]).map(j => {
              const flows = calculateQuarterlyFlows(tranches, j);
              const net = flows.reduce((sum, q) => sum + q.net, 0);
              const alpha = net - londonNet;
              const isActive = j === jurisdiction;
              return (
                <Pressable key={j} style={[styles.comparisonCard, isActive && styles.comparisonCardActive]} onPress={() => setJurisdiction(j)}>
                  <Text style={styles.comparisonFlag}>{JURISDICTION_CONFIG[j].flag}</Text>
                  <Text style={[styles.comparisonLabel, isActive && styles.comparisonLabelActive]}>{JURISDICTION_CONFIG[j].label}</Text>
                  <Text style={[styles.comparisonNet, isActive && styles.comparisonNetActive]}>{formatGBP(net)}</Text>
                  {j !== 'LONDON' && alpha > 0 && <Text style={styles.comparisonAlpha}>+{formatGBP(alpha)}</Text>}
                </Pressable>
              );
            })}
          </View>
        </>
      )}

      {/* Disclaimer */}
      <Text style={styles.disclaimer}>
        {viewMode === 'COMP'
          ? 'Compensation benchmarks derived from professional discernment and anonymized industry placements. Indicative ranges only.'
          : 'Indicative 2026 European Impatriate data; subject to residency requirements. Not tax advice.'}
      </Text>
      </ScrollView>
    </View>
  );
};

// ═══════════════════════════════════════════════════════════════════════════════
// STYLES - STRICT BLACK & GREEN
// ═══════════════════════════════════════════════════════════════════════════════

const styles = StyleSheet.create({
  wrapper: { flex: 1, backgroundColor: COLORS.background },
  scrollContent: { padding: 16 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingBottom: 12, borderBottomWidth: 1, borderBottomColor: COLORS.border, marginBottom: 12 },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  title: { fontFamily: 'monospace', fontSize: 16, fontWeight: '700', color: COLORS.accent, letterSpacing: 2 },
  closeButton: { padding: 8 },

  modeToggle: { flexDirection: 'row', gap: 8, marginBottom: 16 },
  modeBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingVertical: 12, borderWidth: 1, borderColor: COLORS.border },
  modeBtnActive: { borderColor: COLORS.accent, backgroundColor: '#001a10' },
  modeBtnText: { fontFamily: 'monospace', fontSize: 11, fontWeight: '700', color: COLORS.textMuted },
  modeBtnTextActive: { color: COLORS.accent },

  currencyRow: { flexDirection: 'row', gap: 8, marginBottom: 16 },
  currencyBtn: { flex: 1, paddingVertical: 10, alignItems: 'center', borderWidth: 1, borderColor: COLORS.border },
  currencyBtnActive: { borderColor: COLORS.accent, backgroundColor: '#001a10' },
  currencyBtnText: { fontFamily: 'monospace', fontSize: 11, fontWeight: '700', color: COLORS.textMuted },
  currencyBtnTextActive: { color: COLORS.accent },

  section: { marginBottom: 16 },
  dropdownSection: { zIndex: 100 },
  sectionLabel: { fontFamily: 'monospace', fontSize: 10, color: COLORS.textSecondary, letterSpacing: 1, marginBottom: 6 },
  sectionHeaderRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8, gap: 6 },

  selector: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: COLORS.cardBg, borderWidth: 1, borderColor: COLORS.border, paddingHorizontal: 12, minHeight: 44 },
  selectorText: { fontFamily: 'monospace', fontSize: 13, color: COLORS.textPrimary },

  pickerDropdown: { backgroundColor: COLORS.cardBg, borderWidth: 1, borderColor: COLORS.accent, borderTopWidth: 0, maxHeight: 240, zIndex: 100 },
  pickerDropdownSmall: { backgroundColor: COLORS.cardBg, borderWidth: 1, borderColor: COLORS.accent, borderTopWidth: 0 },
  categoryHeader: { fontFamily: 'monospace', fontSize: 9, color: COLORS.accent, letterSpacing: 1, paddingHorizontal: 12, paddingVertical: 8, backgroundColor: COLORS.backgroundAlt, borderBottomWidth: 1, borderBottomColor: COLORS.border },
  pickerItem: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, minHeight: 44, borderBottomWidth: 1, borderBottomColor: COLORS.border, gap: 8 },
  pickerItemActive: { backgroundColor: '#001a10' },
  pickerItemText: { fontFamily: 'monospace', fontSize: 12, color: COLORS.textSecondary },
  pickerItemTextActive: { color: COLORS.accent, fontWeight: '700' },
  pickerFlag: { fontSize: 18 },
  pickerDesc: { fontFamily: 'monospace', fontSize: 9, color: COLORS.textMuted },

  resultsGrid: { flexDirection: 'row', borderWidth: 1, borderColor: COLORS.borderHighlight, marginBottom: 12 },
  resultCell: { flex: 1, alignItems: 'center', paddingVertical: 12, borderRightWidth: 1, borderRightColor: COLORS.border },
  resultCellMain: { backgroundColor: '#001a10', borderRightColor: COLORS.borderHighlight },
  resultLabel: { fontFamily: 'monospace', fontSize: 9, color: COLORS.textMuted, marginBottom: 4 },
  resultLabelMain: { fontFamily: 'monospace', fontSize: 9, color: COLORS.accent, marginBottom: 4 },
  resultValue: { fontFamily: 'monospace', fontSize: 14, fontWeight: '700', color: COLORS.textSecondary },
  resultValueMain: { fontFamily: 'monospace', fontSize: 18, fontWeight: '700', color: COLORS.accent },

  marketMedianRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 10, borderWidth: 1, borderColor: COLORS.border, paddingHorizontal: 12, marginBottom: 16 },
  marketMedianLabel: { fontFamily: 'monospace', fontSize: 10, color: COLORS.textSecondary },
  marketMedianValue: { fontFamily: 'monospace', fontSize: 14, fontWeight: '700', color: COLORS.accent },

  yourCompSection: { borderWidth: 1, borderColor: COLORS.border, padding: 12, marginBottom: 16 },
  yourCompHeader: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 8 },
  yourCompTitle: { fontFamily: 'monospace', fontSize: 11, fontWeight: '700', color: COLORS.accent },
  inputRow: { flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.backgroundAlt, borderWidth: 1, borderColor: COLORS.border, paddingHorizontal: 12 },
  inputSymbol: { fontFamily: 'monospace', fontSize: 16, fontWeight: '700', color: COLORS.accent, marginRight: 4 },
  compInput: { flex: 1, fontFamily: 'monospace', fontSize: 16, fontWeight: '700', color: COLORS.textPrimary, minHeight: 44 },
  percentileRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, marginTop: 12, paddingTop: 12, borderTopWidth: 1, borderTopColor: COLORS.border },
  percentileValue: { fontFamily: 'monospace', fontSize: 16, fontWeight: '700' },

  jurisdictionSelector: { flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.cardBg, borderWidth: 1, borderColor: COLORS.border, padding: 12, gap: 12 },
  jurisdictionFlag: { fontSize: 24 },
  jurisdictionInfo: { flex: 1 },
  jurisdictionLabel: { fontFamily: 'monospace', fontSize: 14, fontWeight: '700', color: COLORS.accent },
  jurisdictionRegime: { fontFamily: 'monospace', fontSize: 10, color: COLORS.textMuted },

  addBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 8, paddingVertical: 4, borderWidth: 1, borderColor: COLORS.accent },
  addBtnText: { fontFamily: 'monospace', fontSize: 10, fontWeight: '700', color: COLORS.accent },

  addForm: { backgroundColor: COLORS.cardBg, borderWidth: 1, borderColor: COLORS.border, padding: 12, marginBottom: 12, gap: 10 },
  formRow: { flexDirection: 'row', gap: 8 },
  formBtn: { flex: 1, paddingVertical: 10, alignItems: 'center', borderWidth: 1, borderColor: COLORS.border },
  formBtnActive: { borderColor: COLORS.accent, backgroundColor: '#001a10' },
  formBtnText: { fontFamily: 'monospace', fontSize: 10, color: COLORS.textMuted },
  formBtnTextActive: { color: COLORS.accent, fontWeight: '700' },
  amountInput: { backgroundColor: COLORS.backgroundAlt, borderWidth: 1, borderColor: COLORS.border, paddingHorizontal: 12, minHeight: 44, fontFamily: 'monospace', fontSize: 14, color: COLORS.textPrimary },
  confirmBtn: { backgroundColor: COLORS.accent, paddingVertical: 12, alignItems: 'center' },
  confirmBtnText: { fontFamily: 'monospace', fontSize: 11, fontWeight: '700', color: COLORS.background },

  trancheCard: { backgroundColor: COLORS.cardBg, borderWidth: 1, borderColor: COLORS.border, padding: 12, marginBottom: 8 },
  trancheHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 4 },
  trancheAsset: { fontFamily: 'monospace', fontSize: 10, fontWeight: '700', color: COLORS.accent, backgroundColor: '#001a10', paddingHorizontal: 6, paddingVertical: 2 },
  trancheAmount: { fontFamily: 'monospace', fontSize: 16, fontWeight: '700', color: COLORS.accent, flex: 1, textAlign: 'right', marginRight: 12 },
  trancheDetail: { fontFamily: 'monospace', fontSize: 9, color: COLORS.textMuted },

  metricsGrid: { flexDirection: 'row', flexWrap: 'wrap', borderWidth: 1, borderColor: COLORS.borderHighlight, marginBottom: 16 },
  metricCell: { width: '50%', padding: 12, borderBottomWidth: 1, borderBottomColor: COLORS.border, borderRightWidth: 1, borderRightColor: COLORS.border },
  metricCellFull: { width: '100%', borderRightWidth: 0 },
  metricLabel: { fontFamily: 'monospace', fontSize: 9, color: COLORS.textMuted, marginBottom: 4 },
  metricLabelRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginBottom: 4 },
  metricValue: { fontFamily: 'monospace', fontSize: 14, fontWeight: '700', color: COLORS.textSecondary },
  metricValueLarge: { fontFamily: 'monospace', fontSize: 18, fontWeight: '700', color: COLORS.accent },

  chartScroll: { backgroundColor: COLORS.cardBg, borderWidth: 1, borderColor: COLORS.border, padding: 12 },
  chartContainer: { flexDirection: 'row', alignItems: 'flex-end', height: 120, gap: 6, paddingRight: 16 },
  chartBar: { alignItems: 'center', width: 44 },
  chartValue: { fontFamily: 'monospace', fontSize: 7, color: COLORS.accent, marginBottom: 4 },
  bar: { width: 24, minHeight: 2, borderTopLeftRadius: 2, borderTopRightRadius: 2 },
  chartLabel: { fontFamily: 'monospace', fontSize: 8, color: COLORS.textMuted, marginTop: 4 },

  comparisonGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 16 },
  comparisonCard: { flex: 1, minWidth: '45%', backgroundColor: COLORS.cardBg, borderWidth: 1, borderColor: COLORS.border, padding: 12, alignItems: 'center' },
  comparisonCardActive: { borderColor: COLORS.accent, borderWidth: 2 },
  comparisonFlag: { fontSize: 18, marginBottom: 4 },
  comparisonLabel: { fontFamily: 'monospace', fontSize: 10, color: COLORS.textMuted },
  comparisonLabelActive: { color: COLORS.accent, fontWeight: '700' },
  comparisonNet: { fontFamily: 'monospace', fontSize: 14, fontWeight: '700', color: COLORS.textSecondary, marginTop: 4 },
  comparisonNetActive: { color: COLORS.accent },
  comparisonAlpha: { fontFamily: 'monospace', fontSize: 10, fontWeight: '700', color: COLORS.accent, marginTop: 2 },

  disclaimer: { fontFamily: 'monospace', fontSize: 9, color: COLORS.textMuted, textAlign: 'center', lineHeight: 14, paddingVertical: 12 },
});
