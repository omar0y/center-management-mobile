import { useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  TextInput,
  Modal,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { useAuth } from '@contexts/AuthContext';
import { getExams, createExam, type Exam } from '@service/exam.service';
import { getAllGroups, type GroupCurrentStudents } from '@service/group.service';

export default function ExamsScreen() {
  const { branchId, user } = useAuth();
  const [exams, setExams] = useState<(Exam & { groupName: string })[]>([]);
  const [groups, setGroups] = useState<GroupCurrentStudents[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalVisible, setModalVisible] = useState(false);

  // New exam form state
  const [examName, setExamName] = useState('');
  const [fullMark, setFullMark] = useState('100');
  const [passMark, setPassMark] = useState('50');
  const [selectedGroupId, setSelectedGroupId] = useState<number | null>(null);

  const load = useCallback(async () => {
    try {
      const [exList, grList] = await Promise.all([
        getExams(branchId),
        getAllGroups(branchId),
      ]);
      setExams(exList);
      setGroups(grList);
      if (grList.length > 0) setSelectedGroupId(grList[0].groupId);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [branchId]);

  useEffect(() => {
    load();
  }, [load]);

  const handleCreateExam = async () => {
    if (!examName.trim() || !selectedGroupId) {
      Alert.alert('تنبيه', 'يرجى إدخال اسم الامتحان واختيار المجموعة');
      return;
    }

    try {
      await createExam({
        branchId,
        groupId: selectedGroupId,
        examName: examName.trim(),
        examDate: new Date().toISOString().slice(0, 10),
        fullMark: parseFloat(fullMark) || 100,
        passMark: parseFloat(passMark) || 50,
        createdBy: user?.id,
      });

      setModalVisible(false);
      setExamName('');
      load();
      Alert.alert('نجاح', 'تمت جدولة الامتحان بنجاح');
    } catch (err: unknown) {
      Alert.alert('خطأ', err instanceof Error ? err.message : 'فشل في حفظ الامتحان');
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
        <Text style={{ color: '#fff', fontFamily: 'Cairo_700Bold', fontSize: 18 }}>الامتحانات والاختبارات</Text>
        <TouchableOpacity
          onPress={() => setModalVisible(true)}
          style={{ backgroundColor: '#ffffff30', borderRadius: 8, paddingHorizontal: 10, paddingVertical: 4 }}
        >
          <Text style={{ color: '#fff', fontFamily: 'Cairo_700Bold', fontSize: 16 }}>＋</Text>
        </TouchableOpacity>
      </View>

      {loading ? (
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
          <ActivityIndicator size="large" color="#1e40af" />
        </View>
      ) : (
        <FlatList
          data={exams}
          keyExtractor={(e) => String(e.id)}
          contentContainerStyle={{ padding: 16 }}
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
                <Text style={{ fontFamily: 'Cairo_700Bold', fontSize: 14, color: '#1e40af' }}>
                  الدرجة: {item.fullMark}
                </Text>
                <Text style={{ fontFamily: 'Cairo_400Regular', fontSize: 11, color: '#64748b' }}>
                  النجاح من: {item.passMark || Math.round(item.fullMark / 2)}
                </Text>
              </View>

              <View style={{ alignItems: 'flex-end' }}>
                <Text style={{ fontFamily: 'Cairo_700Bold', fontSize: 15, color: '#1e293b' }}>
                  {item.examName}
                </Text>
                <Text style={{ fontFamily: 'Cairo_400Regular', fontSize: 12, color: '#64748b' }}>
                  {item.groupName} • {item.examDate}
                </Text>
              </View>
            </View>
          )}
          ListEmptyComponent={
            <View style={{ alignItems: 'center', paddingTop: 60 }}>
              <Text style={{ fontSize: 48, marginBottom: 12 }}>📝</Text>
              <Text style={{ fontFamily: 'Cairo_600SemiBold', fontSize: 15, color: '#64748b' }}>
                لا توجد امتحانات مجدولة
              </Text>
            </View>
          }
        />
      )}

      {/* Add Exam Modal */}
      <Modal visible={modalVisible} animationType="slide" transparent>
        <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' }}>
          <View style={{ backgroundColor: '#fff', borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: 20 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 16 }}>
              <TouchableOpacity onPress={() => setModalVisible(false)}>
                <Text style={{ color: '#dc2626', fontFamily: 'Cairo_600SemiBold' }}>إلغاء</Text>
              </TouchableOpacity>
              <Text style={{ fontFamily: 'Cairo_700Bold', fontSize: 16, color: '#1e293b' }}>إضافة امتحان جديد</Text>
            </View>

            <Text style={{ fontFamily: 'Cairo_600SemiBold', fontSize: 13, color: '#374151', marginBottom: 6, textAlign: 'right' }}>
              عنوان الامتحان *
            </Text>
            <TextInput
              value={examName}
              onChangeText={setExamName}
              placeholder="مثال: امتحان شهر أكتوبر"
              placeholderTextColor="#9ca3af"
              style={{
                borderWidth: 1,
                borderColor: '#e2e8f0',
                borderRadius: 10,
                padding: 10,
                fontFamily: 'Cairo_400Regular',
                textAlign: 'right',
                backgroundColor: '#f8fafc',
                marginBottom: 12,
              }}
            />

            <Text style={{ fontFamily: 'Cairo_600SemiBold', fontSize: 13, color: '#374151', marginBottom: 6, textAlign: 'right' }}>
              الدرجة النهائية *
            </Text>
            <TextInput
              value={fullMark}
              onChangeText={setFullMark}
              keyboardType="numeric"
              style={{
                borderWidth: 1,
                borderColor: '#e2e8f0',
                borderRadius: 10,
                padding: 10,
                fontFamily: 'Cairo_400Regular',
                textAlign: 'right',
                backgroundColor: '#f8fafc',
                marginBottom: 12,
              }}
            />

            {/* Submit */}
            <TouchableOpacity
              onPress={handleCreateExam}
              style={{
                backgroundColor: '#1e40af',
                padding: 14,
                borderRadius: 10,
                alignItems: 'center',
                marginTop: 10,
              }}
            >
              <Text style={{ color: '#fff', fontFamily: 'Cairo_700Bold', fontSize: 15 }}>حفظ الامتحان</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}
