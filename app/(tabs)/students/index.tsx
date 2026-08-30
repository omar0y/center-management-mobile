import { useEffect, useState, useCallback } from 'react';
import {
  View, Text, FlatList, TouchableOpacity,
  TextInput, ActivityIndicator, RefreshControl, Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { useAuth } from '@contexts/AuthContext';
import { getAllStudents, searchStudents, type Student } from '@service/student.service';

function StudentCard({ student, onPress }: { student: Student; onPress: () => void }) {
  const hasDebt = (student.remainingAmount ?? 0) > 0;
  return (
    <TouchableOpacity
      onPress={onPress}
      style={{
        backgroundColor: '#fff', borderRadius: 16, padding: 16, marginBottom: 10,
        flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
        shadowColor: '#000', shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.06, shadowRadius: 6, elevation: 2,
      }}
    >
      <View style={{ flex: 1, alignItems: 'flex-end' }}>
        <Text style={{ fontFamily: 'Cairo_600SemiBold', fontSize: 15, color: '#1e293b' }}>
          {student.fullName}
        </Text>
        <Text style={{ fontFamily: 'Cairo_400Regular', fontSize: 12, color: '#6b7280', marginTop: 2 }}>
          {student.studentCode} • {student.grade ?? 'غير محدد'}
        </Text>
        {student.parentPhone && (
          <Text style={{ fontFamily: 'Cairo_400Regular', fontSize: 12, color: '#6b7280' }}>
            📞 {student.parentPhone}
          </Text>
        )}
        {hasDebt && (
          <View style={{
            backgroundColor: '#fef2f2', borderRadius: 8, paddingHorizontal: 8,
            paddingVertical: 3, marginTop: 4,
          }}>
            <Text style={{ fontFamily: 'Cairo_600SemiBold', fontSize: 11, color: '#dc2626' }}>
              متأخرات: {(student.remainingAmount ?? 0).toLocaleString('ar-EG')} ج.م
            </Text>
          </View>
        )}
      </View>
      <View style={{
        width: 44, height: 44, borderRadius: 22,
        backgroundColor: '#eff6ff', justifyContent: 'center', alignItems: 'center',
        marginLeft: 12,
      }}>
        <Text style={{ fontSize: 20 }}>👤</Text>
      </View>
    </TouchableOpacity>
  );
}

export default function StudentsScreen() {
  const { branchId } = useAuth();
  const [students, setStudents] = useState<Student[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [query, setQuery] = useState('');

  const load = useCallback(async () => {
    try {
      const data = query.trim()
        ? await searchStudents(branchId, query)
        : await getAllStudents(branchId);
      setStudents(data);
    } catch (e) {
      Alert.alert('خطأ', 'فشل في تحميل الطلاب');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [branchId, query]);

  useEffect(() => { load(); }, [load]);

  const onRefresh = () => { setRefreshing(true); load(); };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: '#f1f5f9' }}>
      {/* Header */}
      <View style={{
        backgroundColor: '#1e40af', paddingHorizontal: 20, paddingVertical: 16,
        flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
      }}>
        <TouchableOpacity
          onPress={() => router.push('/(tabs)/students/add')}
          style={{ backgroundColor: '#ffffff30', borderRadius: 10, paddingHorizontal: 12, paddingVertical: 6 }}
        >
          <Text style={{ color: '#fff', fontFamily: 'Cairo_700Bold', fontSize: 18 }}>＋</Text>
        </TouchableOpacity>
        <Text style={{ color: '#fff', fontFamily: 'Cairo_700Bold', fontSize: 18 }}>
          الطلاب ({students.length})
        </Text>
        <Text style={{ fontSize: 22 }}>👨‍🎓</Text>
      </View>

      {/* Search */}
      <View style={{ paddingHorizontal: 16, paddingVertical: 12 }}>
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder="ابحث بالاسم أو الكود أو رقم الهاتف..."
          placeholderTextColor="#9ca3af"
          style={{
            backgroundColor: '#fff', borderRadius: 14,
            paddingHorizontal: 16, paddingVertical: 12,
            fontFamily: 'Cairo_400Regular', fontSize: 14,
            color: '#1e293b', textAlign: 'right',
            shadowColor: '#000', shadowOffset: { width: 0, height: 1 },
            shadowOpacity: 0.06, shadowRadius: 4, elevation: 2,
          }}
        />
      </View>

      {loading ? (
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
          <ActivityIndicator size="large" color="#1e40af" />
        </View>
      ) : (
        <FlatList
          data={students}
          keyExtractor={s => String(s.id)}
          renderItem={({ item }) => (
            <StudentCard
              student={item}
              onPress={() => router.push(`/(tabs)/students/${item.id}` as any)}
            />
          )}
          contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 24 }}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={['#1e40af']} />}
          ListEmptyComponent={
            <View style={{ alignItems: 'center', paddingTop: 60 }}>
              <Text style={{ fontSize: 48, marginBottom: 12 }}>👨‍🎓</Text>
              <Text style={{ fontFamily: 'Cairo_600SemiBold', fontSize: 16, color: '#6b7280' }}>
                لا يوجد طلاب
              </Text>
              <Text style={{ fontFamily: 'Cairo_400Regular', fontSize: 13, color: '#9ca3af', marginTop: 4 }}>
                اضغط ＋ لإضافة طالب جديد
              </Text>
            </View>
          }
        />
      )}
    </SafeAreaView>
  );
}
