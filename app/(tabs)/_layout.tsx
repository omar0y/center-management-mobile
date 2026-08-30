import { Tabs, Redirect } from 'expo-router';
import { Text } from 'react-native';
import { useAuth } from '@contexts/AuthContext';

function TabIcon({ emoji, label, focused }: { emoji: string; label: string; focused: boolean }) {
  return (
    <Text style={{ fontSize: focused ? 22 : 20, textAlign: 'center' }}>{emoji}</Text>
  );
}

export default function TabsLayout() {
  const { user } = useAuth();
  if (!user) return <Redirect href="/(auth)/login" />;

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarStyle: {
          backgroundColor: '#1e40af',
          borderTopWidth: 0,
          paddingBottom: 8,
          paddingTop: 8,
          height: 68,
        },
        tabBarActiveTintColor: '#fff',
        tabBarInactiveTintColor: '#93c5fd',
        tabBarLabelStyle: {
          fontFamily: 'Cairo_600SemiBold',
          fontSize: 10,
          marginTop: 2,
        },
      }}
    >
      <Tabs.Screen
        name="dashboard"
        options={{
          title: 'الرئيسية',
          tabBarIcon: ({ focused }) => <TabIcon emoji="🏠" label="الرئيسية" focused={focused} />,
        }}
      />
      <Tabs.Screen
        name="students"
        options={{
          title: 'الطلاب',
          tabBarIcon: ({ focused }) => <TabIcon emoji="👨‍🎓" label="الطلاب" focused={focused} />,
        }}
      />
      <Tabs.Screen
        name="groups"
        options={{
          title: 'المجموعات',
          tabBarIcon: ({ focused }) => <TabIcon emoji="👥" label="المجموعات" focused={focused} />,
        }}
      />
      <Tabs.Screen
        name="attendance"
        options={{
          title: 'الحضور',
          tabBarIcon: ({ focused }) => <TabIcon emoji="✅" label="الحضور" focused={focused} />,
        }}
      />
      <Tabs.Screen
        name="payments"
        options={{
          title: 'المدفوعات',
          tabBarIcon: ({ focused }) => <TabIcon emoji="💰" label="المدفوعات" focused={focused} />,
        }}
      />
      <Tabs.Screen
        name="more"
        options={{
          title: 'المزيد',
          tabBarIcon: ({ focused }) => <TabIcon emoji="☰" label="المزيد" focused={focused} />,
        }}
      />
    </Tabs>
  );
}
