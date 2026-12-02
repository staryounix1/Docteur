import React, { useRef, useState } from 'react';
import {
  ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Switch,
  Text, TextInput, View, type StyleProp, type TextStyle, type ViewStyle,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useStore } from './store';
import { font, radius, space } from './theme';

type IconName = keyof typeof Ionicons.glyphMap;

export function Txt({ children, size = font.body, weight = '400', color, style, center, numberLines }: {
  children: React.ReactNode; size?: number; weight?: TextStyle['fontWeight']; color?: string;
  style?: StyleProp<TextStyle>; center?: boolean; numberLines?: number;
}) {
  const { pal, lang } = useStore();
  return (
    <Text
      numberOfLines={numberLines}
      style={[
        { fontSize: size, fontWeight: weight, color: color ?? pal.text, textAlign: lang === 'ar' ? 'right' : 'left', writingDirection: lang === 'ar' ? 'rtl' : 'ltr' },
        center && { textAlign: 'center', writingDirection: 'ltr' },
        style,
      ]}
    >
      {children}
    </Text>
  );
}

export function Card({ children, style, accent, onPress }: {
  children: React.ReactNode; style?: StyleProp<ViewStyle>; accent?: string; onPress?: () => void;
}) {
  const { pal } = useStore();
  const body = (
    <View style={[{
      backgroundColor: pal.surface, borderRadius: radius.lg, padding: space.lg,
      borderWidth: 1, borderColor: pal.outlineVariant, shadowColor: pal.shadow,
      shadowOpacity: 0.06, shadowRadius: 12, shadowOffset: { width: 0, height: 4 }, elevation: 2,
    }, accent ? { borderLeftWidth: 4, borderLeftColor: accent } : null, style]}>
      {children}
    </View>
  );
  return onPress ? <Pressable onPress={onPress}>{body}</Pressable> : body;
}

export function Row({ children, style, gap = space.sm, align = 'center', justify = 'flex-start' }: {
  children: React.ReactNode; style?: StyleProp<ViewStyle>; gap?: number;
  align?: ViewStyle['alignItems']; justify?: ViewStyle['justifyContent'];
}) {
  const { dir } = useStore();
  return <View style={[{ flexDirection: dir, alignItems: align, justifyContent: justify, gap }, style]}>{children}</View>;
}

export function Btn({ label, onPress, kind = 'primary', icon, style, disabled }: {
  label: string; onPress?: () => void; kind?: 'primary' | 'secondary' | 'ghost' | 'danger' | 'soft';
  icon?: IconName; style?: StyleProp<ViewStyle>; disabled?: boolean;
}) {
  const { pal, lang } = useStore();
  const cfg = {
    primary: { bg: pal.primary, fg: pal.onPrimary, border: 'transparent' },
    secondary: { bg: pal.secondary, fg: pal.onSecondary, border: 'transparent' },
    ghost: { bg: 'transparent', fg: pal.primary, border: pal.outlineVariant },
    danger: { bg: pal.errorContainer, fg: pal.onErrorContainer, border: 'transparent' },
    soft: { bg: pal.surfaceHigh, fg: pal.text, border: 'transparent' },
  }[kind];
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [{
        backgroundColor: cfg.bg, borderColor: cfg.border, borderWidth: 1, borderRadius: radius.md,
        paddingVertical: 13, paddingHorizontal: space.lg, opacity: disabled ? 0.45 : pressed ? 0.85 : 1,
        flexDirection: lang === 'ar' ? 'row-reverse' : 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
      }, style]}
    >
      {icon ? <Ionicons name={icon} size={18} color={cfg.fg} /> : null}
      <Text style={{ color: cfg.fg, fontWeight: '600', fontSize: font.body }}>{label}</Text>
    </Pressable>
  );
}

export function IconBtn({ name, onPress, color, size = 22, bg }: {
  name: IconName; onPress?: () => void; color?: string; size?: number; bg?: string;
}) {
  const { pal } = useStore();
  return (
    <Pressable onPress={onPress} hitSlop={10} style={{
      width: size + 18, height: size + 18, borderRadius: (size + 18) / 2,
      alignItems: 'center', justifyContent: 'center', backgroundColor: bg ?? 'transparent',
    }}>
      <Ionicons name={name} size={size} color={color ?? pal.textVariant} />
    </Pressable>
  );
}

export function Avatar({ name, size = 40, tone }: { name: string; size?: number; tone?: string }) {
  const { pal } = useStore();
  const initials = name.replace(/^(د\.|Dr\.?)\s*/, '').split(' ').slice(0, 2).map((w) => w[0]).join('');
  return (
    <View style={{
      width: size, height: size, borderRadius: size / 2, backgroundColor: tone ?? pal.primaryContainer,
      alignItems: 'center', justifyContent: 'center',
    }}>
      <Text style={{ color: '#FFFFFF', fontWeight: '700', fontSize: size * 0.36 }}>{initials}</Text>
    </View>
  );
}

export function Chip({ label, active, onPress, tone }: { label: string; active?: boolean; onPress?: () => void; tone?: 'green' | 'red' | 'neutral' }) {
  const { pal } = useStore();
  const colors = tone === 'green'
    ? { bg: pal.secondaryContainer, fg: pal.onSecondaryContainer, border: 'transparent' }
    : tone === 'red'
      ? { bg: pal.errorContainer, fg: pal.onErrorContainer, border: 'transparent' }
      : { bg: active ? pal.primary : pal.surface, fg: active ? pal.onPrimary : pal.textVariant, border: active ? 'transparent' : pal.outlineVariant };
  return (
    <Pressable onPress={onPress} style={{
      backgroundColor: colors.bg, borderColor: colors.border, borderWidth: 1,
      paddingHorizontal: 12, paddingVertical: 6, borderRadius: radius.full,
    }}>
      <Text style={{ color: colors.fg, fontSize: font.small, fontWeight: '600' }}>{label}</Text>
    </Pressable>
  );
}

export function Stat({ value, label, tone, icon }: { value: string; label: string; tone?: string; icon?: IconName }) {
  const { pal } = useStore();
  return (
    <View style={{ flex: 1, gap: 4 }}>
      <Row gap={6}>
        {icon ? <Ionicons name={icon} size={16} color={tone ?? pal.primary} /> : null}
        <Text style={{ fontSize: font.h2, fontWeight: '700', color: tone ?? pal.text }}>{value}</Text>
      </Row>
      <Text style={{ fontSize: font.small, color: pal.textVariant }}>{label}</Text>
    </View>
  );
}

export function Bar({ value, tone }: { value: number; tone?: string }) {
  const { pal } = useStore();
  return (
    <View style={{ height: 6, borderRadius: 3, backgroundColor: pal.surfaceHigh, overflow: 'hidden' }}>
      <View style={{ width: `${Math.min(100, Math.max(0, value))}%`, height: '100%', borderRadius: 3, backgroundColor: tone ?? pal.primary }} />
    </View>
  );
}

export function Divider({ style }: { style?: StyleProp<ViewStyle> }) {
  const { pal } = useStore();
  return <View style={[{ height: StyleSheet.hairlineWidth, backgroundColor: pal.outlineVariant }, style]} />;
}

export function Field({ label, value, onChangeText, placeholder, multiline, keyboard, secure }: {
  label?: string; value?: string; onChangeText?: (v: string) => void; placeholder?: string;
  multiline?: boolean; keyboard?: 'default' | 'numeric' | 'email-address'; secure?: boolean;
}) {
  const { pal, lang } = useStore();
  const [focused, setFocused] = useState(false);
  return (
    <View style={{ gap: 6 }}>
      {label ? <Txt size={font.small} weight="600" color={pal.textVariant}>{label}</Txt> : null}
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={pal.outline}
        multiline={multiline}
        secureTextEntry={secure}
        keyboardType={keyboard}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        style={{
          borderWidth: 1, borderColor: focused ? pal.primary : pal.outlineVariant, borderRadius: radius.md,
          paddingHorizontal: 12, paddingVertical: 10, minHeight: multiline ? 72 : 44,
          color: pal.text, backgroundColor: pal.surfaceLow, writingDirection: lang === 'ar' ? 'rtl' : 'ltr',
          textAlignVertical: multiline ? 'top' : 'center', fontSize: font.body,
        }}
      />
    </View>
  );
}

export function Toggle({ value, onValueChange }: { value: boolean; onValueChange: (v: boolean) => void }) {
  const { pal } = useStore();
  return (
    <Switch
      value={value}
      onValueChange={onValueChange}
      trackColor={{ false: pal.surfaceHigh, true: pal.primary }}
      thumbColor="#FFFFFF"
    />
  );
}

export function Segment({ options, value, onChange }: { options: string[]; value: string; onChange: (v: string) => void }) {
  const { pal } = useStore();
  return (
    <View style={{ flexDirection: 'row', backgroundColor: pal.surfaceHigh, borderRadius: radius.full, padding: 3 }}>
      {options.map((o) => (
        <Pressable key={o} onPress={() => onChange(o)} style={{
          flex: 1, paddingVertical: 7, alignItems: 'center',
          backgroundColor: value === o ? pal.surface : 'transparent', borderRadius: radius.full,
        }}>
          <Text style={{ fontSize: font.small, fontWeight: '600', color: value === o ? pal.text : pal.textVariant }}>{o}</Text>
        </Pressable>
      ))}
    </View>
  );
}

export function AppBar({ title, subtitle, onBack, right }: {
  title: string; subtitle?: string; onBack?: () => void; right?: React.ReactNode;
}) {
  const { pal, dir } = useStore();
  return (
    <View style={{
      flexDirection: dir, alignItems: 'center', gap: 10, paddingHorizontal: space.lg,
      paddingVertical: 10, backgroundColor: pal.bg, borderBottomWidth: 1, borderBottomColor: pal.outlineVariant,
    }}>
      {onBack ? <IconBtn name="arrow-forward" onPress={onBack} /> : null}
      <View style={{ flex: 1 }}>
        <Txt size={font.h2} weight="700" numberLines={1}>{title}</Txt>
        {subtitle ? <Txt size={font.small} color={pal.textVariant} numberLines={1}>{subtitle}</Txt> : null}
      </View>
      {right}
    </View>
  );
}

export function Screen({ children, scroll = true, footer }: { children: React.ReactNode; scroll?: boolean; footer?: React.ReactNode }) {
  const { pal } = useStore();
  return (
    <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: pal.bg }}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        {scroll ? (
          <ScrollView contentContainerStyle={{ padding: space.lg, paddingBottom: 40, gap: space.md }} showsVerticalScrollIndicator={false}>
            {children}
          </ScrollView>
        ) : (
          <View style={{ flex: 1, padding: space.lg, gap: space.md }}>{children}</View>
        )}
        {footer}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

export function Empty({ icon = 'file-tray-outline', text }: { icon?: IconName; text: string }) {
  const { pal } = useStore();
  return (
    <View style={{ alignItems: 'center', paddingVertical: space.xl, gap: 8 }}>
      <Ionicons name={icon} size={28} color={pal.outline} />
      <Txt size={font.small} color={pal.textVariant} center>{text}</Txt>
    </View>
  );
}

export function Tag({ label, tone = 'neutral' }: { label: string; tone?: 'green' | 'red' | 'amber' | 'purple' | 'neutral' }) {
  const { pal } = useStore();
  const map = {
    green: { bg: pal.secondaryContainer, fg: pal.onSecondaryContainer },
    red: { bg: pal.errorContainer, fg: pal.onErrorContainer },
    amber: { bg: '#FEF3C7', fg: '#92400E' },
    purple: { bg: pal.primaryContainer, fg: '#FFFFFF' },
    neutral: { bg: pal.surfaceHigh, fg: pal.textVariant },
  }[tone];
  return (
    <View style={{ backgroundColor: map.bg, paddingHorizontal: 8, paddingVertical: 3, borderRadius: radius.full, alignSelf: 'flex-start' }}>
      <Text style={{ color: map.fg, fontSize: font.tiny, fontWeight: '700' }}>{label}</Text>
    </View>
  );
}

export function QrCode({ seed, size = 84 }: { seed: string; size?: number }) {
  const cells = 21;
  const cell = size / cells;
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) h = (h ^ seed.charCodeAt(i)) * 16777619;
  const bits: boolean[] = [];
  let x = h >>> 0;
  for (let i = 0; i < cells * cells; i++) {
    x = (x * 1103515245 + 12345) & 0x7fffffff;
    bits.push((x >> 16) % 3 === 0);
  }
  const finder = (r: number, c: number) =>
    (r < 7 && c < 7) || (r < 7 && c >= cells - 7) || (r >= cells - 7 && c < 7);
  return (
    <View style={{ width: size, height: size, backgroundColor: '#FFFFFF', padding: 2, borderRadius: 4 }}>
      {Array.from({ length: cells }).map((_, r) => (
        <View key={r} style={{ flexDirection: 'row' }}>
          {Array.from({ length: cells }).map((_, c) => {
            const on = finder(r, c)
              ? (r % 6 === 0 || c % 6 === 0 || (r % 6 >= 2 && c % 6 >= 2 && r % 6 <= 4 && c % 6 <= 4))
              : bits[r * cells + c];
            return <View key={c} style={{ width: cell, height: cell, backgroundColor: on ? '#111111' : 'transparent' }} />;
          })}
        </View>
      ))}
    </View>
  );
}

export function HeroHeader({ children }: { children: React.ReactNode }) {
  const { pal } = useStore();
  return (
    <LinearGradient colors={[pal.primary, pal.primaryContainer]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
      style={{ borderRadius: radius.lg, padding: space.lg, gap: space.sm }}>
      {children}
    </LinearGradient>
  );
}

export function Loading({ label }: { label: string }) {
  const { pal } = useStore();
  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 10, backgroundColor: pal.bg }}>
      <ActivityIndicator color={pal.primary} size="large" />
      <Txt color={pal.textVariant} center>{label}</Txt>
    </View>
  );
}
