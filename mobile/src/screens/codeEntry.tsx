import React, { useState } from 'react';
import { Pressable, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Row, Txt } from '../components';
import { useStore } from '../store';
import { font, radius, space } from '../theme';
import { CODE_LENGTH, formatCode, normalizeCode } from '../access';

export function CodeEntryCard({ onStaff }: { onStaff: () => void }) {
  const { pal, t, loginWithCode } = useStore();
  const [code, setCode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [help, setHelp] = useState(false);
  const [busy, setBusy] = useState(false);
  const complete = normalizeCode(code).length === CODE_LENGTH;

  const submit = async () => {
    if (busy) return;
    if (!complete) {
      setError(t('الشيفرة تتكون من 8 خانات، مثل K7QM-4T9R.'));
      return;
    }
    setBusy(true);
    try {
      if (!(await loginWithCode(code))) {
        setError(t('هذه الشيفرة غير معروفة. تحقق منها أو اطلب شيفرة جديدة من استقبال العيادة.'));
        return;
      }
      setError(null);
      setCode('');
    } catch (err) {
      setError(err instanceof Error ? err.message : t('تعذّر الاتصال بالخادم. تحقّق من الشبكة.'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={{
      backgroundColor: pal.surface, borderRadius: radius.lg, borderWidth: 1, borderColor: pal.outlineVariant,
      padding: space.lg, gap: space.md,
    }}>
      <View style={{ alignItems: 'center', gap: 6 }}>
        <View style={{
          width: 56, height: 56, borderRadius: 28, backgroundColor: pal.primaryContainer,
          alignItems: 'center', justifyContent: 'center',
        }}>
          <Ionicons name="key-outline" size={26} color={pal.onPrimaryContainer} />
        </View>
        <Txt size={font.h2} weight="800" center>{t('أدخل شيفرة ملفك الطبي')}</Txt>
        <Txt size={font.small} color={pal.textVariant} center>
          {t('الشيفرة تعطيك الاستقبال عند أول زيارة، وتفتح ملفك ومواعيدك على هذا الهاتف.')}
        </Txt>
      </View>

      <TextInput
        value={code}
        onChangeText={(v) => { setCode(formatCode(v)); setError(null); }}
        placeholder="XXXX-XXXX"
        placeholderTextColor={pal.outline}
        autoCapitalize="characters"
        autoCorrect={false}
        maxLength={CODE_LENGTH + 1}
        onSubmitEditing={submit}
        style={{
          borderWidth: 1.5, borderColor: error ? pal.error : complete ? pal.secondary : pal.outlineVariant,
          borderRadius: radius.md, paddingVertical: 16, color: pal.text, backgroundColor: pal.surfaceLow,
          fontSize: 26, fontWeight: '700', letterSpacing: 4, textAlign: 'center', writingDirection: 'ltr',
        }}
      />

      {error ? (
        <Row gap={6}>
          <Ionicons name="alert-circle" size={16} color={pal.error} />
          <Txt size={font.small} color={pal.error} style={{ flex: 1 }}>{error}</Txt>
        </Row>
      ) : null}

      <Pressable onPress={submit} disabled={!complete || busy} style={{
        backgroundColor: pal.primary, borderRadius: radius.sm, paddingVertical: 14, alignItems: 'center',
        opacity: complete ? 1 : 0.45,
      }}>
        <Txt size={font.body} weight="700" color={pal.onPrimary} center>{t('فتح ملفي')}</Txt>
      </Pressable>

      <Pressable onPress={() => setHelp((v) => !v)} hitSlop={8} style={{ alignItems: 'center' }}>
        <Txt size={font.small} weight="600" color={pal.primary} center>{t('ليس لديّ شيفرة')}</Txt>
      </Pressable>

      {help ? (
        <View style={{
          backgroundColor: pal.surfaceLow, borderRadius: radius.sm, padding: space.md, gap: 6,
          borderWidth: 1, borderColor: pal.outlineVariant,
        }}>
          <Txt size={font.small} color={pal.text} style={{ lineHeight: 22 }}>
            {t('تُنشئ السكرتيرة حساب المريض عند أول زيارة، وتعطيه الشيفرة مطبوعة أو عبر واتساب. اطلبها من استقبال العيادة إن فقدتها.')}
          </Txt>
          <Txt size={font.tiny} color={pal.textVariant}>
            {t('نسخة تجريبية — جرّب الشيفرة K7QM-4T9R')}
          </Txt>
        </View>
      ) : null}

      <Row justify="center" gap={4}>
        <Txt size={font.tiny} color={pal.textVariant}>{t('من الطاقم؟')}</Txt>
        <Pressable onPress={onStaff} hitSlop={6}>
          <Txt size={font.tiny} weight="700" color={pal.primary}>{t('دخول الطاقم')}</Txt>
        </Pressable>
      </Row>
    </View>
  );
}

export function CodeEntryScreen() {
  const { pal, dark, t, lang, setLang, toggleDark, back } = useStore();
  return (
    <View style={{ flex: 1, backgroundColor: pal.bg }}>
      <SafeAreaView edges={['top']} style={{ flex: 1 }}>
        <Row justify="space-between" style={{ paddingHorizontal: space.lg, paddingTop: space.sm }}>
          <View>
            <Txt size={font.h2} weight="800">{t('شفاء كلينيك')}</Txt>
            <Txt size={font.small} color={pal.textVariant}>ShifaClinic</Txt>
          </View>
          <Row gap={8}>
            <Pressable onPress={toggleDark} style={{
              width: 36, height: 36, borderRadius: radius.sm, borderWidth: 1, borderColor: pal.outlineVariant,
              backgroundColor: pal.surface, alignItems: 'center', justifyContent: 'center',
            }}>
              <Ionicons name={dark ? 'sunny-outline' : 'moon-outline'} size={19} color={pal.text} />
            </Pressable>
            <Pressable onPress={() => setLang(lang === 'ar' ? 'fr' : 'ar')} style={{
              height: 36, paddingHorizontal: 10, borderRadius: radius.sm, borderWidth: 1, borderColor: pal.outlineVariant,
              backgroundColor: pal.surface, alignItems: 'center', justifyContent: 'center',
            }}>
              <Txt size={font.small} weight="700" color={pal.primary}>{lang === 'ar' ? 'FR' : 'AR'}</Txt>
            </Pressable>
          </Row>
        </Row>
        <View style={{ flex: 1, justifyContent: 'center', padding: space.lg }}>
          <CodeEntryCard onStaff={back} />
        </View>
      </SafeAreaView>
    </View>
  );
}
