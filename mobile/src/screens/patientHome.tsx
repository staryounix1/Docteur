import React, { useState } from 'react';
import { Pressable, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { AppBar, Avatar, Bar, Btn, Card, Chip, Divider, HeroHeader, Row, Screen, Tag, Txt } from '../components';
import { useStore } from '../store';
import { font, radius, space } from '../theme';
import { BottomTabs } from '../nav';

export function PatientHeader({ title, subtitle }: { title: string; subtitle: string }) {
  const { pal, lang, setLang, dark, toggleDark, dir } = useStore();
  return (
    <View style={{ flexDirection: dir, alignItems: 'center', gap: 10, paddingHorizontal: space.lg, paddingVertical: 10 }}>
      <Avatar name="نادية بنعلي" />
      <View style={{ flex: 1 }}>
        <Txt size={font.h3} weight="700" numberLines={1}>{title}</Txt>
        <Txt size={font.tiny} color={pal.textVariant} numberLines={1}>{subtitle}</Txt>
      </View>
      <Row gap={4}>
        {(['ar', 'fr'] as const).map((l) => (
          <Pressable key={l} onPress={() => setLang(l)} style={{
            paddingHorizontal: 7, paddingVertical: 3, borderRadius: radius.sm,
            backgroundColor: lang === l ? pal.primary : 'transparent',
          }}>
            <Txt size={font.tiny} weight="700" center color={lang === l ? pal.onPrimary : pal.textVariant}>{l.toUpperCase()}</Txt>
          </Pressable>
        ))}
      </Row>
      <Pressable onPress={toggleDark} hitSlop={10} style={{ padding: 4 }}>
        <Ionicons name={dark ? 'sunny-outline' : 'moon-outline'} size={20} color={pal.textVariant} />
      </Pressable>
    </View>
  );
}

export function PatientHomeScreen() {
  const { pal, t, data, go, queueFor, myNextAppointment, setAppointmentStatus, setRole } = useStore();
  const { entry, ahead } = queueFor('p-nadia');
  const next = myNextAppointment();
  const [doseTaken, setDoseTaken] = useState(false);
  const position = entry ? data.queue.filter((q) => q.status === 'waiting').sort((a, b) => a.number - b.number).findIndex((q) => q.id === entry.id) + 1 : 0;

  return (
    <View style={{ flex: 1, backgroundColor: pal.bg }}>
      <Screen>
        <PatientHeader title={`${t('مرحباً')}, نادية`} subtitle={t('حساب المريض • ملف محمي')} />

        <HeroHeader>
          <Row justify="space-between">
            <View>
              <Txt size={font.small} color="#D8D4FF">{t('تتبع الدور المباشر')}</Txt>
              <Txt size={font.small} color="#FFFFFF" weight="600">{t('عيادة د. المنصوري')}</Txt>
            </View>
            <View style={{ backgroundColor: 'rgba(255,255,255,0.18)', paddingHorizontal: 10, paddingVertical: 4, borderRadius: radius.full }}>
              <Txt size={font.tiny} color="#FFFFFF" weight="700" center>LIVE</Txt>
            </View>
          </Row>

          <Row justify="space-between" style={{ marginTop: space.sm }}>
            <View style={{ flex: 1 }}>
              <Txt size={font.tiny} color="#D8D4FF">{t('دورك الحالي')}</Txt>
              <Txt size={40} weight="700" color="#FFFFFF" center style={{ alignSelf: 'flex-start' }}>#{entry?.number ?? 14}</Txt>
            </View>
            <View style={{ alignItems: 'center', gap: 4 }}>
              <View style={{ width: 54, height: 54, borderRadius: 27, backgroundColor: 'rgba(255,255,255,0.2)', alignItems: 'center', justifyContent: 'center' }}>
                <Ionicons name="hourglass-outline" size={26} color="#FFFFFF" />
              </View>
              <Txt size={font.tiny} color="#FFFFFF" center>{entry ? `${ahead} ${t('أمامك')}` : t('غير مسجل')}</Txt>
            </View>
          </Row>

          <View style={{ marginTop: space.sm, gap: 8 }}>
            <Row justify="space-between">
              <Txt size={font.tiny} color="#D8D4FF">{t('يُفحص الآن')}: #11</Txt>
              <Txt size={font.tiny} color="#D8D4FF">{position ? `${position}/4` : '—'}</Txt>
            </Row>
            <Bar value={position ? ((4 - position + 1) / 4) * 100 : 0} tone="#86F2E4" />
          </View>
        </HeroHeader>

        <Card>
          <Row justify="space-between">
            <Row gap={10}>
              <View style={{ width: 44, height: 44, borderRadius: radius.md, backgroundColor: pal.primaryContainer, alignItems: 'center', justifyContent: 'center' }}>
                <Ionicons name="calendar-outline" size={22} color="#FFFFFF" />
              </View>
              <View>
                <Txt size={font.tiny} color={pal.textVariant}>{t('موعدك القادم')}</Txt>
                <Txt size={font.h3} weight="700">{next ? `${next.date === '2026-12-10' ? 'الخميس 10 دجنبر' : 'اليوم'} — ${next.time}` : '—'}</Txt>
                <Txt size={font.small} color={pal.textVariant}>{t('استشارة طبية')} • 300 درهم</Txt>
              </View>
            </Row>
            <Tag label="مؤكد" tone="green" />
          </Row>
          <Divider style={{ marginVertical: space.md }} />
          <Row gap={8}>
            <Btn label={t('تأكيد الحضور')} style={{ flex: 1 }} onPress={() => next && setAppointmentStatus(next.id, 'confirmed')} />
            <Btn label={t('تأجيل')} kind="ghost" style={{ flex: 1 }} onPress={() => go('booking')} />
          </Row>
        </Card>

        <Card accent={pal.secondary}>
          <Row justify="space-between">
            <Row gap={10}>
              <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: pal.secondaryContainer, alignItems: 'center', justifyContent: 'center' }}>
                <Ionicons name="medkit-outline" size={20} color={pal.onSecondaryContainer} />
              </View>
              <View>
                <Txt size={font.tiny} color={pal.textVariant}>{t('منبه الدواء اليوم')}</Txt>
                <Txt size={font.h3} weight="700">Amlodipine 5mg</Txt>
                <Txt size={font.small} color={pal.textVariant}>08:00 {t('صباحاً')} • {t('مساءً')} 20:00</Txt>
              </View>
            </Row>
            <Pressable onPress={() => setDoseTaken((v) => !v)} style={{
              width: 30, height: 30, borderRadius: 15, borderWidth: 2,
              borderColor: doseTaken ? pal.secondary : pal.outline,
              backgroundColor: doseTaken ? pal.secondary : 'transparent',
              alignItems: 'center', justifyContent: 'center',
            }}>
              {doseTaken ? <Ionicons name="checkmark" size={18} color="#FFFFFF" /> : null}
            </Pressable>
          </Row>
        </Card>

        <Txt size={font.h3} weight="700" style={{ marginTop: space.sm }}>{t('إجراءات سريعة')}</Txt>
        <Row gap={space.sm}>
          {[
            { icon: 'calendar-outline' as const, label: t('حجز موعد'), screen: 'booking' },
            { icon: 'folder-open-outline' as const, label: t('ملفي الطبي'), screen: 'record' },
            { icon: 'medkit-outline' as const, label: t('الوصفات'), screen: 'prescriptions' },
            { icon: 'flask-outline' as const, label: t('التحاليل'), screen: 'labs' },
          ].map((q) => (
            <Pressable key={q.label} onPress={() => go(q.screen)} style={{
              flex: 1, backgroundColor: pal.surface, borderRadius: radius.md, paddingVertical: 14, gap: 8,
              alignItems: 'center', borderWidth: 1, borderColor: pal.outlineVariant,
            }}>
              <Ionicons name={q.icon} size={22} color={pal.primary} />
              <Txt size={font.tiny} weight="600" center>{q.label}</Txt>
            </Pressable>
          ))}
        </Row>

        <Card onPress={() => { setRole('doctor'); go('doctor-home'); }} style={{ marginTop: space.sm }}>
          <Row justify="space-between">
            <Txt size={font.small} color={pal.textVariant}>تبديل الدور للتجربة</Txt>
            <Chip label="دخول الطبيب" onPress={() => { setRole('doctor'); go('doctor-home'); }} />
          </Row>
        </Card>
      </Screen>
      <BottomTabs role="patient" active="patient-home" />
    </View>
  );
}
