import { useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { useAuth } from '@contexts/AuthContext';
import { getAllGroups, getGroupStudents, type GroupCurrentStudents } from '@service/group.service';
import { getGroupAttendance, recordAttendance } from '@service/attendance.service';
import type { AttendanceStatus } from '@entity/index';

export default function AttendanceScreen() {
  const { branchId, user } = useAuth();
  const [groups, setGroups] = useState<GroupCurrentStudents[]>([]);
  const [selectedGroupId, setSelectedGroupId] = useState<number | null>(null);
  const [date, setDate] = useState<string>(new Date().toISOString().slice(0, 10));
  const [students, setStudents] = useState<
    { studentId: number; fullName: string; studentCode: string; status: AttendanceStatus }[]
  >([]);
  const [loading, setLoading] = useState(true);

  // Load groups
  useEffect(() => {
    async function loadGroups() {
      try {
        const list = await getAllGroups(branchId);
        setGroups(list);
        if (list.length > 0) {
          setSelectedGroupId(list[0].groupId);
        }
      } catch (err) {
        Alert.alert('خطأ', 'فشل في تحميل المجموعات');
      } finally {
        setLoading(false);
      }
    }
    loadGroups();
  }, [branchId]);

  // Load attendance sheet for selected group and date
  const loadSheet = useCallback(async () => {
    if (!selectedGroupId) return;
    try {
      const [roster, existingAttendance] = await Promise.all([
        getGroupStudents(selectedGroupId),
        getGroupAttendance(selectedGroupId, date),
      ]);

      const attendanceMap = new Map<number, AttendanceStatus>();
      existingAttendance.forEach((a) => attendanceMap.set(a.studentId, a.status));

      const merged = roster.map((r) => ({
        studentId: r.studentId,
        fullName: r.fullName,
        studentCode: r.studentCode,
        status: attendanceMap.get(r.studentId) || 'present',
      }));

      setStudents(merged);
    } catch (err) {
      console.error(err);
    }
  }, [selectedGroupId, date]);

  useEffect(() => {
    loadSheet();
  }, [loadSheet]);

  const handleStatusChange = async (studentId: number, status: AttendanceStatus) => {
    if (!selectedGroupId) return;
    // Optimistic update
    setStudents((prev) =>
      prev.map((s) => (s.studentId === studentId ? { ...s, status } : s))
    );

    try {
      await recordAttendance({
        branchId,
        studentId,
        groupId: selectedGroupId,
        attendanceDate: date,
        status,
        checkInTime: status === 'present' ? new Date().toISOString() : undefined,
        recordedBy: user?.id,
      });
    } catch (err) {
      Alert.alert('خطأ', 'فشل في حفظ حالة الحضور');
      loadSheet();
    }
  };

  const markAllPresent = async () => {
    if (!selectedGroupId) return;
    for (const st of students) {
      await handleStatusChange(st.studentId, 'present');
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
        <TouchableOpacity
          onPress={() => router.push(`/(tabs)/attendance/scan?groupId=${selectedGroupId}` as any)}
          style={{ backgroundColor: '#ffffff30', borderRadius: 8, paddingHorizontal: 12, paddingVertical: 6 }}
        >
          <Text style={{ color: '#fff', fontFamily: 'Cairo_700Bold', fontSize: 13 }}>📷 مسح QR</Text>
        </TouchableOpacity>
        <Text style={{ color: '#fff', fontFamily: 'Cairo_700Bold', fontSize: 18 }}>تسجيل الحضور</Text>
        <TouchableOpacity onPress={markAllPresent}>
          <Text style={{ color: '#93c5fd', fontFamily: 'Cairo_600SemiBold', fontSize: 13 }}>تحضير الكل</Text>
        </TouchableOpacity>
      </View>

      {/* Group selector horizontal scroll */}
      <View style={{ backgroundColor: '#fff', paddingVertical: 10, paddingHorizontal: 16, borderBottomWidth: 1, borderBottomColor: '#e2e8f0' }}>
        <FlatList
          horizontal
          showsHorizontalScrollIndicator={false}
          data={groups}
          keyExtractor={(g) => String(g.groupId)}
          renderItem={({ item }) => {
            const isSelected = item.groupId === selectedGroupId;
            return (
              <TouchableOpacity
                onPress={() => setSelectedGroupId(item.groupId)}
                style={{
                  backgroundColor: isSelected ? '#1e40af' : '#f1f5f9',
                  paddingHorizontal: 14,
                  paddingVertical: 8,
                  borderRadius: 10,
                  marginRight: 8,
                }}
              >
                <Text
                  style={{
                    fontFamily: 'Cairo_600SemiBold',
                    fontSize: 13,
                    color: isSelected ? '#fff' : '#475569',
                  }}
                >
                  {item.groupName}
                </Text>
              </TouchableOpacity>
            );
          }}
          ListEmptyComponent={
            <Text style={{ fontFamily: 'Cairo_400Regular', color: '#94a3b8' }}>لا توجد مجموعات بعد</Text>
          }
        />
      </View>

      {loading ? (
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
          <ActivityIndicator size="large" color="#1e40af" />
        </View>
      ) : (
        <FlatList
          data={students}
          keyExtractor={(item) => String(item.studentId)}
          contentContainerStyle={{ padding: 16 }}
          renderItem={({ item }) => (
            <View
              style={{
                backgroundColor: '#fff',
                borderRadius: 14,
                padding: 14,
                marginBottom: 10,
                flexDirection: 'row',
                justifyContent: 'space-between',
                alignItems: 'center',
                elevation: 1,
              }}
            >
              {/* Status Buttons */}
              <View style={{ flexDirection: 'row', gap: 6 }}>
                <TouchableOpacity
                  onPress={() => handleStatusChange(item.studentId, 'present')}
                  style={{
                    paddingHorizontal: 12,
                    paddingVertical: 6,
                    borderRadius: 8,
                    backgroundColor: item.status === 'present' ? '#16a34a' : '#f1f5f9',
                  }}
                >
                  <Text
                    style={{
                      fontFamily: 'Cairo_600SemiBold',
                      fontSize: 12,
                      color: item.status === 'present' ? '#fff' : '#64748b',
                    }}
                  >
                    حاضر
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  onPress={() => handleStatusChange(item.studentId, 'absent')}
                  style={{
                    paddingHorizontal: 12,
                    paddingVertical: 6,
                    borderRadius: 8,
                    backgroundColor: item.status === 'absent' ? '#dc2626' : '#f1f5f9',
                  }}
                >
                  <Text
                    style={{
                      fontFamily: 'Cairo_600SemiBold',
                      fontSize: 12,
                      color: item.status === 'absent' ? '#fff' : '#64748b',
                    }}
                  >
                    غائب
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  onPress={() => handleStatusChange(item.studentId, 'late')}
                  style={{
                    paddingHorizontal: 12,
                    paddingVertical: 6,
                    borderRadius: 8,
                    backgroundColor: item.status === 'late' ? '#d97706' : '#f1f5f9',
                  }}
                >
                  <Text
                    style={{
                      fontFamily: 'Cairo_600SemiBold',
                      fontSize: 12,
                      color: item.status === 'late' ? '#fff' : '#64748b',
                    }}
                  >
                    متأخر
                  </Text>
                </TouchableOpacity>
              </View>

              {/* Student Name */}
              <View style={{ alignItems: 'flex-end' }}>
                <Text style={{ fontFamily: 'Cairo_700Bold', fontSize: 14, color: '#1e293b' }}>{item.fullName}</Text>
                <Text style={{ fontFamily: 'Cairo_400Regular', fontSize: 12, color: '#64748b' }}>{item.studentCode}</Text>
              </View>
            </View>
          )}
          ListEmptyComponent={
            <View style={{ alignItems: 'center', paddingTop: 60 }}>
              <Text style={{ fontSize: 48, marginBottom: 12 }}>📋</Text>
              <Text style={{ fontFamily: 'Cairo_600SemiBold', fontSize: 15, color: '#64748b' }}>
                لا يوجد طلاب في هذه المجموعة بعد
              </Text>
            </View>
          }
        />
      )}
    </SafeAreaView>
  );
}
