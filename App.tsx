import React, { useMemo, useState } from 'react';
import { SafeAreaView, StatusBar, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useSentinelController } from './src/hooks/useSentinelController';
import { DashboardScreen } from './src/screens/DashboardScreen';
import { ConnectionScreen } from './src/screens/ConnectionScreen';
import { MapScreen } from './src/screens/MapScreen';
import { CameraAIScreen } from './src/screens/CameraAIScreen';
import { CommunityScreen } from './src/screens/CommunityScreen';
import { LiveIntelligenceScreen } from './src/screens/LiveIntelligenceScreen';
import { FloatingAI } from './src/components/FloatingAI';
import { SettingsScreen } from './src/screens/SettingsScreen';
import { colors } from './src/theme';

type TabKey = 'home' | 'map' | 'camera' | 'live' | 'connect' | 'community' | 'settings';

// Short codes instead of emoji — reads like a control-panel strip
// rather than a stock icon row.
const TABS: { key: TabKey; label: string; code: string }[] = [
  { key: 'home', label: 'Home', code: 'HM' },
  { key: 'map', label: 'Map', code: 'MP' },
  { key: 'camera', label: 'AR Cam', code: 'CM' },
  { key: 'live', label: 'Live Intel', code: 'LI' },
  { key: 'connect', label: 'Hardware', code: 'IP' },
  { key: 'community', label: 'Community', code: 'CO' },
  { key: 'settings', label: 'Settings', code: 'ST' }
];

export default function App() {
  const controller = useSentinelController();
  const [tab, setTab] = useState<TabKey>('home');

  const screen = useMemo(() => {
    switch (tab) {
      case 'map': return <MapScreen controller={controller} />;
      case 'camera': return <CameraAIScreen controller={controller} />;
      case 'live': return <LiveIntelligenceScreen controller={controller} />;
      case 'connect': return <ConnectionScreen controller={controller} />;
      case 'community': return <CommunityScreen controller={controller} />;
      case 'settings': return <SettingsScreen controller={controller} />;
      default: return <DashboardScreen controller={controller} />;
    }
  }, [controller, tab]);

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle="light-content" backgroundColor={colors.bg} />
      <View style={styles.root}>{screen}</View>
      <FloatingAI controller={controller} />
      <View style={styles.tabBar}>
        {TABS.map(item => {
          const active = item.key === tab;
          return (
            <TouchableOpacity key={item.key} style={styles.tab} activeOpacity={0.75} onPress={() => setTab(item.key)}>
              <View style={[styles.indicator, active && styles.indicatorActive]} />
              <View style={[styles.codeBadge, active && styles.codeBadgeActive]}>
                <Text style={[styles.codeText, active && styles.codeTextActive]}>{item.code}</Text>
              </View>
              <Text style={[styles.tabText, active && styles.activeTabText]} numberOfLines={1}>{item.label}</Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  root: { flex: 1, backgroundColor: colors.bg },
  tabBar: {
    flexDirection: 'row',
    backgroundColor: colors.panel,
    borderTopWidth: 1,
    borderTopColor: colors.line,
    paddingTop: 6,
    paddingBottom: 10
  },
  tab: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'flex-start',
    paddingVertical: 4
  },
  indicator: {
    height: 2,
    width: 18,
    borderRadius: 2,
    backgroundColor: 'transparent',
    marginBottom: 6
  },
  indicatorActive: { backgroundColor: colors.primary },
  codeBadge: {
    width: 26,
    height: 26,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: colors.line,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4
  },
  codeBadgeActive: { borderColor: colors.primary, backgroundColor: 'rgba(232,163,61,0.12)' },
  codeText: { color: colors.muted, fontSize: 10, fontWeight: '800', letterSpacing: 0.4 },
  codeTextActive: { color: colors.primary },
  tabText: { color: colors.muted, fontSize: 9.5, fontWeight: '600' },
  activeTabText: { color: colors.text, fontWeight: '700' }
});
