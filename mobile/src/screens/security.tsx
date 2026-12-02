import React, { useState } from 'react';
import { Alert, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { AppBar, Btn, Card, Divider, Row, Screen, Segment, Tag, Toggle, Txt } from '../components';
import { useStore } from '../store';
import { APP_VERSION } from '../config';
import { font, radius, space } from '../theme';
import { BottomTabs } from '../nav';

export function SecurityScreen() {
  const { pal, t, back, data, lang, setLang, dark, toggleDark, session, logout, logAudit } = useStore();
  const [shareOn, setShareOn] = useState(true);
  const [biometric, setBiometric] = useState(true);
  const [notify, setNotify] = useState(true);

  return (
    <View style={{ flex: 1, backgroundColor: pal.bg }}>
      <AppBar title={t('الأمان والإعدادات')} onBack={back} right={<Ionicons name="shield-checkmark-outline" size={22} color={pal.secondary} />} />
      <Screen>
        <Card>
          <Row justify="space-between">
            <Row gap={8}>
              <Ionicons name="lock-closed-outline" size={20} color={pal.secondary} />
              <Txt size={font.body} weight="700">{t('تشفير الحقول الطبية')}</Txt>
            </Row>
            <Tag label={t('مفعّل')} tone="green" />
          </Row>
          <Txt size={font.small} color={pal.textVariant} style={{ marginTop: 8 }}>
            التشخيص والحساسية والملاحظات مشفّرة على الخادم (AES-256). لا تُخزَّن أي نسخة غير مشفّرة على الهاتف.
          </Txt>
        </Card>

        <Card>
          <Row justify="space-between">
            <Txt size={font.body}>{t('مشاركة مؤقتة آمنة')}</Txt>
            <Toggle value={shareOn} onValueChange={(v) => { setShareOn(v); logAudit(v ? 'تفعيل المشاركة المؤقتة' : 'تعطيل المشاركة المؤقتة', 'security'); }} />
          </Row>
          <Divider style={{ marginVertical: space.md }} />
          <Row justify="space-between">
            <Txt size={font.body}>الدخول بالبصمة / Face ID</Txt>
            <Toggle value={biometric} onValueChange={setBiometric} />
          </Row>
          <Divider style={{ marginVertical: space.md }} />
          <Row justify="space-between">
            <Txt size={font.body}>إشعارات المواعيد والدواء</Txt>
            <Toggle value={notify} onValueChange={setNotify} />
          </Row>
        </Card>

        <Card>
          <Txt size={font.body} weight="700">{t('اللغة')}</Txt>
          <View style={{ marginTop: 8 }}>
            <Segment options={['العربية', 'Français']} value={lang === 'ar' ? 'العربية' : 'Français'} onChange={(v) => setLang(v === 'العربية' ? 'ar' : 'fr')} />
          </View>
          <Divider style={{ marginVertical: space.md }} />
          <Row justify="space-between">
            <Txt size={font.body}>{t('الوضع الليلي')}</Txt>
            <Toggle value={dark} onValueChange={toggleDark} />
          </Row>
        </Card>

        <Row justify="space-between">
          <Txt size={font.h3} weight="700">{t('سجل التعديلات')}</Txt>
          <Tag label={`${data.audit.length} حدث`} />
        </Row>
        {data.audit.slice(0, 12).map((a) => (
          <Card key={a.id} style={{ paddingVertical: space.md }}>
            <Row justify="space-between" align="flex-start">
              <Row gap={10} style={{ flex: 1 }}>
                <View style={{
                  width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center',
                  backgroundColor: a.role === 'doctor' ? pal.primaryContainer : a.role === 'patient' ? pal.secondaryContainer : pal.surfaceHigh,
                }}>
                  <Ionicons
                    name={a.role === 'doctor' ? 'medkit-outline' : a.role === 'patient' ? 'person-outline' : 'phone-portrait-outline'}
                    size={16}
                    color={a.role === 'patient' ? pal.onSecondaryContainer : '#FFFFFF'}
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Txt size={font.small} weight="700">{a.action}</Txt>
                  <Txt size={font.tiny} color={pal.textVariant}>{a.target} • {a.actor}</Txt>
                </View>
              </Row>
              <Txt size={font.tiny} color={pal.textVariant} center>{a.at.slice(11)}</Txt>
            </Row>
          </Card>
        ))}

        <Card>
          <Txt size={font.body} weight="700">{t('الجلسات النشطة')}</Txt>
          <Txt size={font.small} color={pal.textVariant} style={{ marginTop: 6 }}>iPhone 13 • الرباط — الآن</Txt>
          <Txt size={font.small} color={pal.textVariant}>Chrome • Windows — أمس 22:14</Txt>
          <View style={{ marginTop: space.md }}>
            <Btn label="إنهاء الجلسات الأخرى" kind="danger" onPress={() => Alert.alert('تم', 'تم إنهاء جميع الجلسات الأخرى.')} />
          </View>
        </Card>

        <Card>
          <Txt size={font.body} weight="700">{t('الحساب الحالي')}</Txt>
          <Txt size={font.small} color={pal.textVariant} style={{ marginTop: 6 }}>
            {session ? `${session.name} • ${session.email}` : t('لا توجد جلسة طاقم على هذا الهاتف')}
          </Txt>
          <Row gap={6} style={{ marginTop: 8 }}>
            <Tag label={session?.role === 'doctor' ? t('طبيب') : session ? t('سكرتيرة') : t('زائر')} tone={session ? 'purple' : 'neutral'} />
          </Row>
        </Card>

        <Btn
          label={t('تسجيل الخروج')}
          kind="ghost"
          icon="log-out-outline"
          onPress={() => Alert.alert('تسجيل الخروج', 'سيتم مسح الجلسة من هذا الجهاز فقط.', [{ text: t('إلغاء') }, { text: t('تأكيد'), onPress: logout }])}
        />

        <Txt size={font.tiny} color={pal.textVariant} center style={{ marginVertical: space.md }}>
          ShifaClinic • الإصدار {APP_VERSION} • ma.shifaclinic.app
        </Txt>
      </Screen>
      <BottomTabs role={session?.role ?? 'doctor'} active="security" />
    </View>
  );
}
