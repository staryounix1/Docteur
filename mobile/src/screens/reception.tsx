import React, { useState } from 'react';
import { Modal, Pressable, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { AppBar, Btn, Card, Chip, Divider, Field, Row, Screen, Stat, Tag, Txt } from '../components';
import { useStore } from '../store';
import { font, radius, space } from '../theme';
import { BottomTabs } from '../nav';

export function ReceptionScreen() {
  const { pal, t, back, data, callNext, skipEntry, checkIn, finishEntry, addPatient, session } = useStore();
  const [walkIn, setWalkIn] = useState(false);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [toast, setToast] = useState<string | null>(null);

  const waiting = data.queue.filter((q) => q.status === 'waiting').sort((a, b) => a.number - b.number);
  const serving = data.queue.find((q) => q.status === 'serving');
  const today = data.appointments.filter((a) => a.status === 'booked' || a.status === 'confirmed');

  const flash = (msg: string) => { setToast(msg); setTimeout(() => setToast(null), 1800); };

  return (
    <View style={{ flex: 1, backgroundColor: pal.bg }}>
      <AppBar title={t('واجهة الاستقبال')} subtitle={t('تنظيم الدور')} onBack={back} right={<Tag label={session?.name?.replace('د. ', '').split(' ')[0] ?? 'سلمى'} tone="purple" />} />
      <Screen>
        <Row gap={space.sm}>
          <Card style={{ flex: 1 }}><Stat value={`${waiting.length}`} label="في الانتظار" icon="people-outline" tone={pal.warning} /></Card>
          <Card style={{ flex: 1 }}><Stat value={`#${serving?.number ?? '—'}`} label={t('يُفحص الآن')} icon="medical-outline" tone={pal.secondary} /></Card>
          <Card style={{ flex: 1 }}><Stat value={`${today.length}`} label="مواعيد قادمة" icon="calendar-outline" /></Card>
        </Row>

        <Card>
          <Row justify="space-between">
            <View>
              <Txt size={font.tiny} color={pal.textVariant}>الغرفة 1 — د. المنصوري</Txt>
              <Txt size={font.h1} weight="700">{serving ? `${serving.patientName}` : 'لا أحد الآن'}</Txt>
              {serving ? <Txt size={font.small} color={pal.textVariant}>رقم الدور #{serving.number}</Txt> : null}
            </View>
            <View style={{ width: 56, height: 56, borderRadius: 28, backgroundColor: pal.secondaryContainer, alignItems: 'center', justifyContent: 'center' }}>
              <Ionicons name="volume-high-outline" size={26} color={pal.onSecondaryContainer} />
            </View>
          </Row>
          <Row gap={8} style={{ marginTop: space.md }}>
            <Btn label={t('نداء التالي')} icon="megaphone-outline" style={{ flex: 2 }} onPress={() => { callNext(); flash('تم نداء المريض التالي'); }} />
            <Btn label="إنهاء" kind="ghost" style={{ flex: 1 }} onPress={() => serving && finishEntry(serving.id)} />
          </Row>
        </Card>

        <Row justify="space-between">
          <Txt size={font.h3} weight="700">طابور الانتظار</Txt>
          <Chip label={`${waiting.length} مرضى`} />
        </Row>
        {waiting.map((q) => (
          <Card key={q.id}>
            <Row justify="space-between">
              <Row gap={10} style={{ flex: 1 }}>
                <View style={{ width: 38, height: 38, borderRadius: 19, backgroundColor: pal.surfaceHigh, alignItems: 'center', justifyContent: 'center' }}>
                  <Txt size={font.small} weight="700" center>{q.number}</Txt>
                </View>
                <View style={{ flex: 1 }}>
                  <Txt size={font.body} weight="700">{q.patientName}</Txt>
                  <Txt size={font.tiny} color={pal.textVariant}>{data.patients.find((p) => p.id === q.patientId)?.phone ?? ''}</Txt>
                </View>
              </Row>
              <Row gap={6}>
                <Pressable onPress={() => skipEntry(q.id)} style={{ padding: 6 }}>
                  <Ionicons name="play-skip-forward-outline" size={20} color={pal.textVariant} />
                </Pressable>
                <Pressable onPress={() => callNext()} style={{ padding: 6 }}>
                  <Ionicons name="arrow-back-circle-outline" size={22} color={pal.primary} />
                </Pressable>
              </Row>
            </Row>
          </Card>
        ))}
        {waiting.length === 0 ? <Card><Txt size={font.small} color={pal.textVariant} center>{t('لا توجد بيانات')}</Txt></Card> : null}

        <Divider />
        <Row justify="space-between">
          <Txt size={font.h3} weight="700">{t('مرضى بدون حجز')}</Txt>
          <Btn label="+ إضافة" kind="ghost" style={{ paddingVertical: 6 }} onPress={() => setWalkIn(true)} />
        </Row>

        {today.map((a) => (
          <Card key={a.id}>
            <Row justify="space-between">
              <View style={{ flex: 1 }}>
                <Txt size={font.body} weight="700">{a.patientName}</Txt>
                <Txt size={font.tiny} color={pal.textVariant}>{a.date} • {a.time} • {a.reason}</Txt>
              </View>
              <Btn label={t('تسجيل حضور')} style={{ paddingVertical: 8 }} onPress={() => { checkIn(a.id); flash('تم تسجيل الحضور'); }} />
            </Row>
          </Card>
        ))}
      </Screen>

      <Modal visible={walkIn} animationType="slide" transparent onRequestClose={() => setWalkIn(false)}>
        <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'flex-end' }}>
          <View style={{ backgroundColor: pal.surface, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: space.lg, gap: space.md }}>
            <Row justify="space-between">
              <Txt size={font.h2} weight="700">مريض بدون حجز</Txt>
              <Pressable onPress={() => setWalkIn(false)}><Ionicons name="close" size={22} color={pal.textVariant} /></Pressable>
            </Row>
            <Field label="الاسم الكامل" value={name} onChangeText={setName} placeholder="الاسم..." />
            <Field label="الهاتف" value={phone} onChangeText={setPhone} keyboard="numeric" placeholder="+212..." />
            <Btn label="تسجيل وإضافة للدور" disabled={!name.trim()} onPress={() => {
              const id = addPatient(name.trim(), phone.trim());
              const appt = data.appointments[0];
              checkIn(appt.id);
              setName(''); setPhone(''); setWalkIn(false); flash('تمت إضافة المريض إلى الطابور');
              void id;
            }} />
          </View>
        </View>
      </Modal>

      {toast ? (
        <View style={{ position: 'absolute', bottom: 80, alignSelf: 'center', backgroundColor: pal.text, paddingHorizontal: 16, paddingVertical: 8, borderRadius: radius.full }}>
          <Txt size={font.small} color={pal.bg}>{toast}</Txt>
        </View>
      ) : null}
      <BottomTabs role="receptionist" active="reception" />
    </View>
  );
}
