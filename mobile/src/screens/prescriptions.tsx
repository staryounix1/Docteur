import React, { useState } from 'react';
import { Alert, Pressable, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { AppBar, Btn, Card, Divider, QrCode, Row, Screen, Tag, Txt } from '../components';
import { useStore } from '../store';
import { font, radius, space } from '../theme';
import { BottomTabs } from '../nav';

export function PrescriptionsScreen() {
  const { pal, t, back, data, requestRefill } = useStore();
  const rx = data.prescriptions[0];
  const [taken, setTaken] = useState<Record<string, boolean>>({});
  const [requested, setRequested] = useState(false);

  return (
    <View style={{ flex: 1, backgroundColor: pal.bg }}>
      <AppBar title={t('الوصفات ومنبه الدواء')} onBack={back} right={<Tag label="Rx" tone="green" />} />
      <Screen>
        <Txt size={font.h3} weight="700">{t('الوصفة الإلكترونية')}</Txt>
        <Card>
          <Row justify="space-between" align="flex-start">
            <View style={{ flex: 1, gap: 2 }}>
              <Tag label="Ordonnance" tone="green" />
              <Txt size={font.h2} weight="700" style={{ marginTop: 4 }}>{rx.reference}</Txt>
              <Txt size={font.small} color={pal.textVariant}>{rx.issuedAt} • {rx.doctorName}</Txt>
              <Txt size={font.small} color={pal.textVariant}>{rx.patientName}</Txt>
            </View>
            <QrCode seed={rx.reference} />
          </Row>

          <Divider style={{ marginVertical: space.md }} />

          {rx.items.map((it, idx) => (
            <View key={it.name} style={{ gap: 4, marginBottom: idx < rx.items.length - 1 ? space.md : 0 }}>
              <Row justify="space-between">
                <Txt size={font.body} weight="700">{it.name}</Txt>
                <Txt size={font.tiny} color={pal.textVariant} center>{`${it.duration} jours`}</Txt>
              </Row>
              <Txt size={font.small} color={pal.textVariant}>{`${it.dosage} • ${it.frequency} • ${it.instructions}`}</Txt>
              <View style={{ height: 1, backgroundColor: pal.outlineVariant, marginTop: 6, opacity: 0.6 }} />
            </View>
          ))}

          <Row gap={8} style={{ marginTop: space.md }}>
            <Btn label={t('تحميل / طباعة PDF')} icon="document-text-outline" style={{ flex: 1 }} onPress={() => Alert.alert('PDF', 'تم تنزيل الوصفة بصيغة PDF في مجلد التنزيلات.')} />
            <Btn
              label={requested ? 'تم الإرسال' : t('طلب تجديد شهري')}
              kind={requested ? 'soft' : 'ghost'}
              disabled={requested}
              style={{ flex: 1 }}
              onPress={() => { requestRefill(rx.id); setRequested(true); }}
            />
          </Row>
        </Card>

        <Row justify="space-between" style={{ marginTop: space.sm }}>
          <Txt size={font.h3} weight="700">{t('منبه الدواء')}</Txt>
          <Tag label={`${rx.items.length} أدوية`} tone="purple" />
        </Row>

        {rx.items.map((it) => (
          <Card key={`r-${it.name}`} accent={pal.secondary}>
            <Row justify="space-between">
              <Row gap={10}>
                <View style={{ width: 38, height: 38, borderRadius: 19, backgroundColor: pal.secondaryContainer, alignItems: 'center', justifyContent: 'center' }}>
                  <Ionicons name="alarm-outline" size={20} color={pal.onSecondaryContainer} />
                </View>
                <View>
                  <Txt size={font.body} weight="700">{it.name}</Txt>
                  <Txt size={font.small} color={pal.textVariant}>{`${it.instructions} • ${it.frequency}`}</Txt>
                </View>
              </Row>
              <View style={{ gap: 6 }}>
                {['08:00', '20:00'].map((time) => {
                  const key = `${it.name}-${time}`;
                  const on = taken[key];
                  return (
                    <Pressable key={time} onPress={() => setTaken((v) => ({ ...v, [key]: !on }))} style={{
                      flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 8, paddingVertical: 4,
                      borderRadius: radius.full, backgroundColor: on ? pal.secondaryContainer : pal.surfaceLow,
                    }}>
                      <Ionicons name={on ? 'checkmark-circle' : 'ellipse-outline'} size={14} color={on ? pal.onSecondaryContainer : pal.outline} />
                      <Txt size={font.tiny} weight="700" center color={on ? pal.onSecondaryContainer : pal.textVariant}>{time}</Txt>
                    </Pressable>
                  );
                })}
              </View>
            </Row>
          </Card>
        ))}

        <Card style={{ backgroundColor: pal.surfaceLow }}>
          <Row gap={8}>
            <Ionicons name="information-circle-outline" size={18} color={pal.primary} />
            <Txt size={font.small} color={pal.textVariant} style={{ flex: 1 }}>
              الإشعارات تُرسل حتى بدون إنترنت، وتظهر في شاشة القفل عند الجرعة.
            </Txt>
          </Row>
        </Card>
      </Screen>
      <BottomTabs role="patient" active="prescriptions" />
    </View>
  );
}
