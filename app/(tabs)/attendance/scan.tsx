import { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { useLocalSearchParams, router } from 'expo-router';
import { useAuth } from '@contexts/AuthContext';
import { recordByBarcode } from '@service/attendance.service';

export default function QRScannerScreen() {
  const { groupId } = useLocalSearchParams<{ groupId: string }>();
  const { branchId, user } = useAuth();
  const [permission, requestPermission] = useCameraPermissions();
  const [scanned, setScanned] = useState(false);
  const [loading, setLoading] = useState(false);
  const [lastScanned, setLastScanned] = useState<string | null>(null);

  if (!permission) {
    return <View />;
  }

  if (!permission.granted) {
    return (
      <SafeAreaView style={styles.container}>
        <Text style={styles.permissionText}>نحتاج إلى إذن استخدام الكاميرا لمسح كود الطالب</Text>
        <TouchableOpacity style={styles.permissionButton} onPress={requestPermission}>
          <Text style={styles.permissionButtonText}>منح الإذن</Text>
        </TouchableOpacity>
      </SafeAreaView>
    );
  }

  const handleBarcodeScanned = async ({ data }: { data: string }) => {
    if (scanned || loading || !groupId) return;
    setScanned(true);
    setLoading(true);

    try {
      const result = await recordByBarcode(
        data.trim(),
        Number(groupId),
        branchId,
        user?.id || 1
      );
      setLastScanned(`✅ تم تسجيل حضور: ${result.student.fullName} (${result.student.studentCode})`);
    } catch (err: unknown) {
      Alert.alert('تنبيه', err instanceof Error ? err.message : 'فشل في مسح الكود');
    } finally {
      setLoading(false);
      // Allow scanning next code after 2 seconds
      setTimeout(() => setScanned(false), 2000);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <Text style={styles.backText}>إغلاق</Text>
        </TouchableOpacity>
        <Text style={styles.title}>ماسح QR للحضور</Text>
        <View style={{ width: 40 }} />
      </View>

      {/* Camera View */}
      <View style={styles.cameraContainer}>
        <CameraView
          style={StyleSheet.absoluteFill}
          facing="back"
          onBarcodeScanned={scanned ? undefined : handleBarcodeScanned}
          barcodeScannerSettings={{
            barcodeTypes: ['qr', 'code128', 'code39', 'ean13'],
          }}
        />

        {/* Overlay targeting frame */}
        <View style={styles.overlay}>
          <View style={styles.scanFrame} />
          <Text style={styles.hintText}>وجّه الكاميرا نحو كود الطالب أو بطاقة QR</Text>
        </View>

        {loading && (
          <View style={styles.loadingOverlay}>
            <ActivityIndicator size="large" color="#fff" />
          </View>
        )}
      </View>

      {/* Last scanned feedback banner */}
      {lastScanned && (
        <View style={styles.feedbackBanner}>
          <Text style={styles.feedbackText}>{lastScanned}</Text>
        </View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0f172a',
  },
  header: {
    backgroundColor: '#1e40af',
    paddingHorizontal: 20,
    paddingVertical: 16,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  backText: {
    color: '#93c5fd',
    fontFamily: 'Cairo_600SemiBold',
    fontSize: 14,
  },
  title: {
    color: '#fff',
    fontFamily: 'Cairo_700Bold',
    fontSize: 18,
  },
  cameraContainer: {
    flex: 1,
    overflow: 'hidden',
    position: 'relative',
  },
  overlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.3)',
  },
  scanFrame: {
    width: 240,
    height: 240,
    borderWidth: 2,
    borderColor: '#38bdf8',
    borderRadius: 20,
    backgroundColor: 'transparent',
  },
  hintText: {
    color: '#fff',
    fontFamily: 'Cairo_600SemiBold',
    fontSize: 14,
    marginTop: 24,
    textAlign: 'center',
    paddingHorizontal: 32,
  },
  loadingOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  feedbackBanner: {
    backgroundColor: '#16a34a',
    padding: 16,
    alignItems: 'center',
  },
  feedbackText: {
    color: '#fff',
    fontFamily: 'Cairo_700Bold',
    fontSize: 14,
    textAlign: 'center',
  },
  permissionText: {
    color: '#fff',
    fontFamily: 'Cairo_600SemiBold',
    fontSize: 16,
    textAlign: 'center',
    marginTop: 100,
    paddingHorizontal: 24,
  },
  permissionButton: {
    backgroundColor: '#1e40af',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 10,
    alignSelf: 'center',
    marginTop: 20,
  },
  permissionButtonText: {
    color: '#fff',
    fontFamily: 'Cairo_700Bold',
    fontSize: 14,
  },
});
