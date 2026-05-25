// screens/Auth/ForgotPasswordScreen.js
import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  StatusBar,
  ActivityIndicator,
  Linking,
} from 'react-native';
import Icon from 'react-native-vector-icons/Ionicons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import CustomAlert from '../../components/CustomAlert';
import { useCustomAlert } from '../../hooks/useCustomAlert';
import { AuthService } from '../../services/authService';
import Colors from '../../style/Colors';

const PRIMARY = Colors.primary;

export default function ForgotPasswordScreen() {
  const navigation = useNavigation();
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});
  const { alertConfig, showAlert, hideAlert } = useCustomAlert();

  const handleCallSupport = () => {
    Linking.openURL('tel:02838151929');
  };

  const handleResetPassword = async () => {
    setErrors({});
    if (!email.trim()) {
      setErrors({ email: 'Vui lòng nhập email' });
      return;
    }
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email.trim())) {
      setErrors({ email: 'Email không hợp lệ' });
      return;
    }
    
    setLoading(true);
    
    try {
      const result = await AuthService.forgotPassword(email);
      
      setLoading(false);
      
      if (result.success) {
        showAlert(
          'Thành công',
          result.message || `Mã xác thực đã được gửi đến email ${email}`,
          [{
            text: 'OK',
            style: 'default',
            onPress: () => {
              hideAlert();
              navigation.goBack();
            },
          }]
        );
      } else {
        showAlert(
          'Lỗi',
          result.message || 'Không thể gửi email. Vui lòng thử lại.',
        );
      }
    } catch (error) {
      setLoading(false);
      showAlert(
        'Lỗi',
        error.message || 'Không thể gửi email. Vui lòng thử lại.',
      );
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFF" />
      <View style={styles.content}>
        {/* Description */}
        <View style={styles.descriptionContainer}>
          <Text style={styles.descriptionTitle}>Đặt Lại Mật Khẩu</Text>
          <Text style={styles.descriptionText}>
            Nhập email đã đăng ký để nhận email đặt lại mật khẩu.
          </Text>
        </View>

        {/* FORM */}
        <View style={styles.form}>
          {/* Email */}
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Email</Text>
            <View
              style={[
                styles.inputBox,
                errors.email && styles.inputBoxError,
              ]}
            >
              <Icon name="mail-outline" size={20} color="#9CA3AF" />
              <TextInput
                style={styles.input}
                placeholder="Nhập email"
                placeholderTextColor="#9CA3AF"
                value={email}
                onChangeText={setEmail}
                autoCapitalize="none"
                keyboardType="email-address"
                editable={!loading}
              />
            </View>
            {errors.email && (
              <Text style={styles.errorText}>{errors.email}</Text>
            )}
          </View>

          {/* Reset Button */}
          <TouchableOpacity
            style={[styles.resetButton, loading && styles.resetButtonDisabled]}
            onPress={handleResetPassword}
            disabled={loading}
            activeOpacity={0.8}
          >
            {loading ? (
              <View style={styles.loadingContainer}>
                <ActivityIndicator color="#FFF" size="small" />
                <Text style={styles.resetText}> Đang xử lý...</Text>
              </View>
            ) : (
              <Text style={styles.resetText}>Xác Nhận</Text>
            )}
          </TouchableOpacity>

          {/* Back to Login */}
          <TouchableOpacity
            style={styles.backToLoginContainer}
            onPress={() => navigation.goBack()}
            disabled={loading}
          >
            <Icon name="arrow-back-outline" size={16} color={PRIMARY} />
            <Text style={styles.backToLoginText}>Quay lại đăng nhập</Text>
          </TouchableOpacity>

          {/* Support Contact Info */}
          <View style={styles.supportContainer}>
            <Icon name="information-circle-outline" size={18} color="#6B7280" />
            <Text style={styles.supportText}>
              Nếu bạn quên cả email, vui lòng liên hệ{' '}
              <Text style={styles.supportTextBold}>điều phối viên của chúng tôi</Text> tại{' '}
              <Text style={styles.phoneNumber} onPress={handleCallSupport}>
                028.3815 1929
              </Text>
              {' '}để được cấp lại mật khẩu mới
            </Text>
          </View>
        </View>
      </View>

      {/* Custom Alert */}
      {alertConfig.visible && (
        <CustomAlert
          visible={alertConfig.visible}
          title={alertConfig.title}
          message={alertConfig.message}
          buttons={alertConfig.buttons}
          onDismiss={hideAlert}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFF',
  },

  // HEADER
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  backButton: {
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#111827',
  },
  headerSpacer: {
    width: 40,
  },

  content: {
    flex: 1,
    paddingHorizontal: 24,
    justifyContent: 'center',
  },

  // DESCRIPTION
  descriptionContainer: {
    alignItems: 'center',
    marginBottom: 32,
    paddingHorizontal: 8,
  },
  descriptionTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 8,
    textAlign: 'center',
  },
  descriptionText: {
    fontSize: 14,
    color: '#6B7280',
    textAlign: 'center',
    lineHeight: 20,
  },

  // FORM
  form: {
    marginBottom: 28,
  },
  inputGroup: {
    marginBottom: 18,
  },
  label: {
    fontSize: 14,
    color: '#4B5563',
    marginBottom: 6,
  },
  inputBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F9FAFB',
    borderRadius: 12,
    paddingHorizontal: 12,
    height: 50,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  inputBoxError: {
    borderColor: '#EF4444',
    borderWidth: 1.5,
    backgroundColor: '#FEF2F2',
  },
  input: {
    flex: 1,
    fontSize: 15,
    marginLeft: 8,
    color: '#111827',
  },
  errorText: {
    fontSize: 12,
    color: '#EF4444',
    marginTop: 4,
    marginLeft: 4,
    fontWeight: '500',
  },

  resetButton: {
    backgroundColor: PRIMARY,
    height: 50,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: PRIMARY,
    shadowOpacity: 0.22,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 3 },
    elevation: 4,
    marginBottom: 16,
  },
  resetButtonDisabled: {
    backgroundColor: '#93BBFD',
    shadowOpacity: 0,
    elevation: 0,
  },
  resetText: {
    color: '#FFF',
    fontSize: 16,
    fontWeight: '600',
  },
  loadingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },

  // BACK TO LOGIN
  backToLoginContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
  },
  backToLoginText: {
    fontSize: 14,
    fontWeight: '500',
    color: PRIMARY,
    marginLeft: 6,
  },

  // SUPPORT INFO
  supportContainer: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: '#F9FAFB',
    borderRadius: 12,
    padding: 12,
    marginTop: 16,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  supportText: {
    flex: 1,
    fontSize: 13,
    color: '#6B7280',
    lineHeight: 18,
    marginLeft: 8,
  },
  supportTextBold: {
    fontWeight: '600',
    color: '#4B5563',
  },
  phoneNumber: {
    color: PRIMARY,
    fontWeight: '600',
    textDecorationLine: 'underline',
  },
});
