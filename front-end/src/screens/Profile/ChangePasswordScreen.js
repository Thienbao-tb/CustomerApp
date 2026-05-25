import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  StatusBar,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Icon from 'react-native-vector-icons/Ionicons';
import { useNavigation } from '@react-navigation/native';
import Colors from '../../style/Colors';
import AppHeader from '../../components/AppHeader';
import { AuthService } from '../../services/authService';
import { useCustomAlert } from '../../hooks/useCustomAlert';
import CustomAlert from '../../components/CustomAlert';

const ChangePasswordScreen = () => {
  const navigation = useNavigation();
  const { alertConfig, showAlert, hideAlert } = useCustomAlert();

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);

  // Toggle hiển thị mật khẩu
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  // Validation
  const validateInputs = () => {
    if (!currentPassword) {
      showAlert('Lỗi', 'Vui lòng nhập mật khẩu hiện tại', [
        { text: 'Đồng ý', onPress: hideAlert },
      ]);
      return false;
    }

    if (!newPassword) {
      showAlert('Lỗi', 'Vui lòng nhập mật khẩu mới', [
        { text: 'Đồng ý', onPress: hideAlert },
      ]);
      return false;
    }

    if (newPassword.length < 6) {
      showAlert('Lỗi', 'Mật khẩu mới phải có ít nhất 6 ký tự', [
        { text: 'Đồng ý', onPress: hideAlert },
      ]);
      return false;
    }

    if (newPassword !== confirmPassword) {
      showAlert('Lỗi', 'Mật khẩu mới và xác nhận mật khẩu không khớp', [
        { text: 'Đồng ý', onPress: hideAlert },
      ]);
      return false;
    }

    if (currentPassword === newPassword) {
      showAlert('Lỗi', 'Mật khẩu mới phải khác mật khẩu hiện tại', [
        { text: 'Đồng ý', onPress: hideAlert },
      ]);
      return false;
    }

    return true;
  };

  // Xử lý đổi mật khẩu
  const handleChangePassword = async () => {
    if (!validateInputs()) {
      return;
    }

    setLoading(true);
    try {
      const result = await AuthService.changePassword(
        currentPassword,
        newPassword,
        confirmPassword,
      );

      if (result.success) {
        showAlert(
          'Thành công',
          'Đổi mật khẩu thành công. Vui lòng đăng nhập lại với mật khẩu mới.',
          [
            {
              text: 'Đồng ý',
              onPress: async () => {
                hideAlert();
                // Logout và điều hướng về màn hình đăng nhập
                await AuthService.logout();
                navigation.reset({
                  index: 0,
                  routes: [{ name: 'Login' }],
                });
              },
            },
          ],
        );
      } else {
        showAlert('Lỗi', result.message || 'Đổi mật khẩu thất bại', [
          { text: 'Đồng ý', onPress: hideAlert },
        ]);
      }
    } catch (error) {
      console.error('❌ [ChangePasswordScreen] Error:', error);
      showAlert(
        'Lỗi',
        error.message || 'Có lỗi xảy ra. Vui lòng thử lại sau.',
        [{ text: 'Đồng ý', onPress: hideAlert }],
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor={Colors.primary} />

      <AppHeader
        title="Đổi mật khẩu"
        onBack={() => navigation.goBack()}
        showBack={true}
        backgroundColor={Colors.primary}
        titleColor="#FFF"
        height={60}
      />

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.keyboardView}
      >
        <ScrollView
          style={styles.content}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.formContainer}>
            {/* Mật khẩu hiện tại */}
            <View style={styles.inputGroup}>
              <Text style={styles.label}>Mật khẩu hiện tại</Text>
              <View style={styles.inputWrapper}>
                <Icon
                  name="lock-closed-outline"
                  size={20}
                  color={Colors.placeholder}
                  style={styles.inputIcon}
                />
                <TextInput
                  style={styles.input}
                  placeholder="Nhập mật khẩu hiện tại"
                  placeholderTextColor={Colors.placeholder}
                  secureTextEntry={!showCurrentPassword}
                  value={currentPassword}
                  onChangeText={setCurrentPassword}
                  autoCapitalize="none"
                  editable={!loading}
                />
                <TouchableOpacity
                  onPress={() => setShowCurrentPassword(!showCurrentPassword)}
                  style={styles.eyeIcon}
                >
                  <Icon
                    name={showCurrentPassword ? 'eye-outline' : 'eye-off-outline'}
                    size={20}
                    color={Colors.placeholder}
                  />
                </TouchableOpacity>
              </View>
            </View>

            {/* Mật khẩu mới */}
            <View style={styles.inputGroup}>
              <Text style={styles.label}>Mật khẩu mới</Text>
              <View style={styles.inputWrapper}>
                <Icon
                  name="lock-closed-outline"
                  size={20}
                  color={Colors.placeholder}
                  style={styles.inputIcon}
                />
                <TextInput
                  style={styles.input}
                  placeholder="Nhập mật khẩu mới"
                  placeholderTextColor={Colors.placeholder}
                  secureTextEntry={!showNewPassword}
                  value={newPassword}
                  onChangeText={setNewPassword}
                  autoCapitalize="none"
                  editable={!loading}
                />
                <TouchableOpacity
                  onPress={() => setShowNewPassword(!showNewPassword)}
                  style={styles.eyeIcon}
                >
                  <Icon
                    name={showNewPassword ? 'eye-outline' : 'eye-off-outline'}
                    size={20}
                    color={Colors.placeholder}
                  />
                </TouchableOpacity>
              </View>
            </View>

            {/* Xác nhận mật khẩu mới */}
            <View style={styles.inputGroup}>
              <Text style={styles.label}>Xác nhận mật khẩu mới</Text>
              <View style={styles.inputWrapper}>
                <Icon
                  name="lock-closed-outline"
                  size={20}
                  color={Colors.placeholder}
                  style={styles.inputIcon}
                />
                <TextInput
                  style={styles.input}
                  placeholder="Nhập lại mật khẩu mới"
                  placeholderTextColor={Colors.placeholder}
                  secureTextEntry={!showConfirmPassword}
                  value={confirmPassword}
                  onChangeText={setConfirmPassword}
                  autoCapitalize="none"
                  editable={!loading}
                />
                <TouchableOpacity
                  onPress={() => setShowConfirmPassword(!showConfirmPassword)}
                  style={styles.eyeIcon}
                >
                  <Icon
                    name={showConfirmPassword ? 'eye-outline' : 'eye-off-outline'}
                    size={20}
                    color={Colors.placeholder}
                  />
                </TouchableOpacity>
              </View>
            </View>

            {/* Hướng dẫn */}
            <View style={styles.hintContainer}>
              <Icon
                name="information-circle-outline"
                size={18}
                color={Colors.placeholder}
              />
              <Text style={styles.hintText}>
                Mật khẩu mới phải có ít nhất 6 ký tự và khác mật khẩu hiện tại
              </Text>
            </View>

            {/* Button đổi mật khẩu */}
            <TouchableOpacity
              style={[
                styles.submitButton,
                loading && styles.submitButtonDisabled,
              ]}
              onPress={handleChangePassword}
              disabled={loading}
            >
              {loading ? (
                <ActivityIndicator size="small" color="#FFF" />
              ) : (
                <Text style={styles.submitButtonText}>Đổi mật khẩu</Text>
              )}
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      {/* Custom Alert */}
      {alertConfig.visible && (
        <View style={styles.alertWrapper}>
          <CustomAlert
            visible={alertConfig.visible}
            title={alertConfig.title}
            message={alertConfig.message}
            buttons={alertConfig.buttons}
            onDismiss={hideAlert}
          />
        </View>
      )}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F5F5',
  },
  keyboardView: {
    flex: 1,
  },
  content: {
    flex: 1,
  },
  formContainer: {
    padding: 16,
    backgroundColor: '#FFF',
    margin: 16,
    borderRadius: 12,
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
      },
      android: {
        elevation: 2,
      },
    }),
  },
  inputGroup: {
    marginBottom: 20,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
    marginBottom: 8,
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8F8F8',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E0E0E0',
  },
  inputIcon: {
    marginLeft: 12,
  },
  input: {
    flex: 1,
    paddingVertical: 12,
    paddingHorizontal: 12,
    fontSize: 15,
    color: '#333',
  },
  eyeIcon: {
    paddingHorizontal: 12,
  },
  hintContainer: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: '#F0F9FF',
    padding: 12,
    borderRadius: 8,
    marginBottom: 20,
  },
  hintText: {
    flex: 1,
    fontSize: 13,
    color: '#666',
    marginLeft: 8,
    lineHeight: 18,
  },
  submitButton: {
    backgroundColor: Colors.primary,
    paddingVertical: 14,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  submitButtonDisabled: {
    opacity: 0.6,
  },
  submitButtonText: {
    color: '#FFF',
    fontSize: 16,
    fontWeight: '600',
  },
  alertWrapper: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 9999,
  },
});

export default ChangePasswordScreen;