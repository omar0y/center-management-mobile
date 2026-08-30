import { useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { useAuth } from '@contexts/AuthContext';
import { getAllPayments, type Payment } from '@service/payment.service';

export default function PaymentsScreen() {
  const { branchId } = useAuth();
  const [payments, setPayments] = useState<(Payment & { studentName: string; studentCode: string })[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      const data = await getAllPayments(branchId);
      setPayments(data);
    } catch (err) {
      Alert.alert('خطأ', 'فشل في تحميل سجل المدفوعات');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [branchId]);

  useEffect(() => {
    load();
  }, [load]);

  const onRefresh = () => {
    setRefreshing(true);
    load();
  };

  const totalCollected = payments.reduce((acc, p) => acc + p.paidAmount, 0);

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
          onPress={() => router.push('/(tabs)/payments/add')}
          style={{ backgroundColor: '#ffffff30', borderRadius: 8, paddingHorizontal: 12, paddingVertical: 6 }}
        >
          <Text style={{ color: '#fff', fontFamily: 'Cairo_700Bold', fontSize: 16 }}>＋ تحصيل</Text>
        </TouchableOpacity>
        <Text style={{ color: '#fff', fontFamily: 'Cairo_700Bold', fontSize: 18 }}>المدفوعات والمقبوضات</Text>
        <Text style={{ fontSize: 22 }}>💰</Text>
      </View>

      {/* Summary Card */}
      <View style={{ backgroundColor: '#fff', padding: 16, borderBottomWidth: 1, borderBottomColor: '#e2e8f0' }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-around', alignItems: 'center' }}>
          <View style={{ alignItems: 'center' }}>
            <Text style={{ fontFamily: 'Cairo_400Regular', fontSize: 12, color: '#64748b' }}>إجمالي العمليات</Text>
            <Text style={{ fontFamily: 'Cairo_700Bold', fontSize: 18, color: '#1e293b' }}>{payments.length}</Text>
          </View>
          <View style={{ height: 30, width: 1, backgroundColor: '#e2e8f0' }} />
          <View style={{ alignItems: 'center' }}>
            <Text style={{ fontFamily: 'Cairo_400Regular', fontSize: 12, color: '#64748b' }}>إجمالي المقبوضات</Text>
            <Text style={{ fontFamily: 'Cairo_700Bold', fontSize: 18, color: '#16a34a' }}>
              {totalCollected.toLocaleString('ar-EG')} ج.م
            </Text>
          </View>
        </View>
      </View>

      {loading ? (
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
          <ActivityIndicator size="large" color="#1e40af" />
        </View>
      ) : (
        <FlatList
          data={payments}
          keyExtractor={(p) => String(p.id)}
          contentContainerStyle={{ padding: 16 }}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={['#1e40af']} />}
          renderItem={({ item }) => (
            <View
              style={{
                backgroundColor: '#fff',
                borderRadius: 14,
                padding: 16,
                marginBottom: 10,
                flexDirection: 'row',
                justifyContent: 'space-between',
                alignItems: 'center',
                elevation: 1,
              }}
            >
              <View style={{ alignItems: 'flex-start' }}>
                <Text style={{ fontFamily: 'Cairo_700Bold', fontSize: 16, color: '#16a34a' }}>
                  +{item.paidAmount.toLocaleString('ar-EG')} ج.م
                </Text>
                <Text style={{ fontFamily: 'Cairo_400Regular', fontSize: 12, color: '#64748b' }}>
                  {item.paymentMethod === 'cash' ? 'نقدي' : item.paymentMethod === 'mobile_wallet' ? 'محفظة إلكترونية' : item.paymentMethod}
                </Text>
              </View>

              <View style={{ alignItems: 'flex-end' }}>
                <Text style={{ fontFamily: 'Cairo_700Bold', fontSize: 14, color: '#1e293b' }}>
                  {item.studentName}
                </Text>
                <Text style={{ fontFamily: 'Cairo_400Regular', fontSize: 12, color: '#64748b' }}>
                  كود: {item.studentCode} • {item.paymentDate}
                </Text>
                {item.remainingAmount > 0 && (
                  <Text style={{ fontFamily: 'Cairo_600SemiBold', fontSize: 11, color: '#dc2626', marginTop: 2 }}>
                    متبقي عليه: {item.remainingAmount} ج.م
                  </Text>
                )}
              </View>
            </View>
          )}
          ListEmptyComponent={
            <View style={{ alignItems: 'center', paddingTop: 60 }}>
              <Text style={{ fontSize: 48, marginBottom: 12 }}>💳</Text>
              <Text style={{ fontFamily: 'Cairo_600SemiBold', fontSize: 15, color: '#64748b' }}>
                لا توجد مدفوعات مسجلة بعد
              </Text>
            </View>
          }
        />
      )}
    </SafeAreaView>
  );
}
