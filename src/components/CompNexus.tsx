import React, { useState, useMemo } from 'react';
import { View, Text, StyleSheet, Pressable, ScrollView } from 'react-native';
import { DollarSign, MapPin, Award, AlertTriangle, X, ChevronDown } from 'lucide-react-native';

interface CompNexusProps {
  onClose: () => void;
}

// ═══════════════════════════════════════════════════════════════════════════════
// COMPENSATION DATA - 2026 EMEA FICC Benchmarks (GBP)
// Source: Professional headhunter market intelligence
// ═══════════════════════════════════════════════════════════════════════════════

type DeskType = 'EUR_IRS' | 'EGBS' | 'HF_SALES' | 'NON_LINEAR';
type LevelType = 'VP' | 'DIRECTOR' | 'MD';
type HubType = 'LONDON' | 'PARIS' | 'FRANKFURT';

interface CompRange {
  p25: number;
  p50: number;
  p75: number;
  sampleSize: number;
}

const DESK_LABELS: Record<DeskType, string> = {
  EUR_IRS: 'EUR IRS',
  EGBS: 'EGBs (Sovereigns)',
  HF_SALES: 'Hedge Fund Sales',
  NON_LINEAR: 'Non-Linear (Exotics)',
};

const LEVEL_LABELS: Record<LevelType, string> = {
  VP: 'Vice President',
  DIRECTOR: 'Director',
  MD: 'Managing Director',
};

const HUB_LABELS: Record<HubType, string> = {
  LONDON: 'London',
  PARIS: 'Paris',
  FRANKFURT: 'Frankfurt',
};

// Base compensation data (London baseline, GBP Total Comp)
const COMP_DATA: Record<DeskType, Record<LevelType, CompRange>> = {
  EUR_IRS: {
    VP: { p25: 280000, p50: 350000, p75: 420000, sampleSize: 45 },
    DIRECTOR: { p25: 440000, p50: 550000, p75: 680000, sampleSize: 32 },
    MD: { p25: 950000, p50: 1200000, p75: 1600000, sampleSize: 18 },
  },
  EGBS: {
    VP: { p25: 260000, p50: 320000, p75: 390000, sampleSize: 38 },
    DIRECTOR: { p25: 380000, p50: 480000, p75: 580000, sampleSize: 25 },
    MD: { p25: 800000, p50: 1000000, p75: 1350000, sampleSize: 12 },
  },
  HF_SALES: {
    VP: { p25: 320000, p50: 400000, p75: 520000, sampleSize: 28 },
    DIRECTOR: { p25: 520000, p50: 650000, p75: 850000, sampleSize: 22 },
    MD: { p25: 1200000, p50: 1500000, p75: 2100000, sampleSize: 14 },
  },
  NON_LINEAR: {
    VP: { p25: 360000, p50: 450000, p75: 560000, sampleSize: 22 },
    DIRECTOR: { p25: 600000, p50: 750000, p75: 920000, sampleSize: 15 },
    MD: { p25: 1600000, p50: 2000000, p75: 2800000, sampleSize: 8 },
  },
};

// Hub premium multipliers (London = baseline)
const HUB_PREMIUMS: Record<HubType, number> = {
  LONDON: 1.0,
  PARIS: 0.90,  // -10% vs London
  FRANKFURT: 0.95, // -5% vs London
};

// Elite boutique/top-tier pod bonus multiplier
const ELITE_MULTIPLIER = 1.25;

const COLORS = {
  background: '#000000',
  cardBg: '#0a0a0a',
  lime: '#32CD32',
  amber: '#FFBF00',
  dimGray: '#696969',
  cyan: '#00FFFF',
  magenta: '#FF00FF',
  orange: '#FF8C00',
  yellow: '#FFD700',
  red: '#FF4444',
};

const formatGBP = (value: number): string => {
  if (value >= 1000000) {
    return `£${(value / 1000000).toFixed(1)}M`;
  }
  return `£${(value / 1000).toFixed(0)}k`;
};

export const CompNexus: React.FC<CompNexusProps> = ({ onClose }) => {
  const [selectedDesk, setSelectedDesk] = useState<DeskType>('EUR_IRS');
  const [selectedLevel, setSelectedLevel] = useState<LevelType>('VP');
  const [selectedHub, setSelectedHub] = useState<HubType>('LONDON');
  const [isElite, setIsElite] = useState(false);
  const [showDeskPicker, setShowDeskPicker] = useState(false);
  const [showLevelPicker, setShowLevelPicker] = useState(false);

  const calculatedComp = useMemo(() => {
    const baseComp = COMP_DATA[selectedDesk][selectedLevel];
    const hubMultiplier = HUB_PREMIUMS[selectedHub];
    const eliteMultiplier = isElite ? ELITE_MULTIPLIER : 1.0;
    const totalMultiplier = hubMultiplier * eliteMultiplier;

    return {
      p25: Math.round(baseComp.p25 * totalMultiplier),
      p50: Math.round(baseComp.p50 * totalMultiplier),
      p75: Math.round(baseComp.p75 * totalMultiplier),
      sampleSize: baseComp.sampleSize,
    };
  }, [selectedDesk, selectedLevel, selectedHub, isElite]);

  const isThinData = calculatedComp.sampleSize < 5;

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <View style={styles.titleRow}>
          <DollarSign size={18} color={COLORS.lime} />
          <Text style={styles.title}>COMP NEXUS</Text>
        </View>
        <Pressable onPress={onClose} style={styles.closeButton}>
          <X size={20} color={COLORS.dimGray} />
        </Pressable>
      </View>

      <Text style={styles.subtitle}>2026 EMEA FICC Benchmarks</Text>

      {/* Desk Selector */}
      <View style={styles.section}>
        <Text style={styles.sectionLabel}>DESK</Text>
        <Pressable
          style={styles.selector}
          onPress={() => setShowDeskPicker(!showDeskPicker)}
        >
          <Text style={styles.selectorText}>{DESK_LABELS[selectedDesk]}</Text>
          <ChevronDown size={16} color={COLORS.lime} />
        </Pressable>
        {showDeskPicker && (
          <View style={styles.pickerDropdown}>
            {(Object.keys(DESK_LABELS) as DeskType[]).map((desk) => (
              <Pressable
                key={desk}
                style={[styles.pickerItem, selectedDesk === desk && styles.pickerItemActive]}
                onPress={() => { setSelectedDesk(desk); setShowDeskPicker(false); }}
              >
                <Text style={[styles.pickerItemText, selectedDesk === desk && styles.pickerItemTextActive]}>
                  {DESK_LABELS[desk]}
                </Text>
              </Pressable>
            ))}
          </View>
        )}
      </View>

      {/* Level Selector */}
      <View style={styles.section}>
        <Text style={styles.sectionLabel}>LEVEL</Text>
        <Pressable
          style={styles.selector}
          onPress={() => setShowLevelPicker(!showLevelPicker)}
        >
          <Text style={styles.selectorText}>{LEVEL_LABELS[selectedLevel]}</Text>
          <ChevronDown size={16} color={COLORS.lime} />
        </Pressable>
        {showLevelPicker && (
          <View style={styles.pickerDropdown}>
            {(Object.keys(LEVEL_LABELS) as LevelType[]).map((level) => (
              <Pressable
                key={level}
                style={[styles.pickerItem, selectedLevel === level && styles.pickerItemActive]}
                onPress={() => { setSelectedLevel(level); setShowLevelPicker(false); }}
              >
                <Text style={[styles.pickerItemText, selectedLevel === level && styles.pickerItemTextActive]}>
                  {LEVEL_LABELS[level]}
                </Text>
              </Pressable>
            ))}
          </View>
        )}
      </View>

      {/* Hub Selector */}
      <View style={styles.section}>
        <Text style={styles.sectionLabel}>
          <MapPin size={10} color={COLORS.cyan} /> HUB
        </Text>
        <View style={styles.hubRow}>
          {(Object.keys(HUB_LABELS) as HubType[]).map((hub) => (
            <Pressable
              key={hub}
              style={[styles.hubButton, selectedHub === hub && styles.hubButtonActive]}
              onPress={() => setSelectedHub(hub)}
            >
              <Text style={[styles.hubButtonText, selectedHub === hub && styles.hubButtonTextActive]}>
                {HUB_LABELS[hub]}
              </Text>
              {hub !== 'LONDON' && (
                <Text style={styles.hubPremium}>
                  {hub === 'PARIS' ? '-10%' : '-5%'}
                </Text>
              )}
            </Pressable>
          ))}
        </View>
      </View>

      {/* Elite Toggle */}
      <View style={styles.section}>
        <Pressable
          style={[styles.eliteToggle, isElite && styles.eliteToggleActive]}
          onPress={() => setIsElite(!isElite)}
        >
          <Award size={14} color={isElite ? COLORS.yellow : COLORS.dimGray} />
          <Text style={[styles.eliteText, isElite && styles.eliteTextActive]}>
            T1 Bank High Performer
          </Text>
          <Text style={styles.eliteBonus}>+25% bonus</Text>
        </Pressable>
      </View>

      {/* Results Card */}
      <View style={styles.resultsCard}>
        <Text style={styles.resultsTitle}>TOTAL COMPENSATION (GBP)</Text>

        {isThinData && (
          <View style={styles.warningBanner}>
            <AlertTriangle size={12} color={COLORS.amber} />
            <Text style={styles.warningText}>
              Thin data (n={'<'}5) - treat as indicative only
            </Text>
          </View>
        )}

        <View style={styles.quartilesRow}>
          <View style={styles.quartileItem}>
            <Text style={styles.quartileLabel}>25th</Text>
            <Text style={styles.quartileValue}>{formatGBP(calculatedComp.p25)}</Text>
          </View>
          <View style={[styles.quartileItem, styles.quartileItemMain]}>
            <Text style={styles.quartileLabelMain}>MEDIAN</Text>
            <Text style={styles.quartileValueMain}>{formatGBP(calculatedComp.p50)}</Text>
          </View>
          <View style={styles.quartileItem}>
            <Text style={styles.quartileLabel}>75th</Text>
            <Text style={styles.quartileValue}>{formatGBP(calculatedComp.p75)}</Text>
          </View>
        </View>

        {/* Visual Range Bar */}
        <View style={styles.rangeBarContainer}>
          <View style={styles.rangeBar}>
            <View style={[styles.rangeSegment, styles.rangeSegmentLow]} />
            <View style={[styles.rangeSegment, styles.rangeSegmentMid]} />
            <View style={[styles.rangeSegment, styles.rangeSegmentHigh]} />
          </View>
          <View style={styles.rangeLabels}>
            <Text style={styles.rangeLabel}>{formatGBP(calculatedComp.p25)}</Text>
            <Text style={styles.rangeLabel}>{formatGBP(calculatedComp.p75)}</Text>
          </View>
        </View>

        <Text style={styles.sampleSize}>
          Sample size: n={calculatedComp.sampleSize}
        </Text>
      </View>

      {/* Market Color */}
      <View style={styles.marketColor}>
        <Text style={styles.marketColorTitle}>MARKET COLOR</Text>
        <Text style={styles.marketColorText}>
          {selectedDesk === 'EUR_IRS' && 'Retention pressure high in EUR IRS as pod shops continue aggressive poaching. Base salaries holding but bonus expectations up 15-20% YoY.'}
          {selectedDesk === 'EGBS' && 'EGB desks seeing consolidation. Top performers commanding premium as flow desks shrink. Paris emerging as cost-effective alternative.'}
          {selectedDesk === 'HF_SALES' && 'HF Sales seeing strong demand. Candidates with multi-strat pod relationships at premium. Bonus skew increasing vs base.'}
          {selectedDesk === 'NON_LINEAR' && 'Exotics talent scarce. Quant-heavy profiles commanding top quartile. Retention packages becoming standard for key risk-takers.'}
        </Text>
      </View>

      <View style={styles.disclaimer}>
        <Text style={styles.disclaimerText}>
          Data reflects EMEA market intelligence. Individual outcomes vary based on P&L attribution, tenure, and market conditions.
        </Text>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
    padding: 16,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#1a1a1a',
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  title: {
    fontFamily: 'monospace',
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.lime,
    letterSpacing: 2,
  },
  subtitle: {
    fontFamily: 'monospace',
    fontSize: 10,
    color: COLORS.dimGray,
    marginBottom: 16,
  },
  closeButton: {
    padding: 4,
  },
  section: {
    marginBottom: 16,
  },
  sectionLabel: {
    fontFamily: 'monospace',
    fontSize: 10,
    color: COLORS.dimGray,
    marginBottom: 6,
    letterSpacing: 1,
  },
  selector: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: COLORS.cardBg,
    borderWidth: 1,
    borderColor: '#333',
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  selectorText: {
    fontFamily: 'monospace',
    fontSize: 13,
    color: COLORS.lime,
  },
  pickerDropdown: {
    backgroundColor: COLORS.cardBg,
    borderWidth: 1,
    borderColor: '#333',
    borderTopWidth: 0,
  },
  pickerItem: {
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#1a1a1a',
  },
  pickerItemActive: {
    backgroundColor: '#0a1a0a',
  },
  pickerItemText: {
    fontFamily: 'monospace',
    fontSize: 12,
    color: COLORS.dimGray,
  },
  pickerItemTextActive: {
    color: COLORS.lime,
  },
  hubRow: {
    flexDirection: 'row',
    gap: 8,
  },
  hubButton: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 10,
    backgroundColor: COLORS.cardBg,
    borderWidth: 1,
    borderColor: '#333',
  },
  hubButtonActive: {
    borderColor: COLORS.cyan,
    backgroundColor: '#0a1a1a',
  },
  hubButtonText: {
    fontFamily: 'monospace',
    fontSize: 11,
    color: COLORS.dimGray,
  },
  hubButtonTextActive: {
    color: COLORS.cyan,
  },
  hubPremium: {
    fontFamily: 'monospace',
    fontSize: 9,
    color: COLORS.dimGray,
    marginTop: 2,
  },
  eliteToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.cardBg,
    borderWidth: 1,
    borderColor: '#333',
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  eliteToggleActive: {
    borderColor: COLORS.yellow,
    backgroundColor: '#1a1a0a',
  },
  eliteText: {
    fontFamily: 'monospace',
    fontSize: 11,
    color: COLORS.dimGray,
    flex: 1,
  },
  eliteTextActive: {
    color: COLORS.yellow,
  },
  eliteBonus: {
    fontFamily: 'monospace',
    fontSize: 9,
    color: COLORS.yellow,
  },
  resultsCard: {
    backgroundColor: COLORS.cardBg,
    borderWidth: 1,
    borderColor: COLORS.lime,
    padding: 16,
    marginBottom: 16,
  },
  resultsTitle: {
    fontFamily: 'monospace',
    fontSize: 10,
    color: COLORS.dimGray,
    letterSpacing: 1,
    marginBottom: 12,
    textAlign: 'center',
  },
  warningBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#1a1500',
    padding: 8,
    marginBottom: 12,
  },
  warningText: {
    fontFamily: 'monospace',
    fontSize: 10,
    color: COLORS.amber,
  },
  quartilesRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginBottom: 16,
  },
  quartileItem: {
    alignItems: 'center',
  },
  quartileItemMain: {
    borderLeftWidth: 1,
    borderRightWidth: 1,
    borderColor: '#333',
    paddingHorizontal: 20,
  },
  quartileLabel: {
    fontFamily: 'monospace',
    fontSize: 9,
    color: COLORS.dimGray,
    marginBottom: 4,
  },
  quartileLabelMain: {
    fontFamily: 'monospace',
    fontSize: 9,
    color: COLORS.lime,
    marginBottom: 4,
  },
  quartileValue: {
    fontFamily: 'monospace',
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.dimGray,
  },
  quartileValueMain: {
    fontFamily: 'monospace',
    fontSize: 22,
    fontWeight: '700',
    color: COLORS.lime,
  },
  rangeBarContainer: {
    marginBottom: 12,
  },
  rangeBar: {
    flexDirection: 'row',
    height: 8,
    backgroundColor: '#1a1a1a',
    overflow: 'hidden',
  },
  rangeSegment: {
    flex: 1,
  },
  rangeSegmentLow: {
    backgroundColor: COLORS.dimGray,
  },
  rangeSegmentMid: {
    backgroundColor: COLORS.lime,
  },
  rangeSegmentHigh: {
    backgroundColor: COLORS.cyan,
  },
  rangeLabels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 4,
  },
  rangeLabel: {
    fontFamily: 'monospace',
    fontSize: 9,
    color: COLORS.dimGray,
  },
  sampleSize: {
    fontFamily: 'monospace',
    fontSize: 9,
    color: COLORS.dimGray,
    textAlign: 'center',
  },
  marketColor: {
    backgroundColor: COLORS.cardBg,
    borderWidth: 1,
    borderColor: '#333',
    padding: 12,
    marginBottom: 16,
  },
  marketColorTitle: {
    fontFamily: 'monospace',
    fontSize: 10,
    color: COLORS.orange,
    letterSpacing: 1,
    marginBottom: 8,
  },
  marketColorText: {
    fontFamily: 'monospace',
    fontSize: 11,
    color: COLORS.dimGray,
    lineHeight: 16,
  },
  disclaimer: {
    paddingVertical: 12,
    marginBottom: 40,
  },
  disclaimerText: {
    fontFamily: 'monospace',
    fontSize: 9,
    color: '#444',
    textAlign: 'center',
    lineHeight: 14,
  },
});
