import { useEffect, useState, useCallback } from 'react';
import {
  View, Text, FlatList, TouchableOpacity,
  ActivityIndicator, RefreshControl, Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { useAuth } from '@contexts/AuthContext';
import { getAllGroups, type GroupCurrentStudents } from '@service/group.service';

const DAY_NAMES: Record<string, string> = {
  sunday: 'أح', monday: 'إث', tuesday: 'ثل', wednesday: 'أر',
  thursday: 'خم', friday: 'جم', saturday: 'سب',
};

function formatDays(scheduleDays: string): string {
  try {
    const days: string[] = JSON.parse(scheduleDays);
    return days.map(d => DAY_NAMES[d] ?? d).join(' - ');
  } catch { return scheduleDays; }
}

function GroupCard({ group, onPress }: { group: GroupCurrentStudents; onPress: () => void }) {
  const isFull = group.currentStudents >= group.maxStudents;
  return (
    <TouchableOpacity
      onPress={onPress}
      style={{
        backgroundColor: '#fff', borderRadius: 16, padding: 16, marginBottom: 10,
        shadowColor: '#000', shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.06, shadowRadius: 6, elevation: 2,
      }}
    >
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <View style={{ alignItems: 'flex-start' }}>
          {isFull && (
            <View style={{ backgroundColor: '#fef2f2', borderRadius: 6, paddingHorizontal: 8, paddingVertical: 2, marginBottom: 4 }}>
              <Text style={{ fontFamily: 'Cairo_600SemiBold', fontSize: 10, color: '#dc2626' }}>مكتمل</Text>
            </View>
          )}
          <Text style={{ fontFamily: 'Cairo_400Regular', fontSize: 12, color: '#6b7280' }}>
            {group.currentStudents}/{group.maxStudents} طالب
          </Text>
        </View>
        <View style={{ flex: 1, alignItems: 'flex-end' }}>
          <Text style={{ fontFamily: 'Cairo_700Bold', fontSize: 15, color: '#1e293b' }}>
            {group.groupName}
          </Text>
          <Text style={{ fontFamily: 'Cairo_400Regular', fontSize: 12, color: '#6b7280', marginTop: 2 }}>
            {group.subjectNames}
          </Text>
          {group.scheduleDays && (
            <Text style={{ fontFamily: 'Cairo_400Regular', fontSize: 12, color: '#3b82f6', marginTop: 2 }}>
              📅 {formatDays(group.scheduleDays)}
              {group.startTime ? ` • ${group.startTime}` : ''}
            </Text>
          )}
          <Text style={{ fontFamily: 'Cairo_600SemiBold', fontSize: 13, color: '#16a34a', marginTop: 4 }}>
            {group.billingType === 'monthly'
              ? `${group.monthlyFee.toLocaleString('ar-EG')} ج.م/شهر`
              : `${group.sessionPrice.toLocaleString('ar-EG')} ج.م/حصة`}
          </Text>
        </View>
      </View>
    </TouchableOpacity>
  );
}

export default function GroupsScreen() {
  const { branchId } = useAuth();
  const [groups, setGroups] = useState<GroupCurrentStudents[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      const data = await getAllGroups(branchId);
      setGroups(data);
    } catch (e) {
      Alert.alert('خطأ', 'فشل في تحميل المجموعات');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [branchId]);

  useEffect(() => { load(); }, [load]);
  const onRefresh = () => { setRefreshing(true); load(); };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: '#f1f5f9' }}>
      <View style={{
        backgroundColor: '#1e40af', paddingHorizontal: 20, paddingVertical: 16,
        flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
      }}>
        <TouchableOpacity
          onPress={() => router.push('/(tabs)/groups/add' as any)}
          style={{ backgroundColor: '#ffffff30', borderRadius: 10, paddingHorizontal: 12, paddingVertical: 6 }}
        >
          <Text style={{ color: '#fff', fontFamily: 'Cairo_700Bold', fontSize: 18 }}>＋</Text>
        </TouchableOpacity>
        <Text style={{ color: '#fff', fontFamily: 'Cairo_700Bold', fontSize: 18 }}>
          المجموعات ({groups.length})
        </Text>
        <Text style={{ fontSize: 22 }}>👥</Text>
      </View>

      {loading ? (
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
          <ActivityIndicator size="large" color="#1e40af" />
        </View>
      ) : (
        <FlatList
          data={groups}
          keyExtractor={g => String(g.groupId)}
          renderItem={({ item }) => (
            <GroupCard
              group={item}
              onPress={() => router.push(`/(tabs)/groups/${item.groupId}` as any)}
            />
          )}
          contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 12, paddingBottom: 24 }}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={['#1e40af']} />}
          ListEmptyComponent={
            <View style={{ alignItems: 'center', paddingTop: 60 }}>
              <Text style={{ fontSize: 48, marginBottom: 12 }}>👥</Text>
              <Text style={{ fontFamily: 'Cairo_600SemiBold', fontSize: 16, color: '#6b7280' }}>
                لا توجد مجموعات
              </Text>
            </View>
          }
        />
      )}
    </SafeAreaView>
  );
}
