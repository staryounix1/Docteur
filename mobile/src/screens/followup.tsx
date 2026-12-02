import React, { useState } from 'react';
import { View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { AppBar, Btn, Card, Chip, Divider, Field, Row, Screen, Tag, Txt } from '../components';
import { useStore } from '../store';
import { font, radius, space } from '../theme';
import { BottomTabs } from '../nav';

const templates = [
  'تذكير: موعدك غداً مع د. المنصوري. هل تؤكد الحضور؟',
  'كيف تشعر بعد الاستشارة؟ نرجو إخبارنا في حال ظهور أي أعراض.',
  'نتائج تحاليلك جاهزة، يمكنك الاطلاع عليها من التطبيق.',
];

export function FollowUpScreen() {
  const { pal, t, back, data, sendMessage } = useStore();
  const [selected, setSelected] = useState('p-nadia');
  const [draft, setDraft] = useState('');
  const patient = data.patients.find((p) => p.id === selected);
  const thread = data.messages.filter((m) => m.patientId === selected);

  return (
    <View style={{ flex: 1, backgroundColor: pal.bg }}>
      <AppBar title={t('المتابعة وإشعارات واتساب')} onBack={back} right={<Tag label="WhatsApp" tone="green" />} />
      <Screen>
        <Row gap={8}>
          {data.patients.slice(0, 4).map((p) => (
            <Chip key={p.id} label={p.name.split(' ')[0]} active={selected === p.id} onPress={() => setSelected(p.id)} />
          ))}
        </Row>

        <Card>
          <Row justify="space-between">
            <View>
              <Txt size={font.h3} weight="700">{patient?.name}</Txt>
              <Txt size={font.tiny} color={pal.textVariant}>{patient?.phone}</Txt>
            </View>
            <Tag label="متصل" tone="green" />
          </Row>
        </Card>

        <Txt size={font.h3} weight="700">المحادثة</Txt>
        {thread.length === 0 ? (
          <Card><Txt size={font.small} color={pal.textVariant} center>لا رسائل بعد — ابدأ بمتابعة.</Txt></Card>
        ) : (
          thread.map((m) => (
            <View key={m.id} style={{ alignItems: m.direction === 'out' ? 'flex-start' : 'flex-end' }}>
              <View style={{
                backgroundColor: m.direction === 'out' ? pal.surface : pal.primaryContainer,
                borderRadius: radius.lg, padding: space.md, maxWidth: '88%',
                borderWidth: 1, borderColor: m.direction === 'out' ? pal.outlineVariant : 'transparent',
              }}>
                <Txt size={font.body} color={m.direction === 'out' ? pal.text : '#FFFFFF'}>{m.body}</Txt>
                <Row gap={4} justify="flex-end" style={{ marginTop: 6 }}>
                  <Txt size={font.tiny} color={m.direction === 'out' ? pal.textVariant : '#D8D4FF'} center>{m.at.slice(11)}</Txt>
                  {m.direction === 'out' ? (
                    <Ionicons name={m.status === 'read' ? 'checkmark-done' : 'checkmark'} size={13} color={pal.secondary} />
                  ) : null}
                </Row>
              </View>
            </View>
          ))
        )}

        <Divider />
        <Txt size={font.small} weight="700" color={pal.textVariant}>رسائل جاهزة</Txt>
        <Row gap={6} style={{ flexWrap: 'wrap' }}>
          {templates.map((tp, i) => (
            <Chip key={i} label={['تذكير موعد', 'متابعة بعد الكشف', 'إشعار نتائج'][i]} onPress={() => setDraft(tp)} />
          ))}
        </Row>

        <Field label="الرسالة" value={draft} onChangeText={setDraft} multiline placeholder="اكتب رسالة..." />
        <Btn
          label={t('إرسال')}
          icon="logo-whatsapp"
          kind="secondary"
          disabled={!draft.trim()}
          onPress={() => { sendMessage(selected, draft.trim()); setDraft(''); }}
        />

        <Card style={{ backgroundColor: pal.surfaceLow }}>
          <Row gap={8}>
            <Ionicons name="time-outline" size={18} color={pal.primary} />
            <Txt size={font.small} color={pal.textVariant} style={{ flex: 1 }}>
              إشعارات المتابعة تلقائية: تذكير قبل الموعد بـ24 ساعة، ومتابعة بعد 3 أيام من الكشف.
            </Txt>
          </Row>
        </Card>
      </Screen>
      <BottomTabs role="doctor" active="followup" />
    </View>
  );
}
