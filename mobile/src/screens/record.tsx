import React, { useState } from 'react';
import { Alert, Pressable, View } from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { Ionicons } from '@expo/vector-icons';
import { AppBar, Btn, Card, Chip, Divider, Row, Screen, Tag, Txt } from '../components';
import { useStore } from '../store';
import { font, radius, space } from '../theme';
import { BottomTabs } from '../nav';
import { PatientHeader } from './patientHome';

export function MedicalRecordScreen() {
  const { pal, t, back, data, sharePrescription, logAudit, patientId } = useStore();
  const patient = data.patients.find((p) => p.id === patientId)!;
  const [link, setLink] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const visits = data.consultations.filter((c) => c.patientId === patient.id);
  const rx = data.prescriptions[0];

  const flash = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 1800);
  };

  return (
    <View style={{ flex: 1, backgroundColor: pal.bg }}>
      <AppBar title={t('الملف الطبي والتشخيص')} onBack={back} right={<Tag label={patient.blood} tone="purple" />} />
      <Screen>
        <PatientHeader title={patient.name} subtitle={`${patient.city} • ${patient.phone}`} />

        <Card accent={pal.error}>
          <Row justify="space-between">
            <Row gap={8}>
              <Ionicons name="warning-outline" size={22} color={pal.error} />
              <Txt size={font.h3} weight="700" color={pal.error}>{t('البطاقة الطارئة')}</Txt>
            </Row>
            <Tag label={t('فصيلة الدم') + ' ' + patient.blood} tone="red" />
          </Row>
          <Divider style={{ marginVertical: space.md }} />
          <View style={{ gap: 10 }}>
            <Row justify="space-between">
              <Txt size={font.small} color={pal.textVariant}>{t('الحساسية الدوائية')}</Txt>
              <Txt size={font.small} weight="700">{patient.allergies.join('، ') || '—'}</Txt>
            </Row>
            <Row justify="space-between">
              <Txt size={font.small} color={pal.textVariant}>{t('الأمراض المزمنة')}</Txt>
              <Txt size={font.small} weight="700">{patient.chronic.join('، ') || '—'}</Txt>
            </Row>
            <Row justify="space-between">
              <Txt size={font.small} color={pal.textVariant}>جهة الاتصال الطارئة</Txt>
              <Txt size={font.small} weight="700">{patient.emergencyName}</Txt>
            </Row>
            <Row justify="space-between">
              <Txt size={font.small} color={pal.textVariant}>الهاتف</Txt>
              <Txt size={font.small} weight="700" center>{patient.emergencyPhone}</Txt>
            </Row>
          </View>
        </Card>

        <Row gap={8}>
          <Btn label={t('مشاركة مؤقتة آمنة')} icon="link-outline" style={{ flex: 1 }} onPress={() => {
            const l = sharePrescription(rx.id);
            setLink(l);
            flash('تم إنشاء رابط صالح 24 ساعة');
          }} />
          <Btn label={t('تصدير التقرير الكامل')} icon="download-outline" kind="secondary" style={{ flex: 1 }} onPress={() => {
            logAudit('تصدير التقرير الطبي', patient.name);
            Alert.alert(t('تصدير التقرير الكامل'), 'تم إنشاء ملف PDF وإرساله إلى بريدك المسجل.');
          }} />
        </Row>

        {link ? (
          <Card style={{ backgroundColor: pal.surfaceLow }}>
            <Txt size={font.tiny} color={pal.textVariant}>{t('رابط المشاركة')} • 24h</Txt>
            <Row gap={8} style={{ marginTop: 6 }}>
              <Txt size={font.small} weight="700" style={{ flex: 1 }} center>{link}</Txt>
              <Pressable onPress={async () => { await Clipboard.setStringAsync(`https://${link}`); flash('تم النسخ'); }}>
                <Row gap={4}>
                  <Ionicons name="copy-outline" size={16} color={pal.primary} />
                  <Txt size={font.tiny} color={pal.primary} weight="700">{t('نسخ')}</Txt>
                </Row>
              </Pressable>
            </Row>
          </Card>
        ) : null}

        <Txt size={font.h3} weight="700" style={{ marginTop: space.sm }}>{t('سجل الزيارات')}</Txt>
        {visits.map((v) => (
          <Card key={v.id}>
            <Row justify="space-between">
              <Txt size={font.small} weight="700">{v.diagnosis}</Txt>
              <Txt size={font.tiny} color={pal.textVariant} center>{v.createdAt}</Txt>
            </Row>
            <Txt size={font.small} color={pal.textVariant} style={{ marginTop: 6 }}>{v.notes}</Txt>
            <Row gap={6} style={{ marginTop: 8 }}>
              <Chip label={`مراقبة: ${v.nextControl}`} />
              <Chip label="د. المنصوري" />
            </Row>
          </Card>
        ))}

        <View style={{ height: 60 }} />
      </Screen>
      {toast ? (
        <View style={{ position: 'absolute', bottom: 80, alignSelf: 'center', backgroundColor: pal.text, paddingHorizontal: 16, paddingVertical: 8, borderRadius: radius.full }}>
          <Txt size={font.small} color={pal.bg}>{toast}</Txt>
        </View>
      ) : null}
      <BottomTabs role="patient" active="record" />
    </View>
  );
}
