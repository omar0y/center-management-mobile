import { useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity,
  KeyboardAvoidingView, Platform, ScrollView, Alert, ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '@contexts/AuthContext';
import { login } from '@service/auth.service';

export default function LoginScreen() {
  const { login: setSession } = useAuth();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleLogin = async () => {
    if (!username.trim() || !password.trim()) {
      Alert.alert('تنبيه', 'يرجى إدخال اسم المستخدم وكلمة المرور');
      return;
    }
    setLoading(true);
    try {
      const session = await login(username.trim(), password);
      await setSession(session.user);
    } catch (err: unknown) {
      Alert.alert('خطأ', err instanceof Error ? err.message : 'فشل تسجيل الدخول');
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: '#1e40af' }}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView
          contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', padding: 24 }}
          keyboardShouldPersistTaps="handled"
        >
          {/* Header */}
          <View style={{ alignItems: 'center', marginBottom: 48 }}>
            <View style={{
              width: 80, height: 80, borderRadius: 20,
              backgroundColor: '#ffffff30', justifyContent: 'center', alignItems: 'center',
              marginBottom: 16,
            }}>
              <Text style={{ fontSize: 40 }}>🎓</Text>
            </View>
            <Text style={{
              fontFamily: 'Cairo_700Bold', fontSize: 26,
              color: '#fff', textAlign: 'center',
            }}>
              نظام إدارة السنتر
            </Text>
            <Text style={{
              fontFamily: 'Cairo_400Regular', fontSize: 14,
              color: '#93c5fd', textAlign: 'center', marginTop: 4,
            }}>
              النسخة المحمولة
            </Text>
          </View>

          {/* Form Card */}
          <View style={{
            backgroundColor: '#fff', borderRadius: 20, padding: 24,
            shadowColor: '#000', shadowOffset: { width: 0, height: 4 },
            shadowOpacity: 0.15, shadowRadius: 12, elevation: 8,
          }}>
            <Text style={{
              fontFamily: 'Cairo_700Bold', fontSize: 20,
              color: '#1e293b', textAlign: 'center', marginBottom: 24,
            }}>
              تسجيل الدخول
            </Text>

            {/* Username */}
            <View style={{ marginBottom: 16 }}>
              <Text style={{
                fontFamily: 'Cairo_600SemiBold', fontSize: 14,
                color: '#374151', marginBottom: 6, textAlign: 'right',
              }}>
                اسم المستخدم
              </Text>
              <TextInput
                value={username}
                onChangeText={setUsername}
                autoCapitalize="none"
                autoCorrect={false}
                placeholder="أدخل اسم المستخدم"
                placeholderTextColor="#9ca3af"
                style={{
                  borderWidth: 1.5, borderColor: '#e5e7eb',
                  borderRadius: 12, padding: 14,
                  fontFamily: 'Cairo_400Regular', fontSize: 15,
                  color: '#1e293b', textAlign: 'right',
                  backgroundColor: '#f9fafb',
                }}
              />
            </View>

            {/* Password */}
            <View style={{ marginBottom: 24 }}>
              <Text style={{
                fontFamily: 'Cairo_600SemiBold', fontSize: 14,
                color: '#374151', marginBottom: 6, textAlign: 'right',
              }}>
                كلمة المرور
              </Text>
              <TextInput
                value={password}
                onChangeText={setPassword}
                secureTextEntry
                placeholder="أدخل كلمة المرور"
                placeholderTextColor="#9ca3af"
                style={{
                  borderWidth: 1.5, borderColor: '#e5e7eb',
                  borderRadius: 12, padding: 14,
                  fontFamily: 'Cairo_400Regular', fontSize: 15,
                  color: '#1e293b', textAlign: 'right',
                  backgroundColor: '#f9fafb',
                }}
              />
            </View>

            {/* Login Button */}
            <TouchableOpacity
              onPress={handleLogin}
              disabled={loading}
              style={{
                backgroundColor: loading ? '#93c5fd' : '#1e40af',
                borderRadius: 12, padding: 16,
                alignItems: 'center', flexDirection: 'row', justifyContent: 'center',
              }}
            >
              {loading && <ActivityIndicator color="#fff" size="small" style={{ marginLeft: 8 }} />}
              <Text style={{
                fontFamily: 'Cairo_700Bold', fontSize: 16,
                color: '#fff',
              }}>
                {loading ? 'جاري الدخول...' : 'دخول'}
              </Text>
            </TouchableOpacity>
          </View>

          <Text style={{
            textAlign: 'center', color: '#bfdbfe',
            fontFamily: 'Cairo_400Regular', fontSize: 12, marginTop: 24,
          }}>
            المستخدم الافتراضي: admin | كلمة المرور: admin123
          </Text>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
