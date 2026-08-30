import { useEffect, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { useAuth } from '@contexts/AuthContext';
import { getAllStudents, type Student } from '@service/student.service';
import { createPayment } from '@service/payment.service';
import type { PaymentMethod } from '@entity/index';

const PAYMENT_METHODS: { id: PaymentMethod; label: string }[] = [
  { id: 'cash', label: 'نقدي' },
  { id: 'mobile_wallet', label: 'فودافون كاش / محفظة' },
  { id: 'card', label: 'فيزا / بطاقة' },
  { id: 'bank_transfer', label: 'تحويل بنكي' },
];

export default function AddPaymentScreen() {
  const { branchId, user } = useAuth();
  const [students, setStudents] = useState<Student[]>([]);
  const [selectedStudent, setSelectedStudent] = useState<Student | null>(null);
  const [totalFees, setTotalFees] = useState('200');
  const [discount, setDiscount] = useState('0');
  const [paidAmount, setPaidAmount] = useState('200');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('cash');
  const [notes, setNotes] = useState('');
  const [loading, setLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    async function load() {
      try {
        const list = await getAllStudents(branchId);
        setStudents(list);
      } catch (err) {
        console.error(err);
      }
    }
    load();
  }, [branchId]);

  const handleSave = async () => {
    if (!selectedStudent) {
      Alert.alert('تنبيه', 'يرجى اختيار الطالب أولاً');
      return;
    }
    const paid = parseFloat(paidAmount);
    if (isNaN(paid) || paid <= 0) {
      Alert.alert('تنبيه', 'يرجى إدخال المبلغ المدفوع بشكل صحيح');
      return;
    }

    setLoading(true);
    try {
      await createPayment({
        branchId,
        studentId: selectedStudent.id,
        totalFees: parseFloat(totalFees) || paid,
        discount: parseFloat(discount) || 0,
        paidAmount: paid,
        paymentDate: new Date().toISOString().slice(0, 10),
        paymentMethod,
        notes: notes.trim() || undefined,
        collectedBy: user?.id,
        walletAmountUsed: 0,
      });

      Alert.alert('نجاح', 'تم تسجيل التحصيل والمقبوضات بنجاح', [
        { text: 'حسناً', onPress: () => router.back() },
      ]);
    } catch (err: unknown) {
      Alert.alert('خطأ', err instanceof Error ? err.message : 'فشل في حفظ الدفعة');
    } finally {
      setLoading(false);
    }
  };

  const filteredStudents = students.filter(
    (s) =>
      s.fullName.includes(searchQuery) ||
      s.studentCode.includes(searchQuery) ||
      (s.parentPhone && s.parentPhone.includes(searchQuery))
  );

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: '#f1f5f9' }}>
      {/* Header */}
      <View
        style={{
          backgroundColor: '#1e40af',
          paddingHorizontal: 20,
          paddingVertical: 16,
          flexDirection: 'row',
          justifyContent: 'space-between',
          alignItems: 'center',
        }}
      >
        <TouchableOpacity onPress={() => router.back()}>
          <Text style={{ color: '#93c5fd', fontFamily: 'Cairo_600SemiBold', fontSize: 14 }}>إلغاء</Text>
        </TouchableOpacity>
        <Text style={{ color: '#fff', fontFamily: 'Cairo_700Bold', fontSize: 18 }}>تسجيل تحصيل جديد</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView contentContainerStyle={{ padding: 20 }}>
        <View style={{ backgroundColor: '#fff', borderRadius: 16, padding: 20, elevation: 2 }}>
          {/* Selected Student or Picker */}
          <Text style={{ fontFamily: 'Cairo_600SemiBold', fontSize: 14, color: '#374151', marginBottom: 6, textAlign: 'right' }}>
            الطالب *
          </Text>

          {selectedStudent ? (
            <View
              style={{
                backgroundColor: '#eff6ff',
                borderRadius: 10,
                padding: 12,
                flexDirection: 'row',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: 16,
              }}
            >
              <TouchableOpacity onPress={() => setSelectedStudent(null)}>
                <Text style={{ color: '#dc2626', fontFamily: 'Cairo_600SemiBold', fontSize: 12 }}>تغيير</Text>
              </TouchableOpacity>
              <View style={{ alignItems: 'flex-end' }}>
                <Text style={{ fontFamily: 'Cairo_700Bold', fontSize: 14, color: '#1e40af' }}>
                  {selectedStudent.fullName}
                </Text>
                <Text style={{ fontFamily: 'Cairo_400Regular', fontSize: 12, color: '#64748b' }}>
                  {selectedStudent.studentCode}
                </Text>
              </View>
            </View>
          ) : (
            <View style={{ marginBottom: 16 }}>
              <TextInput
                value={searchQuery}
                onChangeText={setSearchQuery}
                placeholder="ابحث باسم الطالب لاختياره..."
                placeholderTextColor="#9ca3af"
                style={{
                  borderWidth: 1,
                  borderColor: '#e2e8f0',
                  borderRadius: 10,
                  padding: 10,
                  fontFamily: 'Cairo_400Regular',
                  textAlign: 'right',
                  backgroundColor: '#f8fafc',
                  marginBottom: 8,
                }}
              />
              <View style={{ maxHeight: 150, borderWidth: 1, borderColor: '#e2e8f0', borderRadius: 8 }}>
                <ScrollView nestedScrollEnabled>
                  {filteredStudents.slice(0, 5).map((s) => (
                    <TouchableOpacity
                      key={s.id}
                      onPress={() => {
                        setSelectedStudent(s);
                        setSearchQuery('');
                      }}
                      style={{
                        padding: 10,
                        borderBottomWidth: 1,
                        borderBottomColor: '#f1f5f9',
                        flexDirection: 'row',
                        justifyContent: 'space-between',
                      }}
                    >
                      <Text style={{ fontFamily: 'Cairo_400Regular', color: '#64748b', fontSize: 12 }}>{s.studentCode}</Text>
                      <Text style={{ fontFamily: 'Cairo_600SemiBold', color: '#1e293b', fontSize: 13 }}>{s.fullName}</Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              </View>
            </View>
          )}

          {/* Total Fees */}
          <Text style={{ fontFamily: 'Cairo_600SemiBold', fontSize: 14, color: '#374151', marginBottom: 6, textAlign: 'right' }}>
            المبلغ المطلوب (ج.م) *
          </Text>
          <TextInput
            value={totalFees}
            onChangeText={(val) => {
              setTotalFees(val);
              setPaidAmount(val);
            }}
            keyboardType="numeric"
            style={{
              borderWidth: 1,
              borderColor: '#e2e8f0',
              borderRadius: 10,
              padding: 12,
              fontFamily: 'Cairo_400Regular',
              textAlign: 'right',
              marginBottom: 16,
              backgroundColor: '#f8fafc',
            }}
          />

          {/* Paid Amount */}
          <Text style={{ fontFamily: 'Cairo_600SemiBold', fontSize: 14, color: '#374151', marginBottom: 6, textAlign: 'right' }}>
            المبلغ المدفوع الآن (ج.م) *
          </Text>
          <TextInput
            value={paidAmount}
            onChangeText={setPaidAmount}
            keyboardType="numeric"
            style={{
              borderWidth: 1,
              borderColor: '#e2e8f0',
              borderRadius: 10,
              padding: 12,
              fontFamily: 'Cairo_400Regular',
              textAlign: 'right',
              marginBottom: 16,
              backgroundColor: '#f8fafc',
            }}
          />

          {/* Payment Method */}
          <Text style={{ fontFamily: 'Cairo_600SemiBold', fontSize: 14, color: '#374151', marginBottom: 8, textAlign: 'right' }}>
            طريقة الدفع
          </Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 16 }}>
            {PAYMENT_METHODS.map((m) => {
              const active = paymentMethod === m.id;
              return (
                <TouchableOpacity
                  key={m.id}
                  onPress={() => setPaymentMethod(m.id)}
                  style={{
                    paddingHorizontal: 12,
                    paddingVertical: 8,
                    borderRadius: 8,
                    backgroundColor: active ? '#1e40af' : '#f1f5f9',
                  }}
                >
                  <Text
                    style={{
                      fontFamily: 'Cairo_600SemiBold',
                      fontSize: 12,
                      color: active ? '#fff' : '#475569',
                    }}
                  >
                    {m.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          {/* Notes */}
          <Text style={{ fontFamily: 'Cairo_600SemiBold', fontSize: 14, color: '#374151', marginBottom: 6, textAlign: 'right' }}>
            ملاحظات
          </Text>
          <TextInput
            value={notes}
            onChangeText={setNotes}
            placeholder="مثال: اشتراك شهر أكتوبر..."
            placeholderTextColor="#9ca3af"
            style={{
              borderWidth: 1,
              borderColor: '#e2e8f0',
              borderRadius: 10,
              padding: 12,
              fontFamily: 'Cairo_400Regular',
              textAlign: 'right',
              marginBottom: 24,
              backgroundColor: '#f8fafc',
            }}
          />

          {/* Submit */}
          <TouchableOpacity
            onPress={handleSave}
            disabled={loading}
            style={{
              backgroundColor: '#1e40af',
              borderRadius: 12,
              padding: 16,
              alignItems: 'center',
            }}
          >
            {loading ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={{ color: '#fff', fontFamily: 'Cairo_700Bold', fontSize: 16 }}>تأكيد التحصيل</Text>
            )}
          </TouchableOpacity>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
