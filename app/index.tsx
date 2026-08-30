import { Redirect } from 'expo-router';
import { useAuth } from '@contexts/AuthContext';
import { useDatabase } from '@contexts/DatabaseContext';
import { View, ActivityIndicator, Text } from 'react-native';

export default function Index() {
  const { ready, error } = useDatabase();
  const { user, loading } = useAuth();

  if (!ready || loading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#1e40af' }}>
        <ActivityIndicator color="#fff" size="large" />
        <Text style={{ color: '#fff', marginTop: 16, fontFamily: 'Cairo_400Regular', fontSize: 16 }}>
          جاري التحميل...
        </Text>
        {error && (
          <Text style={{ color: '#fca5a5', marginTop: 8, fontFamily: 'Cairo_400Regular', fontSize: 14, textAlign: 'center', paddingHorizontal: 24 }}>
            {error}
          </Text>
        )}
      </View>
    );
  }

  if (!user) return <Redirect href="/(auth)/login" />;
  return <Redirect href="/(tabs)/dashboard" />;
}
