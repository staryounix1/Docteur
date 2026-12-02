import React, { useState } from 'react';
import { Pressable, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { AppBar, Avatar, Btn, Card, Chip, Divider, Row, Screen, Stat, Tag, Txt } from '../components';
import { useStore } from '../store';
import { font, radius, space } from '../theme';
import { BottomTabs } from '../nav';

export function DoctorHomeScreen() {
  const { pal, t, back, data, go, setAppointmentStatus, dark, toggleDark, setRole } = useStore();
  const [tab, setTab] = useState<'today' | 'week'>('today');
  const today = data.appointments.filter((a) => a.date === '2026-12-03' || a.status === 'waiting' || a.status === 'in_progress');
  const revenue = data.invoices.filter((i) => i.status === 'paid').reduce((s, i) => s + i.amount, 0);
  const waiting = data.queue.filter((q) => q.status === 'waiting').length;

  const statusTag = (s: string) => {
    if (s === 'in_progress') return <Tag label="جارٍ الكشف" tone="green" />;
    if (s === 'waiting') return <Tag label="في الانتظار" tone="amber" />;
    if (s === 'done') return <Tag label="منتهي" />;
    if (s === 'postponed') return <Tag label="مؤجل" tone="red" />;
    return <Tag label="مؤكد" tone="purple" />;
  };

  return (
    <View style={{ flex: 1, backgroundColor: pal.bg }}>
      <AppBar
        title={t('لوحة الطبيب')}
        subtitle={t('اليوم') + ' • 2026-12-03'}
        onBack={back}
        right={
          <Row gap={6}>
            <View style={{ backgroundColor: pal.secondaryContainer, paddingHorizontal: 8, paddingVertical: 3, borderRadius: radius.full }}>
              <Txt size={font.tiny} weight="700" color={pal.onSecondaryContainer}>متصل</Txt>
            </View>
            <Pressable onPress={toggleDark} hitSlop={8}>
              <Ionicons name={dark ? 'sunny-outline' : 'moon-outline'} size={20} color={pal.textVariant} />
            </Pressable>
          </Row>
        }
      />
      <Screen>
        <Card>
          <Row gap={12}>
            <Avatar name="د. يوسف المنصوري" size={52} tone={pal.primary} />
            <View style={{ flex: 1 }}>
              <Txt size={font.h3} weight="700">{t('د. يوسف المنصوري')}</Txt>
              <Txt size={font.small} color={pal.textVariant}>طبيب عام • عيادة شفاء</Txt>
              <Txt size={font.tiny} color={pal.textVariant}>الرباط، المغرب</Txt>
            </View>
            <View style={{ alignItems: 'center' }}>
              <Txt size={font.h2} weight="700" color={pal.secondary}>4.9</Txt>
              <Txt size={font.tiny} color={pal.textVariant} center>تقييم</Txt>
            </View>
          </Row>
        </Card>

        <Row gap={space.sm}>
          <Card style={{ flex: 1 }}><Stat value="8" label="مواعيد اليوم" icon="calendar-outline" /></Card>
          <Card style={{ flex: 1 }}><Stat value={`${revenue}`} label="دخل اليوم (درهم)" icon="cash-outline" tone={pal.secondary} /></Card>
        </Row>
        <Row gap={space.sm}>
          <Card style={{ flex: 1 }}><Stat value={`${waiting}`} label="في الانتظار" icon="people-outline" tone={pal.warning} /></Card>
          <Card style={{ flex: 1 }}><Stat value="2" label="مراقبة اليوم" icon="pulse-outline" /></Card>
        </Row>

        <Row justify="space-between" style={{ marginTop: space.sm }}>
          <Txt size={font.h3} weight="700">{t('لوحة المواعيد')}</Txt>
          <Row gap={6}>
            <Chip label={t('اليوم')} active={tab === 'today'} onPress={() => setTab('today')} />
            <Chip label="الأسبوع" active={tab === 'week'} onPress={() => setTab('week')} />
          </Row>
        </Row>

        {(tab === 'today' ? today : data.appointments).map((a) => (
          <Card key={a.id} accent={a.status === 'in_progress' ? pal.secondary : undefined}>
            <Row justify="space-between">
              <Row gap={10} style={{ flex: 1 }}>
                <View style={{ width: 52, alignItems: 'center' }}>
                  <Txt size={font.body} weight="700" center>{a.time}</Txt>
                  <Txt size={font.tiny} color={pal.textVariant} center>{a.isWalkIn ? 'بدون حجز' : 'حجز'}</Txt>
                </View>
                <View style={{ flex: 1, gap: 3 }}>
                  <Txt size={font.body} weight="700" numberLines={1}>{a.patientName}</Txt>
                  <Txt size={font.small} color={pal.textVariant} numberLines={1}>{a.reason}</Txt>
                  <Row gap={6}>
                    {statusTag(a.status)}
                    <Tag label={`${a.price} درهم`} />
                  </Row>
                </View>
              </Row>
              <Ionicons name="chevron-back" size={18} color={pal.outline} />
            </Row>
            <Divider style={{ marginVertical: space.md }} />
            <Row gap={8}>
              <Btn label={t('قبول')} kind="ghost" style={{ flex: 1, paddingVertical: 9 }} onPress={() => setAppointmentStatus(a.id, 'confirmed')} />
              <Btn
                label={t('بدء الكشف')}
                style={{ flex: 1, paddingVertical: 9 }}
                onPress={() => { setAppointmentStatus(a.id, 'in_progress'); go('consultation', { appointmentId: a.id }); }}
              />
              <Btn label={t('تأجيل')} kind="soft" style={{ paddingVertical: 9, paddingHorizontal: 12 }} onPress={() => setAppointmentStatus(a.id, 'postponed')} />
            </Row>
          </Card>
        ))}

        <Card onPress={() => { setRole('receptionist'); go('reception'); }}>
          <Row justify="space-between">
            <Txt size={font.small} color={pal.textVariant}>الانتقال إلى واجهة الاستقبال</Txt>
            <Ionicons name="people-outline" size={18} color={pal.primary} />
          </Row>
        </Card>
      </Screen>
      <BottomTabs role="doctor" active="doctor-home" />
    </View>
  );
}
