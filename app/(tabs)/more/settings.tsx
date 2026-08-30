import { useEffect, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  Alert,
  Switch,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import {
  getSupabaseConfig,
  saveSupabaseConfig,
  processSyncQueue,
  type SupabaseConfig,
} from '@db/sync/supabase';

export default function SettingsScreen() {
  const [supabaseUrl, setSupabaseUrl] = useState('');
  const [supabaseKey, setSupabaseKey] = useState('');
  const [syncEnabled, setSyncEnabled] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [syncStatus, setSyncStatus] = useState<string | null>(null);

  useEffect(() => {
    async function load() {
      const cfg = await getSupabaseConfig();
      if (cfg) {
        setSupabaseUrl(cfg.url);
        setSupabaseKey(cfg.anonKey);
        setSyncEnabled(cfg.enabled);
      }
    }
    load();
  }, []);

  const handleSaveSupabase = async () => {
    try {
      const cfg: SupabaseConfig = {
        url: supabaseUrl.trim(),
        anonKey: supabaseKey.trim(),
        enabled: syncEnabled,
      };
      await saveSupabaseConfig(cfg);
      Alert.alert('نجاح', 'تم حفظ إعدادات المزامنة السحابية بنجاح');
    } catch (err: unknown) {
      Alert.alert('خطأ', err instanceof Error ? err.message : 'فشل في حفظ الإعدادات');
    }
  };

  const handleSyncNow = async () => {
    setSyncing(true);
    setSyncStatus(null);
    try {
      const res = await processSyncQueue();
      setSyncStatus(`تمت معالجة ${res.processed} عملية مزامنة، أخطاء: ${res.errors}`);
    } catch (err: unknown) {
      Alert.alert('خطأ', err instanceof Error ? err.message : 'فشل في المزامنة');
    } finally {
      setSyncing(false);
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
        <Text style={{ color: '#fff', fontFamily: 'Cairo_700Bold', fontSize: 18 }}>الإعدادات والمزامنة</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView contentContainerStyle={{ padding: 20 }}>
        {/* Offline Mode Note */}
        <View
          style={{
            backgroundColor: '#f0fdf4',
            borderRadius: 14,
            padding: 16,
            marginBottom: 20,
            borderRightWidth: 4,
            borderRightColor: '#16a34a',
          }}
        >
          <Text style={{ fontFamily: 'Cairo_700Bold', fontSize: 14, color: '#166534', textAlign: 'right' }}>
            ⚡ التطبيق يعمل بدون إنترنت (Offline-First)
          </Text>
          <Text style={{ fontFamily: 'Cairo_400Regular', fontSize: 12, color: '#15803d', textAlign: 'right', marginTop: 4 }}>
            يتم حفظ جميع البيانات محلياً على هاتفك في قاعدة بيانات SQLite فائقة السرعة، ويمكنك تفعيل المزامنة السحابية مع سيرفرك (PostgreSQL / Supabase) لرفع البيانات عند توفر الإنترنت.
          </Text>
        </View>

        {/* Cloud Sync (Supabase / PostgreSQL) Card */}
        <View style={{ backgroundColor: '#fff', borderRadius: 16, padding: 20, marginBottom: 20, elevation: 2 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
            <Switch
              value={syncEnabled}
              onValueChange={setSyncEnabled}
              trackColor={{ false: '#cbd5e1', true: '#93c5fd' }}
              thumbColor={syncEnabled ? '#1e40af' : '#f8fafc'}
            />
            <Text style={{ fontFamily: 'Cairo_700Bold', fontSize: 15, color: '#1e293b' }}>
              المزامنة السحابية (Supabase / PostgreSQL)
            </Text>
          </View>

          <Text style={{ fontFamily: 'Cairo_600SemiBold', fontSize: 13, color: '#374151', marginBottom: 6, textAlign: 'right' }}>
            رابط مشروع السيرفر (Project URL)
          </Text>
          <TextInput
            value={supabaseUrl}
            onChangeText={setSupabaseUrl}
            placeholder="https://xyzcompany.supabase.co"
            placeholderTextColor="#9ca3af"
            autoCapitalize="none"
            autoCorrect={false}
            style={{
              borderWidth: 1,
              borderColor: '#e2e8f0',
              borderRadius: 10,
              padding: 10,
              fontFamily: 'Cairo_400Regular',
              textAlign: 'left',
              backgroundColor: '#f8fafc',
              marginBottom: 12,
            }}
          />

          <Text style={{ fontFamily: 'Cairo_600SemiBold', fontSize: 13, color: '#374151', marginBottom: 6, textAlign: 'right' }}>
            مفتاح الاتصال (Anon API Key)
          </Text>
          <TextInput
            value={supabaseKey}
            onChangeText={setSupabaseKey}
            placeholder="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
            placeholderTextColor="#9ca3af"
            secureTextEntry
            autoCapitalize="none"
            autoCorrect={false}
            style={{
              borderWidth: 1,
              borderColor: '#e2e8f0',
              borderRadius: 10,
              padding: 10,
              fontFamily: 'Cairo_400Regular',
              textAlign: 'left',
              backgroundColor: '#f8fafc',
              marginBottom: 16,
            }}
          />

          <TouchableOpacity
            onPress={handleSaveSupabase}
            style={{
              backgroundColor: '#1e40af',
              borderRadius: 10,
              paddingVertical: 12,
              alignItems: 'center',
              marginBottom: 10,
            }}
          >
            <Text style={{ color: '#fff', fontFamily: 'Cairo_700Bold', fontSize: 14 }}>حفظ إعدادات المزامنة</Text>
          </TouchableOpacity>

          {syncEnabled && (
            <TouchableOpacity
              onPress={handleSyncNow}
              disabled={syncing}
              style={{
                backgroundColor: '#eff6ff',
                borderRadius: 10,
                paddingVertical: 12,
                alignItems: 'center',
              }}
            >
              {syncing ? (
                <ActivityIndicator color="#1e40af" />
              ) : (
                <Text style={{ color: '#1e40af', fontFamily: 'Cairo_700Bold', fontSize: 14 }}>
                  🔄 مزامنة البيانات الآن
                </Text>
              )}
            </TouchableOpacity>
          )}

          {syncStatus && (
            <Text style={{ fontFamily: 'Cairo_600SemiBold', fontSize: 12, color: '#16a34a', textAlign: 'center', marginTop: 10 }}>
              {syncStatus}
            </Text>
          )}
        </View>

        {/* Center Info Card */}
        <View style={{ backgroundColor: '#fff', borderRadius: 16, padding: 20, elevation: 2 }}>
          <Text style={{ fontFamily: 'Cairo_700Bold', fontSize: 15, color: '#1e293b', marginBottom: 12, textAlign: 'right' }}>
            معلومات التطبيق والنسخة
          </Text>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 6 }}>
            <Text style={{ fontFamily: 'Cairo_600SemiBold', color: '#1e293b' }}>نظام إدارة السنتر - النسخة المحمولة</Text>
            <Text style={{ fontFamily: 'Cairo_400Regular', color: '#64748b' }}>الاسم:</Text>
          </View>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 6 }}>
            <Text style={{ fontFamily: 'Cairo_600SemiBold', color: '#1e293b' }}>v1.0.0</Text>
            <Text style={{ fontFamily: 'Cairo_400Regular', color: '#64748b' }}>الإصدار:</Text>
          </View>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 6 }}>
            <Text style={{ fontFamily: 'Cairo_600SemiBold', color: '#1e293b' }}>Expo SDK 52 / SQLite</Text>
            <Text style={{ fontFamily: 'Cairo_400Regular', color: '#64748b' }}>المحرك:</Text>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
