import { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  Alert,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { useAuth } from '@contexts/AuthContext';
import { createStudent } from '@service/student.service';

export default function AddStudentScreen() {
  const { branchId } = useAuth();
  const [fullName, setFullName] = useState('');
  const [parentName, setParentName] = useState('');
  const [parentPhone, setParentPhone] = useState('');
  const [studentPhone, setStudentPhone] = useState('');
  const [grade, setGrade] = useState('');
  const [school, setSchool] = useState('');
  const [notes, setNotes] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSave = async () => {
    if (!fullName.trim()) {
      Alert.alert('تنبيه', 'يرجى إدخال اسم الطالب بالكامل');
      return;
    }
    if (!parentPhone.trim() && !studentPhone.trim()) {
      Alert.alert('تنبيه', 'يرجى إدخال رقم هاتف ولي الأمر أو الطالب');
      return;
    }

    setLoading(true);
    try {
      await createStudent({
        branchId,
        fullName: fullName.trim(),
        parentName: parentName.trim() || undefined,
        parentPhone: parentPhone.trim() || undefined,
        studentPhone: studentPhone.trim() || undefined,
        grade: grade.trim() || undefined,
        school: school.trim() || undefined,
        notes: notes.trim() || undefined,
        registrationDate: new Date().toISOString().slice(0, 10),
        isActive: true,
        walletBalance: 0,
      });

      Alert.alert('نجاح', 'تمت إضافة الطالب بنجاح', [
        {
          text: 'حسناً',
          onPress: () => router.back(),
        },
      ]);
    } catch (err: unknown) {
      Alert.alert('خطأ', err instanceof Error ? err.message : 'فشل في إضافة الطالب');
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
        <Text style={{ color: '#fff', fontFamily: 'Cairo_700Bold', fontSize: 18 }}>إضافة طالب جديد</Text>
        <View style={{ width: 40 }} />
      </View>

      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={{ padding: 20 }}>
          <View style={{ backgroundColor: '#fff', borderRadius: 16, padding: 20, elevation: 2 }}>
            {/* Student Full Name */}
            <Text style={{ fontFamily: 'Cairo_600SemiBold', fontSize: 14, color: '#374151', marginBottom: 6, textAlign: 'right' }}>
              اسم الطالب *
            </Text>
            <TextInput
              value={fullName}
              onChangeText={setFullName}
              placeholder="مثال: أحمد محمد علي"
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
              placeholder="مثال: الصف الأول الثانوي"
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

            {/* School */}
            <Text style={{ fontFamily: 'Cairo_600SemiBold', fontSize: 14, color: '#374151', marginBottom: 6, textAlign: 'right' }}>
              المدرسة
            </Text>
            <TextInput
              value={school}
              onChangeText={setSchool}
              placeholder="اسم المدرسة (اختياري)"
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

            {/* Parent Name */}
            <Text style={{ fontFamily: 'Cairo_600SemiBold', fontSize: 14, color: '#374151', marginBottom: 6, textAlign: 'right' }}>
              اسم ولي الأمر
            </Text>
            <TextInput
              value={parentName}
              onChangeText={setParentName}
              placeholder="اسم ولي الأمر"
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

            {/* Parent Phone */}
            <Text style={{ fontFamily: 'Cairo_600SemiBold', fontSize: 14, color: '#374151', marginBottom: 6, textAlign: 'right' }}>
              هاتف ولي الأمر *
            </Text>
            <TextInput
              value={parentPhone}
              onChangeText={setParentPhone}
              keyboardType="phone-pad"
              placeholder="010XXXXXXXX"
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

            {/* Student Phone */}
            <Text style={{ fontFamily: 'Cairo_600SemiBold', fontSize: 14, color: '#374151', marginBottom: 6, textAlign: 'right' }}>
              هاتف الطالب
            </Text>
            <TextInput
              value={studentPhone}
              onChangeText={setStudentPhone}
              keyboardType="phone-pad"
              placeholder="01XXXXXXXXX"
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

            {/* Notes */}
            <Text style={{ fontFamily: 'Cairo_600SemiBold', fontSize: 14, color: '#374151', marginBottom: 6, textAlign: 'right' }}>
              ملاحظات
            </Text>
            <TextInput
              value={notes}
              onChangeText={setNotes}
              multiline
              numberOfLines={3}
              placeholder="أي ملاحظات إضافية..."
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
                minHeight: 80,
              }}
            />

            {/* Submit Button */}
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
                <Text style={{ color: '#fff', fontFamily: 'Cairo_700Bold', fontSize: 16 }}>حفظ بيانات الطالب</Text>
              )}
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
