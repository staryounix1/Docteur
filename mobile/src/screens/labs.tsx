import React, { useMemo, useState } from 'react';
import { Modal, Pressable, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { AppBar, Bar, Btn, Card, Chip, Divider, Field, Row, Screen, Tag, Txt } from '../components';
import { useStore } from '../store';
import { font, radius, space } from '../theme';
import { BottomTabs } from '../nav';

const filters = ['الكل', 'تحاليل الدم', 'راديو وإيكو'] as const;

export function LabsScreen() {
  const { pal, t, back, data, addLab } = useStore();
  const [filter, setFilter] = useState<(typeof filters)[number]>('الكل');
  const [uploadOpen, setUploadOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [summary, setSummary] = useState('');
  const [category, setCategory] = useState<'blood' | 'imaging'>('blood');

  const labs = useMemo(() => {
    if (filter === 'تحاليل الدم') return data.labs.filter((l) => l.category === 'blood');
    if (filter === 'راديو وإيكو') return data.labs.filter((l) => l.category === 'imaging');
    return data.labs;
  }, [data.labs, filter]);

  const counts = {
    all: data.labs.length,
    blood: data.labs.filter((l) => l.category === 'blood').length,
    imaging: data.labs.filter((l) => l.category === 'imaging').length,
  };

  const ldl = data.labs.filter((l) => l.title.includes('الكوليسترول'));

  return (
    <View style={{ flex: 1, backgroundColor: pal.bg }}>
      <AppBar title={t('أرشيف التحاليل والأشعة')} onBack={back} right={<Tag label={`${labs.length} وثيقة`} />} />
      <Screen>
        <Pressable onPress={() => setUploadOpen(true)} style={{
          borderWidth: 2, borderColor: pal.primary, borderStyle: 'dashed', borderRadius: radius.lg,
          paddingVertical: space.xl, alignItems: 'center', gap: 6, backgroundColor: pal.surfaceLow,
        }}>
          <View style={{ width: 48, height: 48, borderRadius: 24, backgroundColor: pal.primary, alignItems: 'center', justifyContent: 'center' }}>
            <Ionicons name="cloud-upload-outline" size={24} color="#FFFFFF" />
          </View>
          <Txt size={font.body} weight="700">{t('رفع تحليل أو أشعة جديدة')}</Txt>
          <Txt size={font.small} color={pal.textVariant} center>{t('صور عالية الدقة أو ملفات PDF')}</Txt>
          <Btn label={t('اختيار ملف للرفع')} kind="ghost" style={{ marginTop: 6, paddingVertical: 8 }} />
        </Pressable>

        <Row gap={8}>
          {filters.map((f) => {
            const count = f === 'الكل' ? counts.all : f === 'تحاليل الدم' ? counts.blood : counts.imaging;
            return <Chip key={f} label={`${t(f)} (${count})`} active={filter === f} onPress={() => setFilter(f)} />;
          })}
        </Row>

        <Card>
          <Row justify="space-between">
            <View>
              <Txt size={font.small} color={pal.textVariant}>مقاونة الكوليسترول LDL</Txt>
              <Row gap={8}>
                <Txt size={font.h1} weight="700">1.9 g/L</Txt>
                <Tag label="تحسن 14%" tone="green" />
              </Row>
            </View>
            <Ionicons name="trending-down" size={26} color={pal.secondary} />
          </Row>
          <View style={{ marginTop: space.md, gap: 8 }}>
            <Row justify="space-between">
              <Txt size={font.tiny} color={pal.textVariant} center>سبتمبر 2.2</Txt>
              <Txt size={font.tiny} color={pal.textVariant} center>نونبر 1.9</Txt>
            </Row>
            <Bar value={86} tone={pal.secondary} />
            <Txt size={font.tiny} color={pal.textVariant}>{ldl.length} قياسات مسجلة • الهدف أقل من 2.0 g/L</Txt>
          </View>
        </Card>

        <Txt size={font.h3} weight="700">{t('الوثائق')}</Txt>
        {labs.map((l) => (
          <Card key={l.id}>
            <Row justify="space-between">
              <Row gap={10}>
                <View style={{
                  width: 40, height: 40, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center',
                  backgroundColor: l.category === 'blood' ? pal.errorContainer : pal.primaryContainer,
                }}>
                  <Ionicons
                    name={l.category === 'blood' ? 'water-outline' : 'scan-outline'}
                    size={20}
                    color={l.category === 'blood' ? pal.onErrorContainer : '#FFFFFF'}
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Txt size={font.body} weight="700" numberLines={1}>{l.title}</Txt>
                  <Txt size={font.tiny} color={pal.textVariant}>{l.examDate} • {l.summary}</Txt>
                </View>
              </Row>
              {l.trend ? <Tag label={l.trend} tone="green" /> : null}
            </Row>
          </Card>
        ))}
        {labs.length === 0 ? (
          <Card><Txt size={font.small} color={pal.textVariant} center>{t('لا توجد بيانات')}</Txt></Card>
        ) : null}
      </Screen>

      <Modal visible={uploadOpen} animationType="slide" transparent onRequestClose={() => setUploadOpen(false)}>
        <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'flex-end' }}>
          <View style={{ backgroundColor: pal.surface, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: space.lg, gap: space.md }}>
            <Row justify="space-between">
              <Txt size={font.h2} weight="700">{t('رفع تحليل أو أشعة جديدة')}</Txt>
              <Pressable onPress={() => setUploadOpen(false)}><Ionicons name="close" size={22} color={pal.textVariant} /></Pressable>
            </Row>
            <Divider />
            <Field label="عنوان الوثيقة" value={title} onChangeText={setTitle} placeholder="مثال: تحليل السكر التراكمي" />
            <Field label="الملخص / النتيجة" value={summary} onChangeText={setSummary} placeholder="HbA1c 6.4%" />
            <Row gap={8}>
              <Chip label="تحاليل الدم" active={category === 'blood'} onPress={() => setCategory('blood')} />
              <Chip label="راديو وإيكو" active={category === 'imaging'} onPress={() => setCategory('imaging')} />
            </Row>
            <Btn
              label="إضافة الوثيقة"
              icon="cloud-upload-outline"
              disabled={!title.trim()}
              onPress={() => {
                addLab({ title: title.trim(), category, summary: summary.trim() || 'تم الرفع' });
                setTitle(''); setSummary(''); setUploadOpen(false);
              }}
            />
          </View>
        </View>
      </Modal>
      <BottomTabs role="patient" active="labs" />
    </View>
  );
}
