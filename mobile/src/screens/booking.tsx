import React, { useMemo, useState } from 'react';
import { View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { AppBar, Avatar, Btn, Card, Divider, Field, Row, Screen, Tag, Txt } from '../components';
import { useStore } from '../store';
import { font, radius, space } from '../theme';
import { BottomTabs } from '../nav';

const days = [
  { key: '2026-12-03', label: 'الخميس', day: '03' },
  { key: '2026-12-04', label: 'الجمعة', day: '04' },
  { key: '2026-12-05', label: 'السبت', day: '05', closed: true },
  { key: '2026-12-07', label: 'الإثنين', day: '07' },
];

const slots = ['09:00', '10:30', '11:30', '14:00', '16:30', '17:15'];

export function BookingScreen() {
  const { pal, t, go, back, data, bookAppointment } = useStore();
  const [day, setDay] = useState(days[0].key);
  const [slot, setSlot] = useState('11:30');
  const [symptoms, setSymptoms] = useState('');
  const [duration, setDuration] = useState('');
  const [meds, setMeds] = useState('');
  const [done, setDone] = useState<string | null>(null);

  const taken = useMemo(
    () => new Set(data.appointments.filter((a) => a.date === day && a.status !== 'cancelled').map((a) => a.time)),
    [data.appointments, day],
  );

  if (done) {
    return (
      <View style={{ flex: 1, backgroundColor: pal.bg }}>
        <AppBar title={t('حجز وتدبير المواعيد')} onBack={back} />
        <Screen>
          <Card style={{ alignItems: 'center', gap: 12, paddingVertical: space.xl }}>
            <View style={{ width: 68, height: 68, borderRadius: 34, backgroundColor: pal.secondaryContainer, alignItems: 'center', justifyContent: 'center' }}>
              <Ionicons name="checkmark" size={38} color={pal.onSecondaryContainer} />
            </View>
            <Txt size={font.h1} weight="700" center>تم تأكيد الحجز</Txt>
            <Txt size={font.body} color={pal.textVariant} center>{done}</Txt>
            <Txt size={font.small} color={pal.textVariant} center>سيصلك تذكير على واتساب قبل الموعد بساعة.</Txt>
            <Row gap={8} style={{ marginTop: space.sm, alignSelf: 'stretch' }}>
              <Btn label={t('حسناً')} style={{ flex: 1 }} onPress={() => go('patient-home')} />
              <Btn label={t('المواعيد')} kind="ghost" style={{ flex: 1 }} onPress={() => go('record')} />
            </Row>
          </Card>
        </Screen>
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: pal.bg }}>
      <AppBar title={t('حجز وتدبير المواعيد')} onBack={back} right={<Ionicons name="calendar-clear-outline" size={22} color={pal.textVariant} />} />
      <Screen>
        <Card>
          <Row gap={12}>
            <Avatar name="د. يوسف المنصوري" size={52} />
            <View style={{ flex: 1, gap: 2 }}>
              <Txt size={font.h3} weight="700">{t('د. يوسف المنصوري')}</Txt>
              <Txt size={font.small} color={pal.textVariant}>{t('استشارة طبية • 300 درهم')}</Txt>
              <Tag label={t('متاح')} tone="green" />
            </View>
          </Row>
        </Card>

        <Txt size={font.h3} weight="700">{t('اختر اليوم')}</Txt>
        <Row gap={8}>
          {days.map((d) => {
            const active = day === d.key;
            return (
              <View key={d.key} style={{ flex: 1 }}>
                <Btn
                  label={d.closed ? t('عطلة') : `${d.label}\n${d.day}`}
                  kind={active ? 'primary' : 'ghost'}
                  disabled={d.closed}
                  onPress={() => setDay(d.key)}
                />
              </View>
            );
          })}
        </Row>

        <Txt size={font.h3} weight="700">{t('اختر الوقت')}</Txt>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {slots.map((s) => {
            const busy = taken.has(s);
            const active = slot === s;
            return (
              <View key={s} style={{ width: '31%' }}>
                <Btn
                  label={s}
                  kind={active ? 'primary' : busy ? 'soft' : 'ghost'}
                  disabled={busy}
                  onPress={() => setSlot(s)}
                />
              </View>
            );
          })}
        </View>

        <Divider />
        <Txt size={font.h3} weight="700">{t('استمارة ما قبل الزيارة')}</Txt>
        <Field label={t('الأعراض الحالية')} value={symptoms} onChangeText={setSymptoms} placeholder="مثال: صداع متكرر، دوخة خفيفة..." multiline />
        <Row gap={space.sm}>
          <View style={{ flex: 1 }}><Field label={t('المدة')} value={duration} onChangeText={setDuration} placeholder="3 أيام" /></View>
          <View style={{ flex: 1 }}><Field label="الهاتف" value="+212 6 61 20 44 87" onChangeText={() => {}} keyboard="numeric" /></View>
        </Row>
        <Field label={t('الأدوية الحالية')} value={meds} onChangeText={setMeds} placeholder="Amlodipine 5mg..." />

        <Btn
          label={`${t('تأكيد الحجز')} — ${slot}`}
          icon="checkmark-circle-outline"
          onPress={() => {
            bookAppointment({ date: day, time: slot, reason: 'استشارة طبية', symptoms, duration, meds });
            const label = `${days.find((d) => d.key === day)?.label} ${days.find((d) => d.key === day)?.day} — ${slot}`;
            setDone(label);
          }}
          style={{ marginTop: space.sm }}
        />
      </Screen>
      <BottomTabs role="patient" active="booking" />
    </View>
  );
}
