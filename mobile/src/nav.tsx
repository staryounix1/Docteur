import React from 'react';
import { Pressable, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useStore } from './store';
import { Txt } from './components';
import { font, radius, space } from './theme';

type Item = { screen: string; label: string; icon: keyof typeof Ionicons.glyphMap };

const patient: Item[] = [
  { screen: 'patient-home', label: 'الرئيسية', icon: 'home-outline' },
  { screen: 'booking', label: 'المواعيد', icon: 'calendar-outline' },
  { screen: 'record', label: 'الملف', icon: 'folder-open-outline' },
  { screen: 'prescriptions', label: 'الوصفة', icon: 'medkit-outline' },
  { screen: 'labs', label: 'الأرشيف', icon: 'flask-outline' },
];

const doctor: Item[] = [
  { screen: 'doctor-home', label: 'لوحة الطبيب', icon: 'grid-outline' },
  { screen: 'consultation', label: 'الكشف', icon: 'create-outline' },
  { screen: 'finance', label: 'المالية', icon: 'cash-outline' },
  { screen: 'followup', label: 'المتابعة', icon: 'chatbubbles-outline' },
  { screen: 'security', label: 'الأمان', icon: 'shield-checkmark-outline' },
];

const reception: Item[] = [
  { screen: 'reception', label: 'الاستقبال', icon: 'people-outline' },
  { screen: 'doctor-home', label: 'لوحة الطبيب', icon: 'grid-outline' },
  { screen: 'followup', label: 'المتابعة', icon: 'chatbubbles-outline' },
  { screen: 'security', label: 'الأمان', icon: 'shield-checkmark-outline' },
];

export function BottomTabs({ role, active }: { role: 'patient' | 'doctor' | 'receptionist'; active: string }) {
  const { pal, t, go, setRole } = useStore();
  const insets = useSafeAreaInsets();
  const items = role === 'patient' ? patient : role === 'doctor' ? doctor : reception;

  return (
    <View style={{
      flexDirection: 'row', backgroundColor: pal.surface, borderTopWidth: 1, borderTopColor: pal.outlineVariant,
      paddingTop: 6, paddingBottom: Math.max(insets.bottom, 6),
    }}>
      {items.map((it) => {
        const on = active === it.screen;
        return (
          <Pressable
            key={it.screen}
            onPress={() => {
              if (it.screen === 'doctor-home') setRole('doctor');
              if (it.screen === 'reception') setRole('receptionist');
              go(it.screen);
            }}
            style={{ flex: 1, alignItems: 'center', gap: 2, paddingVertical: 4 }}
          >
            <View style={{
              backgroundColor: on ? pal.primaryContainer : 'transparent',
              paddingHorizontal: 12, paddingVertical: 3, borderRadius: radius.full,
            }}>
              <Ionicons name={it.icon} size={20} color={on ? '#FFFFFF' : pal.textVariant} />
            </View>
            <Txt size={font.tiny} center color={on ? pal.text : pal.textVariant} weight={on ? '700' : '400'}>{t(it.label)}</Txt>
          </Pressable>
        );
      })}
    </View>
  );
}

export function RoleSwitch() {
  const { role, setRole, go, pal, t } = useStore();
  const roles: { key: 'patient' | 'doctor' | 'receptionist'; label: string; screen: string }[] = [
    { key: 'patient', label: 'مريض', screen: 'patient-home' },
    { key: 'doctor', label: 'طبيب', screen: 'doctor-home' },
    { key: 'receptionist', label: 'استقبال', screen: 'reception' },
  ];
  return (
    <View style={{ flexDirection: 'row', gap: 6, padding: space.sm }}>
      {roles.map((r) => (
        <Pressable key={r.key} onPress={() => { setRole(r.key); go(r.screen); }} style={{
          flex: 1, paddingVertical: 8, borderRadius: radius.md, alignItems: 'center',
          backgroundColor: role === r.key ? pal.primary : pal.surfaceLow,
        }}>
          <Txt size={font.small} weight="600" color={role === r.key ? pal.onPrimary : pal.textVariant}>{t(r.label)}</Txt>
        </Pressable>
      ))}
    </View>
  );
}
