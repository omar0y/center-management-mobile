import { useEffect, useState } from 'react';
import {
  View, Text, ScrollView, RefreshControl,
  TouchableOpacity, ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '@contexts/AuthContext';
import { getDashboardStats, type DashboardStats } from '@service/dashboard.service';

interface StatCardProps {
  emoji: string;
  label: string;
  value: string | number;
  color: string;
  bgColor: string;
}

function StatCard({ emoji, label, value, color, bgColor }: StatCardProps) {
  return (
    <View style={{
      flex: 1, backgroundColor: bgColor, borderRadius: 16, padding: 16,
      margin: 6, alignItems: 'center',
      shadowColor: '#000', shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.08, shadowRadius: 8, elevation: 3,
    }}>
      <Text style={{ fontSize: 28, marginBottom: 8 }}>{emoji}</Text>
      <Text style={{
        fontFamily: 'Cairo_700Bold', fontSize: 22, color,
      }}>
        {value}
      </Text>
      <Text style={{
        fontFamily: 'Cairo_400Regular', fontSize: 11, color: '#6b7280',
        textAlign: 'center', marginTop: 4,
      }}>
        {label}
      </Text>
    </View>
  );
}

export default function DashboardScreen() {
  const { user, branchId, logout } = useAuth();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = async () => {
    try {
      const s = await getDashboardStats(branchId);
      setStats(s);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => { load(); }, [branchId]);

  const onRefresh = () => { setRefreshing(true); load(); };

  const month = new Date().toLocaleDateString('ar-EG', { month: 'long', year: 'numeric' });

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: '#f1f5f9' }}>
      {/* Header */}
      <View style={{
        backgroundColor: '#1e40af', paddingHorizontal: 20, paddingVertical: 16,
        flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
      }}>
        <TouchableOpacity onPress={logout}>
          <Text style={{ color: '#93c5fd', fontFamily: 'Cairo_400Regular', fontSize: 14 }}>خروج</Text>
        </TouchableOpacity>
        <View style={{ alignItems: 'center' }}>
          <Text style={{ color: '#fff', fontFamily: 'Cairo_700Bold', fontSize: 18 }}>
            لوحة التحكم
          </Text>
          <Text style={{ color: '#bfdbfe', fontFamily: 'Cairo_400Regular', fontSize: 12 }}>
            مرحبًا، {user?.fullName}
          </Text>
        </View>
        <Text style={{ fontSize: 24 }}>🏠</Text>
      </View>

      {loading ? (
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
          <ActivityIndicator size="large" color="#1e40af" />
        </View>
      ) : (
        <ScrollView
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={['#1e40af']} />}
          contentContainerStyle={{ padding: 16 }}
        >
          {/* Month Label */}
          <Text style={{
            fontFamily: 'Cairo_600SemiBold', fontSize: 14,
            color: '#6b7280', textAlign: 'center', marginBottom: 16,
          }}>
            📅 إحصائيات {month}
          </Text>

          {/* Row 1 */}
          <View style={{ flexDirection: 'row', marginBottom: 4 }}>
            <StatCard emoji="👨‍🎓" label="إجمالي الطلاب"    value={stats?.totalStudents ?? 0}   color="#1e40af" bgColor="#eff6ff" />
            <StatCard emoji="👥" label="المجموعات النشطة" value={stats?.totalGroups ?? 0}      color="#7c3aed" bgColor="#f5f3ff" />
          </View>

          {/* Row 2 */}
          <View style={{ flexDirection: 'row', marginBottom: 4 }}>
            <StatCard emoji="✅" label="حاضرون اليوم"     value={stats?.todayAttendance ?? 0}  color="#16a34a" bgColor="#f0fdf4" />
            <StatCard emoji="⚠️" label="طلاب بمتأخرات"    value={stats?.unpaidCount ?? 0}       color="#d97706" bgColor="#fffbeb" />
          </View>

          {/* Financial Section */}
          <View style={{
            backgroundColor: '#fff', borderRadius: 20, padding: 20, marginTop: 12,
            shadowColor: '#000', shadowOffset: { width: 0, height: 2 },
            shadowOpacity: 0.06, shadowRadius: 8, elevation: 3,
          }}>
            <Text style={{
              fontFamily: 'Cairo_700Bold', fontSize: 16, color: '#1e293b',
              textAlign: 'center', marginBottom: 16,
            }}>
              💰 الملخص المالي للشهر
            </Text>

            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <Text style={{ fontFamily: 'Cairo_600SemiBold', fontSize: 15, color: '#16a34a' }}>
                {(stats?.monthlyIncome ?? 0).toLocaleString('ar-EG')} ج.م
              </Text>
              <Text style={{ fontFamily: 'Cairo_400Regular', fontSize: 13, color: '#6b7280' }}>
                إجمالي الإيرادات
              </Text>
            </View>

            <View style={{ height: 1, backgroundColor: '#f1f5f9', marginBottom: 12 }} />

            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <Text style={{ fontFamily: 'Cairo_600SemiBold', fontSize: 15, color: '#dc2626' }}>
                {(stats?.monthlyExpenses ?? 0).toLocaleString('ar-EG')} ج.م
              </Text>
              <Text style={{ fontFamily: 'Cairo_400Regular', fontSize: 13, color: '#6b7280' }}>
                إجمالي المصروفات
              </Text>
            </View>

            <View style={{ height: 1, backgroundColor: '#f1f5f9', marginBottom: 12 }} />

            <View style={{
              flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
              backgroundColor: '#f0fdf4', borderRadius: 12, padding: 12,
            }}>
              <Text style={{
                fontFamily: 'Cairo_700Bold', fontSize: 17,
                color: (stats?.netProfit ?? 0) >= 0 ? '#16a34a' : '#dc2626',
              }}>
                {(stats?.netProfit ?? 0).toLocaleString('ar-EG')} ج.م
              </Text>
              <Text style={{ fontFamily: 'Cairo_600SemiBold', fontSize: 14, color: '#374151' }}>
                صافي الأرباح
              </Text>
            </View>
          </View>

          {/* Upcoming Exams */}
          {(stats?.upcomingExams ?? 0) > 0 && (
            <View style={{
              backgroundColor: '#fff7ed', borderRadius: 16, padding: 16, marginTop: 12,
              borderRightWidth: 4, borderRightColor: '#f59e0b',
            }}>
              <Text style={{ fontFamily: 'Cairo_600SemiBold', fontSize: 14, color: '#92400e', textAlign: 'right' }}>
                📝 يوجد {stats?.upcomingExams} امتحان قادم
              </Text>
            </View>
          )}
        </ScrollView>
      )}
    </SafeAreaView>
  );
}
