import { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { useAuth } from '@contexts/AuthContext';
import { generateFinancialReportPDF } from '@service/report.service';

export default function ReportsScreen() {
  const { branchId } = useAuth();
  const [loading, setLoading] = useState(false);
  const currentMonth = new Date().toISOString().slice(0, 7);

  const handleGenerateFinancialReport = async () => {
    setLoading(true);
    try {
      await generateFinancialReportPDF(branchId, currentMonth);
    } catch (err: unknown) {
      Alert.alert('خطأ', err instanceof Error ? err.message : 'فشل في استخراج التقرير المالي');
    } finally {
      setLoading(false);
    }
  };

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
        <Text style={{ color: '#fff', fontFamily: 'Cairo_700Bold', fontSize: 18 }}>التقارير وملفات PDF</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView contentContainerStyle={{ padding: 20 }}>
        {/* Financial Report Card */}
        <View style={{ backgroundColor: '#fff', borderRadius: 16, padding: 20, marginBottom: 16, elevation: 2 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'flex-end', alignItems: 'center', marginBottom: 10 }}>
            <Text style={{ fontFamily: 'Cairo_700Bold', fontSize: 16, color: '#1e293b', marginRight: 10 }}>
              التقرير المالي الشهري
            </Text>
            <Text style={{ fontSize: 24 }}>📑</Text>
          </View>
          <Text style={{ fontFamily: 'Cairo_400Regular', fontSize: 13, color: '#64748b', textAlign: 'right', marginBottom: 16 }}>
            استخراج ملف PDF يحتوي على إجمالي الإيرادات، المصروفات، صافي الأرباح وقائمة المقبوضات لشهر {currentMonth}.
          </Text>
          <TouchableOpacity
            onPress={handleGenerateFinancialReport}
            disabled={loading}
            style={{
              backgroundColor: '#1e40af',
              borderRadius: 10,
              paddingVertical: 14,
              alignItems: 'center',
            }}
          >
            {loading ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={{ color: '#fff', fontFamily: 'Cairo_700Bold', fontSize: 14 }}>
                📄 تصدير تقرير PDF والمشاركة
              </Text>
            )}
          </TouchableOpacity>
        </View>

        {/* Student Attendance Report Info */}
        <View style={{ backgroundColor: '#fff', borderRadius: 16, padding: 20, elevation: 2 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'flex-end', alignItems: 'center', marginBottom: 10 }}>
            <Text style={{ fontFamily: 'Cairo_700Bold', fontSize: 16, color: '#1e293b', marginRight: 10 }}>
              تقرير حضور وغياب طالب
            </Text>
            <Text style={{ fontSize: 24 }}>👨‍🎓</Text>
          </View>
          <Text style={{ fontFamily: 'Cairo_400Regular', fontSize: 13, color: '#64748b', textAlign: 'right', marginBottom: 16 }}>
            يمكنك استخراج تقرير حضور مفصل لأي طالب مباشرة من خلال الدخول إلى صفحة ملف الطالب ثم الضغط على زر تقرير PDF.
          </Text>
          <TouchableOpacity
            onPress={() => router.push('/(tabs)/students')}
            style={{
              backgroundColor: '#eff6ff',
              borderRadius: 10,
              paddingVertical: 12,
              alignItems: 'center',
            }}
          >
            <Text style={{ color: '#1e40af', fontFamily: 'Cairo_700Bold', fontSize: 14 }}>
              الانتقال لقائمة الطلاب
            </Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
