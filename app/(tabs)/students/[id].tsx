import { useEffect, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, router } from 'expo-router';
import { getStudentById, type Student } from '@service/student.service';
import { getStudentPayments, type Payment } from '@service/payment.service';
import { generateStudentAttendanceReportPDF } from '@service/report.service';

export default function StudentDetailsScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [student, setStudent] = useState<Student | null>(null);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [loading, setLoading] = useState(true);
  const [generatingPdf, setGeneratingPdf] = useState(false);

  useEffect(() => {
    async function load() {
      if (!id) return;
      try {
        const [s, p] = await Promise.all([
          getStudentById(Number(id)),
          getStudentPayments(Number(id)),
        ]);
        setStudent(s);
        setPayments(p);
      } catch (err) {
        Alert.alert('خطأ', 'فشل في تحميل بيانات الطالب');
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [id]);

  const handlePrintReport = async () => {
    if (!id) return;
    setGeneratingPdf(true);
    try {
      await generateStudentAttendanceReportPDF(Number(id));
    } catch (err: unknown) {
      Alert.alert('خطأ', err instanceof Error ? err.message : 'فشل في إنشاء التقرير');
    } finally {
      setGeneratingPdf(false);
    }
  };

  if (loading) {
    return (
      <SafeAreaView style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#f1f5f9' }}>
        <ActivityIndicator size="large" color="#1e40af" />
      </SafeAreaView>
    );
  }

  if (!student) {
    return (
      <SafeAreaView style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#f1f5f9' }}>
        <Text style={{ fontFamily: 'Cairo_600SemiBold', fontSize: 16, color: '#64748b' }}>الطالب غير موجود</Text>
      </SafeAreaView>
    );
  }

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
          <Text style={{ color: '#93c5fd', fontFamily: 'Cairo_600SemiBold', fontSize: 14 }}>رجوع</Text>
        </TouchableOpacity>
        <Text style={{ color: '#fff', fontFamily: 'Cairo_700Bold', fontSize: 18 }}>ملف الطالب</Text>
        <TouchableOpacity onPress={handlePrintReport} disabled={generatingPdf}>
          {generatingPdf ? (
            <ActivityIndicator color="#fff" size="small" />
          ) : (
            <Text style={{ color: '#93c5fd', fontFamily: 'Cairo_600SemiBold', fontSize: 13 }}>📄 تقرير PDF</Text>
          )}
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={{ padding: 16 }}>
        {/* Profile Card */}
        <View style={{ backgroundColor: '#fff', borderRadius: 16, padding: 20, marginBottom: 16, elevation: 2, alignItems: 'center' }}>
          <View
            style={{
              width: 72,
              height: 72,
              borderRadius: 36,
              backgroundColor: '#eff6ff',
              justifyContent: 'center',
              alignItems: 'center',
              marginBottom: 12,
            }}
          >
            <Text style={{ fontSize: 36 }}>👨‍🎓</Text>
          </View>
          <Text style={{ fontFamily: 'Cairo_700Bold', fontSize: 20, color: '#1e293b' }}>{student.fullName}</Text>
          <Text style={{ fontFamily: 'Cairo_600SemiBold', fontSize: 14, color: '#2563eb', marginTop: 4 }}>
            كود الطالب: {student.studentCode}
          </Text>

          {/* Quick info badges */}
          <View style={{ flexDirection: 'row', gap: 8, marginTop: 12 }}>
            <View style={{ backgroundColor: '#f1f5f9', borderRadius: 8, paddingHorizontal: 10, paddingVertical: 4 }}>
              <Text style={{ fontFamily: 'Cairo_400Regular', fontSize: 12, color: '#475569' }}>
                الصف: {student.grade || 'غير محدد'}
              </Text>
            </View>
            <View style={{ backgroundColor: '#f1f5f9', borderRadius: 8, paddingHorizontal: 10, paddingVertical: 4 }}>
              <Text style={{ fontFamily: 'Cairo_400Regular', fontSize: 12, color: '#475569' }}>
                المدرسة: {student.school || 'غير محدد'}
              </Text>
            </View>
          </View>
        </View>

        {/* Financial & Contact Info */}
        <View style={{ backgroundColor: '#fff', borderRadius: 16, padding: 18, marginBottom: 16, elevation: 2 }}>
          <Text style={{ fontFamily: 'Cairo_700Bold', fontSize: 15, color: '#1e293b', marginBottom: 12, textAlign: 'right' }}>
            بيانات الاتصال والحساب
          </Text>

          <View style={{ flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: '#f1f5f9' }}>
            <Text style={{ fontFamily: 'Cairo_600SemiBold', fontSize: 14, color: '#1e293b' }}>{student.parentPhone || '—'}</Text>
            <Text style={{ fontFamily: 'Cairo_400Regular', fontSize: 14, color: '#64748b' }}>هاتف ولي الأمر:</Text>
          </View>

          <View style={{ flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: '#f1f5f9' }}>
            <Text style={{ fontFamily: 'Cairo_600SemiBold', fontSize: 14, color: '#1e293b' }}>{student.studentPhone || '—'}</Text>
            <Text style={{ fontFamily: 'Cairo_400Regular', fontSize: 14, color: '#64748b' }}>هاتف الطالب:</Text>
          </View>

          <View style={{ flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 8 }}>
            <Text
              style={{
                fontFamily: 'Cairo_700Bold',
                fontSize: 15,
                color: (student.remainingAmount || 0) > 0 ? '#dc2626' : '#16a34a',
              }}
            >
              {(student.remainingAmount || 0).toLocaleString('ar-EG')} ج.م
            </Text>
            <Text style={{ fontFamily: 'Cairo_400Regular', fontSize: 14, color: '#64748b' }}>إجمالي المتأخرات:</Text>
          </View>
        </View>

        {/* Payments History */}
        <View style={{ backgroundColor: '#fff', borderRadius: 16, padding: 18, elevation: 2 }}>
          <Text style={{ fontFamily: 'Cairo_700Bold', fontSize: 15, color: '#1e293b', marginBottom: 12, textAlign: 'right' }}>
            سجل المدفوعات ({payments.length})
          </Text>

          {payments.length === 0 ? (
            <Text style={{ fontFamily: 'Cairo_400Regular', fontSize: 13, color: '#94a3b8', textAlign: 'center', paddingVertical: 12 }}>
              لا توجد مدفوعات مسجلة
            </Text>
          ) : (
            payments.map((p) => (
              <View
                key={p.id}
                style={{
                  flexDirection: 'row',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  paddingVertical: 10,
                  borderBottomWidth: 1,
                  borderBottomColor: '#f1f5f9',
                }}
              >
                <View style={{ alignItems: 'flex-start' }}>
                  <Text style={{ fontFamily: 'Cairo_700Bold', fontSize: 14, color: '#16a34a' }}>
                    +{p.paidAmount.toLocaleString('ar-EG')} ج.م
                  </Text>
                  <Text style={{ fontFamily: 'Cairo_400Regular', fontSize: 11, color: '#94a3b8' }}>
                    {p.paymentMethod}
                  </Text>
                </View>
                <View style={{ alignItems: 'flex-end' }}>
                  <Text style={{ fontFamily: 'Cairo_600SemiBold', fontSize: 13, color: '#1e293b' }}>
                    {p.paymentDate}
                  </Text>
                  {p.remainingAmount > 0 && (
                    <Text style={{ fontFamily: 'Cairo_400Regular', fontSize: 11, color: '#dc2626' }}>
                      متبقي: {p.remainingAmount} ج.م
                    </Text>
                  )}
                </View>
              </View>
            ))
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
