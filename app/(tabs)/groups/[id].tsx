import { useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  Modal,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, router } from 'expo-router';
import { useAuth } from '@contexts/AuthContext';
import { getGroupById, getGroupStudents, enrollStudent, type Group } from '@service/group.service';
import { getAllStudents, type Student } from '@service/student.service';

export default function GroupDetailsScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { branchId } = useAuth();
  const [group, setGroup] = useState<Group | null>(null);
  const [students, setStudents] = useState<
    { id: number; studentId: number; studentCode: string; fullName: string; parentPhone: string | null; remainingAmount: number }[]
  >([]);
  const [allStudents, setAllStudents] = useState<Student[]>([]);
  const [loading, setLoading] = useState(true);
  const [enrollModalVisible, setEnrollModalVisible] = useState(false);

  const load = useCallback(async () => {
    if (!id) return;
    try {
      const [g, stList, all] = await Promise.all([
        getGroupById(Number(id)),
        getGroupStudents(Number(id)),
        getAllStudents(branchId),
      ]);
      setGroup(g);
      setStudents(stList);
      setAllStudents(all);
    } catch (err) {
      Alert.alert('خطأ', 'فشل في تحميل تفاصيل المجموعة');
    } finally {
      setLoading(false);
    }
  }, [id, branchId]);

  useEffect(() => {
    load();
  }, [load]);

  const handleEnroll = async (studentId: number) => {
    if (!group) return;
    try {
      await enrollStudent(studentId, group.id, branchId, group.monthlyFee);
      setEnrollModalVisible(false);
      load();
      Alert.alert('نجاح', 'تم تسجيل الطالب في المجموعة بنجاح');
    } catch (err: unknown) {
      Alert.alert('خطأ', err instanceof Error ? err.message : 'فشل في تسجيل الطالب');
    }
  };

  if (loading) {
    return (
      <SafeAreaView style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#f1f5f9' }}>
        <ActivityIndicator size="large" color="#1e40af" />
      </SafeAreaView>
    );
  }

  if (!group) {
    return (
      <SafeAreaView style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#f1f5f9' }}>
        <Text style={{ fontFamily: 'Cairo_600SemiBold', fontSize: 16, color: '#64748b' }}>المجموعة غير موجودة</Text>
      </SafeAreaView>
    );
  }

  // Filter students who are not yet enrolled
  const enrolledIds = new Set(students.map((s) => s.studentId));
  const availableToEnroll = allStudents.filter((s) => !enrolledIds.has(s.id));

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
        <Text style={{ color: '#fff', fontFamily: 'Cairo_700Bold', fontSize: 18 }}>{group.name}</Text>
        <TouchableOpacity
          onPress={() => setEnrollModalVisible(true)}
          style={{ backgroundColor: '#ffffff30', borderRadius: 8, paddingHorizontal: 10, paddingVertical: 4 }}
        >
          <Text style={{ color: '#fff', fontFamily: 'Cairo_700Bold', fontSize: 13 }}>＋ طالب</Text>
        </TouchableOpacity>
      </View>

      {/* Info Card */}
      <View style={{ backgroundColor: '#fff', padding: 16, borderBottomWidth: 1, borderBottomColor: '#e2e8f0' }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-around' }}>
          <View style={{ alignItems: 'center' }}>
            <Text style={{ fontFamily: 'Cairo_400Regular', fontSize: 12, color: '#64748b' }}>الطلاب المسجلين</Text>
            <Text style={{ fontFamily: 'Cairo_700Bold', fontSize: 18, color: '#1e293b' }}>
              {students.length} / {group.maxStudents}
            </Text>
          </View>
          <View style={{ alignItems: 'center' }}>
            <Text style={{ fontFamily: 'Cairo_400Regular', fontSize: 12, color: '#64748b' }}>نظام المحاسبة</Text>
            <Text style={{ fontFamily: 'Cairo_700Bold', fontSize: 16, color: '#1e293b' }}>
              {group.billingType === 'monthly' ? `${group.monthlyFee} ج.م/شهر` : `${group.sessionPrice} ج.م/حصة`}
            </Text>
          </View>
        </View>
      </View>

      {/* Students List */}
      <FlatList
        data={students}
        keyExtractor={(item) => String(item.id)}
        contentContainerStyle={{ padding: 16 }}
        renderItem={({ item }) => (
          <View
            style={{
              backgroundColor: '#fff',
              borderRadius: 12,
              padding: 14,
              marginBottom: 8,
              flexDirection: 'row',
              justifyContent: 'space-between',
              alignItems: 'center',
              elevation: 1,
            }}
          >
            <View style={{ alignItems: 'flex-start' }}>
              {item.remainingAmount > 0 ? (
                <Text style={{ fontFamily: 'Cairo_700Bold', fontSize: 13, color: '#dc2626' }}>
                  متأخرات: {item.remainingAmount} ج.م
                </Text>
              ) : (
                <Text style={{ fontFamily: 'Cairo_600SemiBold', fontSize: 12, color: '#16a34a' }}>خالص</Text>
              )}
              {item.parentPhone && (
                <Text style={{ fontFamily: 'Cairo_400Regular', fontSize: 11, color: '#64748b' }}>📞 {item.parentPhone}</Text>
              )}
            </View>

            <TouchableOpacity
              onPress={() => router.push(`/(tabs)/students/${item.studentId}` as any)}
              style={{ alignItems: 'flex-end' }}
            >
              <Text style={{ fontFamily: 'Cairo_700Bold', fontSize: 14, color: '#1e293b' }}>{item.fullName}</Text>
              <Text style={{ fontFamily: 'Cairo_400Regular', fontSize: 12, color: '#64748b' }}>{item.studentCode}</Text>
            </TouchableOpacity>
          </View>
        )}
        ListEmptyComponent={
          <View style={{ alignItems: 'center', paddingTop: 40 }}>
            <Text style={{ fontFamily: 'Cairo_600SemiBold', fontSize: 15, color: '#94a3b8' }}>
              لا يوجد طلاب مسجلين في هذه المجموعة حالياً
            </Text>
            <TouchableOpacity
              onPress={() => setEnrollModalVisible(true)}
              style={{
                backgroundColor: '#1e40af',
                paddingHorizontal: 16,
                paddingVertical: 10,
                borderRadius: 10,
                marginTop: 12,
              }}
            >
              <Text style={{ color: '#fff', fontFamily: 'Cairo_600SemiBold', fontSize: 13 }}>تسجيل طالب الآن</Text>
            </TouchableOpacity>
          </View>
        }
      />

      {/* Enroll Student Modal */}
      <Modal visible={enrollModalVisible} animationType="slide" transparent>
        <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' }}>
          <View style={{ backgroundColor: '#fff', borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: 20, maxHeight: '70%' }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 16 }}>
              <TouchableOpacity onPress={() => setEnrollModalVisible(false)}>
                <Text style={{ color: '#dc2626', fontFamily: 'Cairo_600SemiBold' }}>إغلاق</Text>
              </TouchableOpacity>
              <Text style={{ fontFamily: 'Cairo_700Bold', fontSize: 16, color: '#1e293b' }}>اختر طالباً لإضافته</Text>
            </View>

            <FlatList
              data={availableToEnroll}
              keyExtractor={(item) => String(item.id)}
              renderItem={({ item }) => (
                <TouchableOpacity
                  onPress={() => handleEnroll(item.id)}
                  style={{
                    paddingVertical: 12,
                    borderBottomWidth: 1,
                    borderBottomColor: '#f1f5f9',
                    flexDirection: 'row',
                    justifyContent: 'space-between',
                  }}
                >
                  <Text style={{ fontFamily: 'Cairo_400Regular', color: '#64748b' }}>{item.studentCode}</Text>
                  <Text style={{ fontFamily: 'Cairo_600SemiBold', color: '#1e293b' }}>{item.fullName}</Text>
                </TouchableOpacity>
              )}
              ListEmptyComponent={
                <Text style={{ textAlign: 'center', padding: 20, fontFamily: 'Cairo_400Regular', color: '#94a3b8' }}>
                  جميع الطلاب مسجلين بالفعل أو لا يوجد طلاب
                </Text>
              }
            />
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}
