import { AccessibleText as Text } from '../../components/AccessibleText';
import React, { useEffect, useRef, useState } from 'react';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Alert, Animated as NativeAnimated, Easing, Pressable, StyleSheet, View } from 'react-native';
import Animated, { FadeIn, useReducedMotion } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors, spacing } from '../../theme/palette';
import type { TravelerStackParamList, TravelerTab } from '../../types';
import { useAuth } from '../../contexts/AuthContext';
import { subscribeUnreadNotifications } from '../../services/socialService';
import { friendlyFirebaseError } from '../../utils/firebaseErrors';
import { ExploreScreen } from './ExploreScreen';
import { HomeScreen } from './HomeScreen';
import { ProfileScreen } from './ProfileScreen';
import { NotificationsScreen } from '../shared/NotificationsScreen';
import Svg, { Circle, Path } from 'react-native-svg';

const tabs: { key: TravelerTab; label: string }[] = [
  { key: 'Home', label: 'Início' }, { key: 'Explore', label: 'Explorar' },
  { key: 'Create', label: 'Criar' }, { key: 'Notifications', label: 'Avisos' },
  { key: 'Profile', label: 'Perfil' },
];

function TabIcon({ name, active, animationTrigger, reducedMotion }: { name: TravelerTab; active: boolean; animationTrigger: number; reducedMotion: boolean }) {
  const motion = useRef(new NativeAnimated.Value(0)).current;
  const stroke = name === 'Create' ? colors.ink : active ? colors.mossDark : colors.inkSoft;
  const common = { stroke, strokeWidth: 2, fill: 'none' as const, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };
  useEffect(() => {
    if (animationTrigger === 0 || reducedMotion) return;
    motion.stopAnimation();
    motion.setValue(0);
    if (name === 'Notifications') {
      NativeAnimated.sequence([
        NativeAnimated.timing(motion, { toValue: .2, duration: 55, useNativeDriver: true }),
        NativeAnimated.timing(motion, { toValue: .4, duration: 65, useNativeDriver: true }),
        NativeAnimated.timing(motion, { toValue: .6, duration: 65, useNativeDriver: true }),
        NativeAnimated.timing(motion, { toValue: .8, duration: 65, useNativeDriver: true }),
        NativeAnimated.timing(motion, { toValue: 1, duration: 70, useNativeDriver: true }),
      ]).start(({ finished }) => { if (finished) motion.setValue(0); });
    } else if (name === 'Explore') {
      NativeAnimated.timing(motion, { toValue: 1, duration: 460, easing: Easing.out(Easing.cubic), useNativeDriver: true })
        .start(({ finished }) => { if (finished) motion.setValue(0); });
    } else {
      NativeAnimated.sequence([
        NativeAnimated.timing(motion, { toValue: .5, duration: 130, easing: Easing.out(Easing.quad), useNativeDriver: true }),
        NativeAnimated.spring(motion, { toValue: 0, speed: 20, bounciness: name === 'Create' ? 16 : 12, useNativeDriver: true }),
      ]).start();
    }
  }, [animationTrigger, motion, name, reducedMotion]);
  const rotation = name === 'Explore'
    ? motion.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] })
    : name === 'Notifications'
      ? motion.interpolate({ inputRange: [0, .2, .4, .6, .8, 1], outputRange: ['0deg', '-17deg', '15deg', '-13deg', '9deg', '0deg'] })
      : '0deg';
  const scale = motion.interpolate({ inputRange: [0, .5, 1], outputRange: [1, name === 'Create' ? 1.32 : name === 'Profile' ? 1.14 : 1.12, 1] });
  const translateY = motion.interpolate({ inputRange: [0, .5, 1], outputRange: [0, name === 'Create' ? -3 : -6, 0] });
  const animatedStyle = {
    transform: name === 'Explore' || name === 'Notifications'
      ? [{ rotate: rotation }]
      : [{ translateY }, { scale }],
  };
  return (
    <NativeAnimated.View style={animatedStyle}>
      <Svg width={24} height={24} viewBox="0 0 24 24">{name === 'Home' ? <><Path {...common} d="M3 11.5 12 4l9 7.5" /><Path {...common} d="M5.5 10v10h13V10" /></> : name === 'Explore' ? <><Circle {...common} cx="10.5" cy="10.5" r="6.5" /><Path {...common} d="m15.5 15.5 4.5 4.5" /></> : name === 'Create' ? <><Path {...common} d="M12 5v14M5 12h14" /></> : name === 'Notifications' ? <><Path {...common} d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9" /><Path {...common} d="M10 21h4" /></> : <><Circle {...common} cx="12" cy="8" r="4" /><Path {...common} d="M4.5 21c.7-5 3.2-7 7.5-7s6.8 2 7.5 7" /></>}</Svg>
    </NativeAnimated.View>
  );
}

export function TravelerTabsScreen({ route }: { route: { params?: { initialTab?: TravelerTab } } }) {
  const navigation = useNavigation<NativeStackNavigationProp<TravelerStackParamList>>();
  const { account } = useAuth();
  const reducedMotion = useReducedMotion();
  const [active, setActive] = useState<TravelerTab>(route.params?.initialTab ?? 'Home');
  const [hasUnreadNotifications, setHasUnreadNotifications] = useState(false);
  const [animationTriggers, setAnimationTriggers] = useState<Record<TravelerTab, number>>({ Home: 0, Explore: 0, Create: 0, Notifications: 0, Profile: 0 });
  const previousUnreadCount = useRef(0);
  useEffect(() => {
    if (!account?.uid) return;
    previousUnreadCount.current = 0;
    return subscribeUnreadNotifications(account.uid, (hasUnread, unreadCount) => {
      setHasUnreadNotifications(hasUnread);
      if (unreadCount > previousUnreadCount.current) {
        setAnimationTriggers((triggers) => ({ ...triggers, Notifications: triggers.Notifications + 1 }));
      }
      previousUnreadCount.current = unreadCount;
    }, (error) => Alert.alert('Notificações', friendlyFirebaseError(error)));
  }, [account?.uid]);
  const changeTab = (tab: TravelerTab) => {
    setAnimationTriggers((triggers) => ({ ...triggers, [tab]: triggers[tab] + 1 }));
    if (tab === 'Create') { navigation.navigate('CreateMemory'); return; }
    setActive(tab);
  };
  const content = active === 'Home' ? <HomeScreen onTab={changeTab} onCreate={() => navigation.navigate('CreateMemory')} /> : active === 'Explore' ? <ExploreScreen /> : active === 'Notifications' ? <NotificationsScreen /> : <ProfileScreen />;
  return (
    <View style={styles.container}>
      <Animated.View key={active} entering={reducedMotion ? undefined : FadeIn.duration(180)} style={styles.content}>{content}</Animated.View>
      <SafeAreaView edges={['bottom', 'left', 'right']} style={styles.dock}>
        <View style={styles.tabBar}>
          {tabs.map((tab) => (
            <Pressable
              key={tab.key}
              onPress={() => changeTab(tab.key)}
              accessibilityRole="tab"
              accessibilityState={{ selected: active === tab.key }}
              style={({ pressed }) => [styles.tab, pressed && styles.pressed]}
            >
              <View style={[styles.icon, active === tab.key && styles.activeIcon, tab.key === 'Create' && styles.createIcon]}>
                <TabIcon name={tab.key} active={active === tab.key} animationTrigger={animationTriggers[tab.key]} reducedMotion={Boolean(reducedMotion)} />
                {tab.key === 'Notifications' && hasUnreadNotifications ? <View style={styles.notificationDot} accessibilityLabel="Notificações não lidas" /> : null}
              </View>
              <Text style={[styles.label, active === tab.key && styles.active]}>{tab.label}</Text>
            </Pressable>
          ))}
        </View>
      </SafeAreaView>
    </View>
  );
}
const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.paper },
  content: { flex: 1 },
  dock: { backgroundColor: colors.paperLight, borderTopWidth: 2, borderColor: colors.ink },
  tabBar: { width: '100%', maxWidth: 620, alignSelf: 'center', flexDirection: 'row', paddingHorizontal: spacing.xs, paddingVertical: 5 },
  tab: { flex: 1, minHeight: 57, alignItems: 'center', justifyContent: 'center', gap: 4 },
  icon: { width: 46, height: 32, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  notificationDot: { position: 'absolute', top: 0, right: 4, width: 10, height: 10, borderRadius: 5, backgroundColor: colors.terracotta, borderWidth: 1, borderColor: colors.paperLight },
  activeIcon: { backgroundColor: colors.lavender },
  createIcon: { backgroundColor: colors.lime, borderWidth: 1, borderColor: colors.ink, borderRadius: 8, transform: [{ rotate: '-6deg' }] },
  label: { color: colors.inkSoft, fontSize: 11, fontWeight: '600', textAlign: 'center' },
  active: { color: colors.mossDark, fontWeight: '800' },
  pressed: { opacity: 0.65 },
});
