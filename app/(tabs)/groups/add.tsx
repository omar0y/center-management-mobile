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
import { createGroup } from '@service/group.service';
import { getDatabase } from '@db/schema';

const DAYS = [
  { id: 'saturday', label: 'السبت' },
  { id: 'sunday', label: 'الأحد' },
  { id: 'monday', label: 'الإثنين' },
  { id: 'tuesday', label: 'الثلاثاء' },
  { id: 'wednesday', label: 'الأربعاء' },
  { id: 'thursday', label: 'الخميس' },
  { id: 'friday', label: 'الجمعة' },
];

export default function AddGroupScreen() {
  const { branchId } = useAuth();
  const [name, setName] = useState('');
  const [grade, setGrade] = useState('');
  const [maxStudents, setMaxStudents] = useState('25');
  const [monthlyFee, setMonthlyFee] = useState('200');
  const [sessionPrice, setSessionPrice] = useState('50');
  const [billingType, setBillingType] = useState<'monthly' | 'per_session'>('monthly');
  const [selectedDays, setSelectedDays] = useState<string[]>([]);
  const [startTime, setStartTime] = useState('16:00');
  const [endTime, setEndTime] = useState('18:00');
  const [loading, setLoading] = useState(false);
  const [subjectId, setSubjectId] = useState<number>(1);

  useEffect(() => {
    async function ensureSubject() {
      const db = await getDatabase();
      const sub = await db.getFirstAsync<{ id: number }>('SELECT id FROM subjects LIMIT 1');
      if (sub) {
        setSubjectId(sub.id);
      } else {
        const res = await db.runAsync(
          "INSERT INTO subjects (branch_id, name, is_active) VALUES (?, 'المادة العامة', 1)",
          [branchId]
        );
        setSubjectId(res.lastInsertRowId);
      }
    }
    ensureSubject();
  }, [branchId]);

  const toggleDay = (dayId: string) => {
    if (selectedDays.includes(dayId)) {
      setSelectedDays(selectedDays.filter((d) => d !== dayId));
    } else {
      setSelectedDays([...selectedDays, dayId]);
    }
  };

  const handleSave = async () => {
    if (!name.trim()) {
      Alert.alert('تنبيه', 'يرجى إدخال اسم المجموعة');
      return;
    }

    setLoading(true);
    try {
      await createGroup({
        branchId,
        teacherId: 1, // In Solo edition, center owner is sole teacher
        subjectId,
        groupCode: '',
        name: name.trim(),
        grade: grade.trim() || undefined,
        maxStudents: parseInt(maxStudents, 10) || 20,
        monthlyFee: parseFloat(monthlyFee) || 0,
        sessionPrice: parseFloat(sessionPrice) || 0,
        billingType,
        scheduleDays: JSON.stringify(selectedDays),
        startTime: startTime.trim() || undefined,
        endTime: endTime.trim() || undefined,
        isActive: true,
      });

      Alert.alert('نجاح', 'تم إنشاء المجموعة بنجاح', [
        { text: 'حسناً', onPress: () => router.back() },
      ]);
    } catch (err: unknown) {
      Alert.alert('خطأ', err instanceof Error ? err.message : 'فشل في إنشاء المجموعة');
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
          <Text style={{ color: '#93c5fd', fontFamily: 'Cairo_600SemiBold', fontSize: 14 }}>إلغاء</Text>
        </TouchableOpacity>
        <Text style={{ color: '#fff', fontFamily: 'Cairo_700Bold', fontSize: 18 }}>إضافة مجموعة جديدة</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView contentContainerStyle={{ padding: 20 }}>
        <View style={{ backgroundColor: '#fff', borderRadius: 16, padding: 20, elevation: 2 }}>
          {/* Group Name */}
          <Text style={{ fontFamily: 'Cairo_600SemiBold', fontSize: 14, color: '#374151', marginBottom: 6, textAlign: 'right' }}>
            اسم المجموعة *
          </Text>
          <TextInput
            value={name}
            onChangeText={setName}
            placeholder="مثال: مجموعة 1 - أولى ثانوي"
            placeholderTextColor="#9ca3af"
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

          {/* Grade */}
          <Text style={{ fontFamily: 'Cairo_600SemiBold', fontSize: 14, color: '#374151', marginBottom: 6, textAlign: 'right' }}>
            الصف الدراسي
          </Text>
          <TextInput
            value={grade}
            onChangeText={setGrade}
            placeholder="الصف الأول الثانوي"
            placeholderTextColor="#9ca3af"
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

          {/* Billing Type Tabs */}
          <Text style={{ fontFamily: 'Cairo_600SemiBold', fontSize: 14, color: '#374151', marginBottom: 8, textAlign: 'right' }}>
            نظام المحاسبة
          </Text>
          <View style={{ flexDirection: 'row', gap: 10, marginBottom: 16 }}>
            <TouchableOpacity
              onPress={() => setBillingType('monthly')}
              style={{
                flex: 1,
                paddingVertical: 10,
                borderRadius: 10,
                backgroundColor: billingType === 'monthly' ? '#1e40af' : '#f1f5f9',
                alignItems: 'center',
              }}
            >
              <Text
                style={{
                  fontFamily: 'Cairo_600SemiBold',
                  color: billingType === 'monthly' ? '#fff' : '#475569',
                }}
              >
                شهري
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => setBillingType('per_session')}
              style={{
                flex: 1,
                paddingVertical: 10,
                borderRadius: 10,
                backgroundColor: billingType === 'per_session' ? '#1e40af' : '#f1f5f9',
                alignItems: 'center',
              }}
            >
              <Text
                style={{
                  fontFamily: 'Cairo_600SemiBold',
                  color: billingType === 'per_session' ? '#fff' : '#475569',
                }}
              >
                بالحصة
              </Text>
            </TouchableOpacity>
          </View>

          {/* Pricing fields */}
          {billingType === 'monthly' ? (
            <>
              <Text style={{ fontFamily: 'Cairo_600SemiBold', fontSize: 14, color: '#374151', marginBottom: 6, textAlign: 'right' }}>
                الاشتراك الشهري (ج.م)
              </Text>
              <TextInput
                value={monthlyFee}
                onChangeText={setMonthlyFee}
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
            </>
          ) : (
            <>
              <Text style={{ fontFamily: 'Cairo_600SemiBold', fontSize: 14, color: '#374151', marginBottom: 6, textAlign: 'right' }}>
                سعر الحصة (ج.م)
              </Text>
              <TextInput
                value={sessionPrice}
                onChangeText={setSessionPrice}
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
            </>
          )}

          {/* Schedule Days */}
          <Text style={{ fontFamily: 'Cairo_600SemiBold', fontSize: 14, color: '#374151', marginBottom: 8, textAlign: 'right' }}>
            أيام الحصص
          </Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 16 }}>
            {DAYS.map((d) => {
              const active = selectedDays.includes(d.id);
              return (
                <TouchableOpacity
                  key={d.id}
                  onPress={() => toggleDay(d.id)}
                  style={{
                    paddingHorizontal: 12,
                    paddingVertical: 6,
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
                    {d.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          {/* Submit */}
          <TouchableOpacity
            onPress={handleSave}
            disabled={loading}
            style={{
              backgroundColor: '#1e40af',
              borderRadius: 12,
              padding: 16,
              alignItems: 'center',
              marginTop: 10,
            }}
          >
            {loading ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={{ color: '#fff', fontFamily: 'Cairo_700Bold', fontSize: 16 }}>حفظ المجموعة</Text>
            )}
          </TouchableOpacity>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
