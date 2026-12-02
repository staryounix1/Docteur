import React, { useState } from 'react';
import { Alert, Pressable, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { AppBar, Avatar, Btn, Card, Chip, Divider, Field, Row, Screen, Tag, Txt } from '../components';
import { useStore } from '../store';
import { font, radius, space } from '../theme';
import { BottomTabs } from '../nav';

const templates = [
  { title: 'ارتفاع ضغط الدم', diagnosis: 'ارتفاع ضغط الدم الأساسي', items: ['Amlodipine 5mg', 'Kardégic 75mg'] },
  { title: 'التهاب الحلق', diagnosis: 'التهاب البلعوم الحاد', items: ['Paracétamol 500mg'] },
  { title: 'متابعة سكري', diagnosis: 'سكري من النوع 2 غير مضبوط', items: ['Metformine 850mg'] },
];

const catalog = [
  { name: 'Amlodipine 5mg', dosage: 'قرص واحد', frequency: 'مرة يومياً' },
  { name: 'Kardégic 75mg', dosage: 'كيس واحد', frequency: 'مرة يومياً' },
  { name: 'Paracétamol 500mg', dosage: 'قرص', frequency: 'كل 8 ساعات' },
  { name: 'Metformine 850mg', dosage: 'قرص', frequency: 'مرتين يومياً' },
];

type Item = { name: string; dosage: string; frequency: string; duration: number; instructions: string };

export function ConsultationScreen() {
  const { pal, t, back, data, route, saveConsultation, go } = useStore();
  const appointmentId = (route.params?.appointmentId as string) ?? 'a-11';
  const appt = data.appointments.find((a) => a.id === appointmentId) ?? data.appointments[0];
  const patient = data.patients.find((p) => p.id === appt?.patientId);

  const [diagnosis, setDiagnosis] = useState('');
  const [notes, setNotes] = useState('');
  const [nextControl, setNextControl] = useState('2026-12-17');
  const [items, setItems] = useState<Item[]>([]);
  const [saved, setSaved] = useState<string | null>(null);

  const addItem = (name: string) => {
    const c = catalog.find((x) => x.name === name);
    if (!c || items.some((i) => i.name === name)) return;
    setItems((v) => [...v, { ...c, duration: 30, instructions: 'حسب التوجيهات' }]);
  };

  if (saved) {
    return (
      <View style={{ flex: 1, backgroundColor: pal.bg }}>
        <AppBar title={t('الكشف وتحرير الوصفة')} onBack={back} />
        <Screen>
          <Card style={{ alignItems: 'center', gap: 10, paddingVertical: space.xl }}>
            <View style={{ width: 64, height: 64, borderRadius: 32, backgroundColor: pal.secondaryContainer, alignItems: 'center', justifyContent: 'center' }}>
              <Ionicons name="checkmark-done" size={34} color={pal.onSecondaryContainer} />
            </View>
            <Txt size={font.h1} weight="700" center>تم حفظ الاستشارة</Txt>
            <Txt size={font.body} color={pal.textVariant} center>الوصفة {saved} جاهزة للمريض، وأُرسلت نسخة إلى واتساب.</Txt>
            <Row gap={8} style={{ alignSelf: 'stretch' }}>
              <Btn label="عرض الوصفات" style={{ flex: 1 }} onPress={() => go('prescriptions')} />
              <Btn label="رجوع للوحة" kind="ghost" style={{ flex: 1 }} onPress={() => go('doctor-home')} />
            </Row>
          </Card>
        </Screen>
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: pal.bg }}>
      <AppBar title={t('الكشف وتحرير الوصفة')} onBack={back} right={<Tag label="مسودة" tone="amber" />} />
      <Screen>
        <Card style={{ borderColor: pal.error, borderWidth: 1 }}>
          <Row justify="space-between">
            <Row gap={10}>
              <Avatar name={appt?.patientName ?? ''} />
              <View>
                <Txt size={font.h3} weight="700">{appt?.patientName} (#{appt?.id.replace('a-', '')})</Txt>
                <Txt size={font.small} color={pal.textVariant}>{patient?.birth} • {patient?.phone}</Txt>
              </View>
            </Row>
            <Tag label={patient?.blood ?? ''} tone="red" />
          </Row>
          {patient?.allergies?.length ? (
            <View style={{ marginTop: space.md, backgroundColor: pal.errorContainer, borderRadius: radius.md, padding: 10 }}>
              <Row gap={6}>
                <Ionicons name="warning" size={16} color={pal.onErrorContainer} />
                <Txt size={font.small} weight="700" color={pal.onErrorContainer}>
                  تنبيه: حساسية {patient.allergies.join('، ')}
                </Txt>
              </Row>
            </View>
          ) : null}
        </Card>

        <Txt size={font.h3} weight="700">{t('قوالب التشخيص')}</Txt>
        <Row gap={6} style={{ flexWrap: 'wrap' }}>
          {templates.map((tp) => (
            <Chip key={tp.title} label={tp.title} onPress={() => {
              setDiagnosis(tp.diagnosis);
              setNotes((n) => n || `${tp.diagnosis}. العلامات الحيوية مستقرة.`);
              tp.items.forEach(addItem);
            }} />
          ))}
        </Row>

        <Field label={t('التشخيص')} value={diagnosis} onChangeText={setDiagnosis} placeholder="التشخيص الرئيسي..." />
        <Field label={t('ملاحظات')} value={notes} onChangeText={setNotes} multiline placeholder="الضغط، النبض، التوصيات..." />

        <Divider />
        <Row justify="space-between">
          <Txt size={font.h3} weight="700">الأدوية الموصوفة</Txt>
          <Tag label={`${items.length}`} tone="purple" />
        </Row>

        {items.length === 0 ? (
          <Card><Txt size={font.small} color={pal.textVariant} center>لم تُضف أدوية بعد — اختر من القائمة أدناه.</Txt></Card>
        ) : (
          items.map((it, idx) => (
            <Card key={it.name}>
              <Row justify="space-between">
                <View style={{ flex: 1 }}>
                  <Txt size={font.body} weight="700">{it.name}</Txt>
                  <Txt size={font.small} color={pal.textVariant}>{`${it.dosage} • ${it.frequency}`}</Txt>
                </View>
                <Row gap={6}>
                  <Pressable onPress={() => setItems((v) => v.map((x, i) => i === idx ? { ...x, duration: Math.max(1, x.duration - 5) } : x))}>
                    <Ionicons name="remove-circle-outline" size={20} color={pal.textVariant} />
                  </Pressable>
                  <Txt size={font.small} weight="700" center>{it.duration}j</Txt>
                  <Pressable onPress={() => setItems((v) => v.map((x, i) => i === idx ? { ...x, duration: x.duration + 5 } : x))}>
                    <Ionicons name="add-circle-outline" size={20} color={pal.primary} />
                  </Pressable>
                </Row>
              </Row>
            </Card>
          ))
        )}

        <Txt size={font.small} weight="700" color={pal.textVariant}>إضافة من مخزون العيادة</Txt>
        <Row gap={6} style={{ flexWrap: 'wrap' }}>
          {catalog.map((c) => (
            <Chip key={c.name} label={`+ ${c.name}`} onPress={() => addItem(c.name)} />
          ))}
        </Row>

        <Field label={t('موعد المراقبة')} value={nextControl} onChangeText={setNextControl} placeholder="2026-12-17" />

        <Btn
          label={t('توليد الوصفة مع QR')}
          icon="qr-code-outline"
          disabled={!diagnosis.trim()}
          onPress={() => {
            const { reference } = saveConsultation({ appointmentId: appt.id, diagnosis, notes, nextControl, items });
            Alert.alert('تم', `الوصفة ${reference} جاهزة.`, [{ text: 'حسناً', onPress: () => setSaved(reference) }]);
          }}
        />
      </Screen>
      <BottomTabs role="doctor" active="consultation" />
    </View>
  );
}
