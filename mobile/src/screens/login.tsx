import React, { useState } from 'react';
import { Alert, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { AppBar, Btn, Card, Divider, Field, Row, Screen, Tag, Txt } from '../components';
import { useStore } from '../store';
import { ACCOUNTS } from '../auth';
import { font, radius, space } from '../theme';

export function LoginScreen() {
  const { pal, t, back, session, login, logout, go } = useStore();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);

  const submit = () => {
    if (login(email, password)) {
      setError(null);
      setPassword('');
      return;
    }
    setError(t('البريد الإلكتروني أو كلمة المرور غير صحيحة.'));
  };

  if (session) {
    return (
      <View style={{ flex: 1, backgroundColor: pal.bg }}>
        <AppBar title={t('الحساب الحالي')} onBack={back} />
        <Screen>
          <Card style={{ alignItems: 'center', paddingVertical: space.xl }}>
            <View style={{ width: 64, height: 64, borderRadius: 32, backgroundColor: pal.primaryContainer, alignItems: 'center', justifyContent: 'center', marginBottom: space.md }}>
              <Ionicons name="person" size={30} color={pal.primary} />
            </View>
            <Txt size={font.h2} weight="800">{session.name}</Txt>
            <Txt size={font.small} color={pal.textVariant} style={{ marginTop: 4 }}>{session.email}</Txt>
            <Row gap={6} style={{ marginTop: space.sm }}>
              <Tag label={session.role === 'doctor' ? t('طبيب') : t('سكرتيرة')} tone="purple" />
              <Tag label={t('جلسة نشطة')} tone="green" />
            </Row>
          </Card>
          <Btn label={t('العودة إلى لوحتي')} icon="arrow-back" onPress={() => go(session.role === 'doctor' ? 'doctor-home' : 'reception')} />
          <Btn label={t('تسجيل الخروج')} icon="log-out-outline" kind="ghost" onPress={() => Alert.alert(t('تسجيل الخروج'), t('سيتم إنهاء الجلسة الحالية على هذا الهاتف.'), [{ text: t('إلغاء'), style: 'cancel' }, { text: t('خروج'), style: 'destructive', onPress: logout }])} />
        </Screen>
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: pal.bg }}>
      <AppBar title={t('دخول الطبيب والسكرتيرة')} subtitle="ShifaClinic" onBack={back} right={<Ionicons name="lock-closed-outline" size={22} color={pal.secondary} />} />
      <Screen>
        <Card style={{ alignItems: 'center', paddingVertical: space.xl }}>
          <View style={{ width: 56, height: 56, borderRadius: 28, backgroundColor: pal.primaryContainer, alignItems: 'center', justifyContent: 'center' }}>
            <Ionicons name="medkit" size={28} color={pal.onPrimary} />
          </View>
          <Txt size={font.h2} weight="800" style={{ marginTop: space.md }}>{t('مساحة الطاقم الطبي')}</Txt>
          <Txt size={font.small} color={pal.textVariant} center style={{ marginTop: 4 }}>
            {t('سجّل الدخول بحساب الطبيب أو حساب السكرتيرة. كل حساب يفتح واجهته فقط.')}
          </Txt>
        </Card>

        <Card>
          <Field label={t('البريد الإلكتروني')} value={email} onChangeText={(v) => { setEmail(v); setError(null); }} placeholder="doctor@shifa.ma" keyboard="email-address" />
          <Field label={t('كلمة المرور')} value={password} onChangeText={(v) => { setPassword(v); setError(null); }} placeholder="••••••••" secure />
          {error ? (
            <Row gap={6} style={{ marginBottom: space.sm }}>
              <Ionicons name="alert-circle" size={16} color={pal.error} />
              <Txt size={font.small} color={pal.error}>{error}</Txt>
            </Row>
          ) : null}
          <Btn label={t('تسجيل الدخول')} icon="log-in-outline" onPress={submit} disabled={!email.trim() || !password} />
        </Card>

        <Card>
          <Row gap={6}>
            <Ionicons name="key-outline" size={18} color={pal.secondary} />
            <Txt size={font.body} weight="700">{t('الحسابان المعتمدان')}</Txt>
          </Row>
          <Divider style={{ marginVertical: space.sm }} />
          {ACCOUNTS.map((a) => (
            <View key={a.email} style={{ paddingVertical: 6 }}>
              <Row justify="space-between">
                <Txt size={font.body} weight="700">{a.name}</Txt>
                <Tag label={a.role === 'doctor' ? t('طبيب') : t('سكرتيرة')} tone="purple" />
              </Row>
              <Txt size={font.small} color={pal.textVariant} style={{ marginTop: 2 }}>
                {a.email} • {a.password}
              </Txt>
              <Txt size={font.small} color={pal.textVariant}>{a.title}</Txt>
            </View>
          ))}
        </Card>
      </Screen>
    </View>
  );
}
