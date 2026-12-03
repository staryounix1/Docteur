import React, { useState } from 'react';
import { Alert, Pressable, ScrollView, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Row, Txt } from '../components';
import { useStore } from '../store';
import { font, radius, space } from '../theme';

type Tab = 'login' | 'register';

function Label({ children }: { children: string }) {
  const { pal } = useStore();
  return <Txt size={font.small} weight="600" color={pal.text}>{children}</Txt>;
}

function AuthInput({ label, value, onChangeText, placeholder, secure, keyboard }: {
  label: string; value: string; onChangeText: (v: string) => void; placeholder: string;
  secure?: boolean; keyboard?: 'default' | 'email-address' | 'phone-pad';
}) {
  const { pal, lang } = useStore();
  const [focused, setFocused] = useState(false);
  return (
    <View style={{ gap: 6 }}>
      <Label>{label}</Label>
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={pal.outline}
        secureTextEntry={secure}
        keyboardType={keyboard}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        style={{
          borderWidth: 1, borderColor: focused ? pal.primary : pal.outlineVariant, borderRadius: radius.sm,
          paddingHorizontal: 12, paddingVertical: 11, color: pal.text, backgroundColor: pal.surface,
          writingDirection: lang === 'ar' ? 'rtl' : 'ltr', fontSize: font.body,
        }}
      />
    </View>
  );
}

export function LoginScreen() {
  const { pal, dark, t, lang, setLang, toggleDark, back, session, login, logout, go } = useStore();
  const [tab, setTab] = useState<Tab>('login');
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [regName, setRegName] = useState('');
  const [regPhone, setRegPhone] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPass, setRegPass] = useState('');

  const submit = () => {
    if (!identifier.trim() || !password) return;
    if (!identifier.includes('@')) {
      setError(t('الدخول متاح بالبريد الإلكتروني لحسابات الطاقم. حسابات المرضى تُنشأ في الاستقبال.'));
      return;
    }
    if (login(identifier, password)) {
      setError(null);
      setPassword('');
      return;
    }
    setError(t('البريد الإلكتروني أو كلمة المرور غير صحيحة.'));
  };

  const register = () => {
    Alert.alert(
      t('حساب جديد'),
      t('التسجيل الذاتي غير مُفعَّل في هذه النسخة. تُنشأ حسابات المرضى في استقبال العيادة، وحسابات الطاقم من إدارة العيادة.'),
      [{ text: t('حسناً'), onPress: () => setTab('login') }],
    );
  };

  const header = (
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
        <View style={{
          width: 40, height: 40, borderRadius: radius.sm, backgroundColor: pal.primary,
          alignItems: 'center', justifyContent: 'center',
        }}>
          <Ionicons name="add" size={26} color={pal.onPrimary} />
        </View>
      </Row>
    </Row>
  );

  if (session) {
    return (
      <View style={{ flex: 1, backgroundColor: pal.bg }}>
        <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: pal.bg }}>
          <ScrollView contentContainerStyle={{ padding: space.lg, gap: space.md }}>
            <Row justify="space-between">
              <Txt size={font.h2} weight="700">{t('الحساب الحالي')}</Txt>
              <Pressable onPress={back} hitSlop={10}>
                <Ionicons name="arrow-forward" size={22} color={pal.textVariant} />
              </Pressable>
            </Row>
            <View style={{
              backgroundColor: pal.surface, borderRadius: radius.lg, padding: space.lg, borderWidth: 1,
              borderColor: pal.outlineVariant, alignItems: 'center', paddingVertical: space.xl,
            }}>
              <View style={{
                width: 64, height: 64, borderRadius: 32, backgroundColor: pal.primaryContainer,
                alignItems: 'center', justifyContent: 'center', marginBottom: space.md,
              }}>
                <Ionicons name="person" size={30} color={pal.onPrimary} />
              </View>
              <Txt size={font.h2} weight="800">{session.name}</Txt>
              <Txt size={font.small} color={pal.textVariant} style={{ marginTop: 4 }}>{session.email}</Txt>
              <Txt size={font.body} color={pal.secondary} weight="700" style={{ marginTop: space.sm }}>
                {session.role === 'doctor' ? t('طبيب') : t('سكرتيرة')}
              </Txt>
            </View>
            <Pressable onPress={() => go(session.role === 'doctor' ? 'doctor-home' : 'reception')} style={{
              backgroundColor: pal.primary, borderRadius: radius.sm, paddingVertical: 13, alignItems: 'center',
            }}>
              <Txt size={font.body} weight="700" color={pal.onPrimary} center>{t('العودة إلى لوحتي')}</Txt>
            </Pressable>
            <Pressable onPress={() => Alert.alert(t('تسجيل الخروج'), t('سيتم إنهاء الجلسة الحالية على هذا الهاتف.'), [
              { text: t('إلغاء'), style: 'cancel' },
              { text: t('خروج'), style: 'destructive', onPress: logout },
            ])} style={{
              backgroundColor: 'transparent', borderRadius: radius.sm, paddingVertical: 13,
              alignItems: 'center', borderWidth: 1, borderColor: pal.outlineVariant,
            }}>
              <Txt size={font.body} weight="600" color={pal.primary} center>{t('تسجيل الخروج')}</Txt>
            </Pressable>
          </ScrollView>
        </SafeAreaView>
      </View>
    );
  }

  const tabBtn = (key: Tab, label: string) => {
    const active = tab === key;
    return (
      <Pressable onPress={() => { setTab(key); setError(null); }} style={{
        flex: 1, paddingVertical: 8, borderRadius: radius.sm, alignItems: 'center',
        backgroundColor: active ? (dark ? pal.surfaceHigh : pal.surface) : 'transparent',
      }}>
        <Txt size={font.body} weight={active ? '700' : '400'} color={active ? pal.primary : pal.textVariant} center>{label}</Txt>
      </Pressable>
    );
  };

  const card = { backgroundColor: pal.surface, borderRadius: radius.md, borderWidth: 1, borderColor: pal.outlineVariant, padding: space.lg, gap: space.lg };

  return (
    <View style={{ flex: 1, backgroundColor: pal.bg }}>
      <SafeAreaView edges={['top']} style={{ flex: 1 }}>
        {header}
        <ScrollView contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', paddingHorizontal: space.lg, paddingVertical: space.lg, gap: space.lg }}>
          <View style={{ alignItems: 'center', gap: 4 }}>
            <Txt size={font.h1} weight="700" center>{t('مرحباً بك في عيادتك الرقمية')}</Txt>
            <Txt size={font.body} color={pal.textVariant} center>{t('سجّل دخولك لمتابعة مواعيدك وملفك الطبي بأمان')}</Txt>
          </View>

          <View style={card}>
            <Row gap={4} style={{ backgroundColor: pal.surfaceLow, borderRadius: radius.sm, padding: 4 }}>
              {tabBtn('login', t('تسجيل الدخول'))}
              {tabBtn('register', t('حساب جديد'))}
            </Row>

            {tab === 'login' ? (
              <View style={{ gap: space.md }}>
                <AuthInput label={t('رقم الهاتف أو البريد الإلكتروني')} value={identifier}
                  onChangeText={(v) => { setIdentifier(v); setError(null); }}
                  placeholder={t('06 12 34 56 78 أو email@domain.com')} keyboard="email-address" />
                <View style={{ gap: 6 }}>
                  <Row justify="space-between">
                    <Label>{t('كلمة المرور')}</Label>
                    <Pressable onPress={() => Alert.alert(t('نسيت كلمة المرور؟'), t('تواصل مع استقبال العيادة لإعادة تعيين كلمة المرور.'))}>
                      <Txt size={font.tiny} weight="600" color={pal.primary}>{t('نسيت كلمة المرور؟')}</Txt>
                    </Pressable>
                  </Row>
                  <View style={{ justifyContent: 'center' }}>
                    <TextInput
                      value={password}
                      onChangeText={(v) => { setPassword(v); setError(null); }}
                      placeholder="••••••••"
                      placeholderTextColor={pal.outline}
                      secureTextEntry={!showPass}
                      style={{
                        borderWidth: 1, borderColor: pal.outlineVariant, borderRadius: radius.sm,
                        paddingHorizontal: 12, paddingVertical: 11, paddingLeft: 40, color: pal.text,
                        backgroundColor: pal.surface, fontSize: font.body, writingDirection: 'ltr', textAlign: 'left',
                      }}
                    />
                    <Pressable onPress={() => setShowPass((v) => !v)} hitSlop={8}
                      style={{ position: 'absolute', left: 10 }}>
                      <Ionicons name={showPass ? 'eye-off-outline' : 'eye-outline'} size={20} color={pal.textVariant} />
                    </Pressable>
                  </View>
                </View>
                {error ? (
                  <Row gap={6}>
                    <Ionicons name="alert-circle" size={16} color={pal.error} />
                    <Txt size={font.small} color={pal.error}>{error}</Txt>
                  </Row>
                ) : null}
                <Pressable onPress={submit} disabled={!identifier.trim() || !password} style={{
                  backgroundColor: pal.primary, borderRadius: radius.sm, paddingVertical: 13, alignItems: 'center',
                  opacity: !identifier.trim() || !password ? 0.45 : 1,
                }}>
                  <Txt size={font.body} weight="700" color={pal.onPrimary} center>{t('تسجيل الدخول')}</Txt>
                </Pressable>
              </View>
            ) : (
              <View style={{ gap: space.md }}>
                <AuthInput label={t('الاسم الكامل')} value={regName} onChangeText={setRegName} placeholder={t('مثال: نادية بنعلي')} />
                <AuthInput label={t('رقم الهاتف (واتساب)')} value={regPhone} onChangeText={setRegPhone}
                  placeholder="06 12 34 56 78" keyboard="phone-pad" />
                <AuthInput label={t('البريد الإلكتروني')} value={regEmail} onChangeText={setRegEmail}
                  placeholder="nadia@example.com" keyboard="email-address" />
                <AuthInput label={t('إنشاء كلمة مرور')} value={regPass} onChangeText={setRegPass}
                  placeholder={t('8 أحرف على الأقل')} secure />
                <Pressable onPress={register} style={{
                  backgroundColor: pal.secondary, borderRadius: radius.sm, paddingVertical: 13, alignItems: 'center',
                }}>
                  <Txt size={font.body} weight="700" color={pal.onSecondary} center>{t('إنشاء حساب جديد')}</Txt>
                </Pressable>
              </View>
            )}

            <Row gap={8}>
              <View style={{ flex: 1, height: 1, backgroundColor: pal.outlineVariant }} />
              <Txt size={font.small} color={pal.textVariant} center>{t('أو المتابعة عبر')}</Txt>
              <View style={{ flex: 1, height: 1, backgroundColor: pal.outlineVariant }} />
            </Row>

            <Row gap={space.sm}>
              {([['logo-google', '#4285F4', t('غوغل')], ['logo-facebook', '#1877F2', t('فيسبوك')]] as const).map(([icon, color, label]) => (
                <Pressable key={label}
                  onPress={() => Alert.alert(label, t('الدخول عبر هذا الحساب غير متاح في هذه النسخة.'))}
                  style={{
                    flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
                    borderWidth: 1, borderColor: pal.outlineVariant, borderRadius: radius.sm, paddingVertical: 10,
                    backgroundColor: pal.surface,
                  }}>
                  <Ionicons name={icon} size={18} color={color} />
                  <Txt size={font.small} weight="600">{label}</Txt>
                </Pressable>
              ))}
            </Row>
          </View>

          <Row justify="center" gap={6} style={{ paddingBottom: space.sm }}>
            <Ionicons name="shield-checkmark-outline" size={17} color={pal.secondary} />
            <Txt size={font.small} color={pal.textVariant} center>{t('بياناتك الطبية محمية بتشفير AES-256')}</Txt>
          </Row>
        </ScrollView>
      </SafeAreaView>
    </View>
  );
}
