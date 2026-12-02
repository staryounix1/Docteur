import React from 'react';
import { Pressable, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { AppBar, Bar, Btn, Card, Chip, Divider, Row, Screen, Stat, Tag, Txt } from '../components';
import { useStore } from '../store';
import { font, radius, space } from '../theme';
import { BottomTabs } from '../nav';

export function FinanceScreen() {
  const { pal, t, back, data, payInvoice, restock } = useStore();
  const paid = data.invoices.filter((i) => i.status === 'paid');
  const pending = data.invoices.filter((i) => i.status === 'pending');
  const total = paid.reduce((s, i) => s + i.amount, 0);
  const stockValue = data.stock.reduce((s, i) => s + i.quantity * i.price, 0);
  const low = data.stock.filter((s) => s.quantity <= s.threshold);

  return (
    <View style={{ flex: 1, backgroundColor: pal.bg }}>
      <AppBar title={t('المالية ومخزون العيادة')} onBack={back} right={<Tag label="دجنبر" />} />
      <Screen>
        <Txt size={font.small} color={pal.textVariant}>{t('اليوم')}</Txt>
        <Row gap={space.sm}>
          <Card style={{ flex: 1 }}>
            <Stat value={`${total}`} label="دخل محصّل (درهم)" icon="cash-outline" tone={pal.secondary} />
            <Txt size={font.tiny} color={pal.secondary} style={{ marginTop: 4 }}>+12% عن أمس</Txt>
          </Card>
          <Card style={{ flex: 1 }}>
            <Stat value={`${pending.reduce((s, i) => s + i.amount, 0)}`} label="في انتظار الأداء" icon="time-outline" tone={pal.warning} />
            <Txt size={font.tiny} color={pal.textVariant} style={{ marginTop: 4 }}>{pending.length} فواتير</Txt>
          </Card>
        </Row>

        <Card>
          <Row justify="space-between">
            <Txt size={font.h3} weight="700">تطور الدخل — هذا الأسبوع</Txt>
            <Tag label={`${stockValue} درهم مخزون`} tone="purple" />
          </Row>
          <Row gap={6} align="flex-end" style={{ height: 100, marginTop: space.md }}>
            {[45, 62, 38, 88, 74, 52, 96].map((h, i) => (
              <View key={i} style={{ flex: 1, alignItems: 'center', gap: 4 }}>
                <View style={{ width: '80%', height: `${h}%`, backgroundColor: i === 6 ? pal.primary : pal.primaryContainer, borderRadius: 4, opacity: i === 6 ? 1 : 0.55 }} />
                <Txt size={9} color={pal.textVariant} center>{['س', 'ح', 'ن', 'ث', 'ر', 'خ', 'ج'][i]}</Txt>
              </View>
            ))}
          </Row>
        </Card>

        <Row justify="space-between">
          <Txt size={font.h3} weight="700">الفواتير</Txt>
          <Chip label={`${data.invoices.length} فاتورة`} />
        </Row>
        {data.invoices.slice(0, 6).map((inv) => (
          <Card key={inv.id}>
            <Row justify="space-between">
              <View style={{ flex: 1 }}>
                <Txt size={font.body} weight="700">{inv.patientName}</Txt>
                <Txt size={font.tiny} color={pal.textVariant}>{inv.items} • {inv.date} • {inv.method}</Txt>
              </View>
              <View style={{ alignItems: 'flex-end', gap: 4 }}>
                <Txt size={font.body} weight="700" center>{inv.amount} د.م</Txt>
                {inv.status === 'paid'
                  ? <Tag label="مدفوعة" tone="green" />
                  : <Pressable onPress={() => payInvoice(inv.id)}><Tag label="تحصيل" tone="amber" /></Pressable>}
              </View>
            </Row>
          </Card>
        ))}

        <Divider />
        <Row justify="space-between">
          <Txt size={font.h3} weight="700">مخزون الأدوية</Txt>
          <Tag label={`${low.length} نواقص`} tone={low.length ? 'red' : 'green'} />
        </Row>
        {low.length ? (
          <Card style={{ backgroundColor: pal.errorContainer, borderColor: 'transparent' }}>
            <Row gap={8}>
              <Ionicons name="alert-circle" size={18} color={pal.onErrorContainer} />
              <Txt size={font.small} color={pal.onErrorContainer} style={{ flex: 1 }}>
                {low.map((l) => l.name).join('، ')} تحت الحد الأدنى — يُنصح بطلب التزويد.
              </Txt>
            </Row>
          </Card>
        ) : null}

        {data.stock.map((s) => (
          <Card key={s.id}>
            <Row justify="space-between">
              <View style={{ flex: 1, gap: 2 }}>
                <Txt size={font.body} weight="700">{s.name}</Txt>
                <Txt size={font.tiny} color={pal.textVariant}>{s.form} • {s.price} د.م</Txt>
                <View style={{ marginTop: 6, width: '80%' }}>
                  <Bar value={(s.quantity / Math.max(s.threshold * 4, 1)) * 100} tone={s.quantity <= s.threshold ? pal.error : pal.secondary} />
                </View>
              </View>
              <Row gap={8}>
                <Txt size={font.h3} weight="700" center color={s.quantity <= s.threshold ? pal.error : pal.text}>{s.quantity}</Txt>
                <Btn label="+10" kind="ghost" style={{ paddingVertical: 6, paddingHorizontal: 10 }} onPress={() => restock(s.id, 10)} />
              </Row>
            </Row>
          </Card>
        ))}
      </Screen>
      <BottomTabs role="doctor" active="finance" />
    </View>
  );
}
