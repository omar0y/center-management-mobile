import { View, Text, TouchableOpacity, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { useAuth } from '@contexts/AuthContext';

interface MenuItemProps {
  emoji: string;
  title: string;
  subtitle: string;
  onPress: () => void;
}

function MenuItem({ emoji, title, subtitle, onPress }: MenuItemProps) {
  return (
    <TouchableOpacity
      onPress={onPress}
      style={{
        backgroundColor: '#fff',
        borderRadius: 14,
        padding: 16,
        marginBottom: 10,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        elevation: 1,
      }}
    >
      <Text style={{ fontSize: 18, color: '#94a3b8' }}>‹</Text>
      <View style={{ flex: 1, alignItems: 'flex-end', marginRight: 12 }}>
        <Text style={{ fontFamily: 'Cairo_700Bold', fontSize: 15, color: '#1e293b' }}>{title}</Text>
        <Text style={{ fontFamily: 'Cairo_400Regular', fontSize: 12, color: '#64748b' }}>{subtitle}</Text>
      </View>
      <View
        style={{
          width: 44,
          height: 44,
          borderRadius: 12,
          backgroundColor: '#eff6ff',
          justifyContent: 'center',
          alignItems: 'center',
        }}
      >
        <Text style={{ fontSize: 22 }}>{emoji}</Text>
      </View>
    </TouchableOpacity>
  );
}

export default function MoreScreen() {
  const { user, logout } = useAuth();

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: '#f1f5f9' }}>
      {/* Header */}
      <View
        style={{
          backgroundColor: '#1e40af',
          paddingHorizontal: 20,
          paddingVertical: 16,
          flexDirection: 'row',
          justifyContent: 'center',
          alignItems: 'center',
        }}
      >
        <Text style={{ color: '#fff', fontFamily: 'Cairo_700Bold', fontSize: 18 }}>المزيد من الخيارات</Text>
      </View>

      <ScrollView contentContainerStyle={{ padding: 16 }}>
        {/* User Card */}
        <View
          style={{
            backgroundColor: '#1e40af',
            borderRadius: 16,
            padding: 18,
            marginBottom: 20,
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <TouchableOpacity
            onPress={logout}
            style={{ backgroundColor: '#ffffff20', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 8 }}
          >
            <Text style={{ color: '#fff', fontFamily: 'Cairo_600SemiBold', fontSize: 12 }}>تسجيل خروج</Text>
          </TouchableOpacity>
          <View style={{ alignItems: 'flex-end' }}>
            <Text style={{ color: '#fff', fontFamily: 'Cairo_700Bold', fontSize: 16 }}>{user?.fullName}</Text>
            <Text style={{ color: '#bfdbfe', fontFamily: 'Cairo_400Regular', fontSize: 12 }}>
              @{user?.username} • {user?.roleName || 'مدير'}
            </Text>
          </View>
        </View>

        {/* Menu Items */}
        <MenuItem
          emoji="📝"
          title="الامتحانات والاختبارات"
          subtitle="جدولة الامتحانات وتسجيل درجات الطلاب"
          onPress={() => router.push('/(tabs)/more/exams')}
        />

        <MenuItem
          emoji="📊"
          title="التقارير وملفات PDF"
          subtitle="طباعة تقارير الحضور والتقارير المالية الشهرية"
          onPress={() => router.push('/(tabs)/more/reports')}
        />

        <MenuItem
          emoji="⚙️"
          title="الإعدادات والمزامنة"
          subtitle="بيانات السنتر ومزامنة السحابة (Supabase / PostgreSQL)"
          onPress={() => router.push('/(tabs)/more/settings')}
        />
      </ScrollView>
    </SafeAreaView>
  );
}
