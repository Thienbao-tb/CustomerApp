// screens/LoginScreen.js - FINAL VERSION WITH CUSTOM ALERT
import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  StatusBar,
  Image,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from 'react-native';
import Icon from 'react-native-vector-icons/Ionicons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import Logo from '../../assets/images/logo/kimdo.png';
import { useLogin } from '../../hooks/useLogin';
import CustomAlert from '../../components/CustomAlert'; // ✅ Import CustomAlert

const PRIMARY = '#2563EB';

export default function LoginScreen() {
  const navigation = useNavigation();

  // ✅ Destructure thêm alertConfig, showAlert, hideAlert
  const {
    phone,
    setPhone,
    password,
    setPassword,
    loading,
    secure,
    toggleSecure,
    errors,
    handleLogin,
    alertConfig,
    hideAlert,
  } = useLogin(navigation);

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFF" />

      <KeyboardAvoidingView
        style={styles.keyboardView}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 12 : 0}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.content}>
            {/* LOGO */}
            <View style={styles.logoWrapper}>
              <Image source={Logo} style={styles.logoImage} />
            </View>

            {/* FORM */}
            <View style={styles.form}>
              {/* Phone */}
              <View style={styles.inputGroup}>
                <Text style={styles.label}>Số điện thoại</Text>
                <View
                  style={[
                    styles.inputBox,
                    errors.phone && styles.inputBoxError,
                  ]}
                >
                  <Icon name="person-outline" size={20} color="#9CA3AF" />
                  <TextInput
                    style={styles.input}
                    placeholder="Nhập số điện thoại"
                    placeholderTextColor="#9CA3AF"
                    value={phone}
                    onChangeText={setPhone}
                    autoCapitalize="none"
                    keyboardType="phone-pad"
                    editable={!loading}
                  />
                </View>
                {errors.phone && (
                  <Text style={styles.errorText}>{errors.phone}</Text>
                )}
              </View>

              {/* Password */}
              <View style={styles.inputGroup}>
                <Text style={styles.label}>Mật khẩu</Text>
                <View
                  style={[
                    styles.inputBox,
                    errors.password && styles.inputBoxError,
                  ]}
                >
                  <Icon name="lock-closed-outline" size={20} color="#9CA3AF" />
                  <TextInput
                    style={styles.input}
                    placeholder="Nhập mật khẩu"
                    placeholderTextColor="#9CA3AF"
                    value={password}
                    onChangeText={setPassword}
                    secureTextEntry={secure}
                    editable={!loading}
                  />
                  <TouchableOpacity onPress={toggleSecure} disabled={loading}>
                    <Icon
                      name={secure ? 'eye-off-outline' : 'eye-outline'}
                      size={20}
                      color="#9CA3AF"
                    />
                  </TouchableOpacity>
                </View>
                {errors.password && (
                  <Text style={styles.errorText}>{errors.password}</Text>
                )}
              </View>

              {/* Forgot */}
              <TouchableOpacity
                style={styles.forgotContainer}
                disabled={loading}
                onPress={() => navigation.navigate('ForgotPassword')}
              >
                <Text style={styles.forgot}>Quên mật khẩu?</Text>
              </TouchableOpacity>

              {/* Login Button */}
              <TouchableOpacity
                style={[styles.loginButton, loading && styles.loginButtonDisabled]}
                onPress={handleLogin}
                disabled={loading}
                activeOpacity={0.8}
              >
                {loading ? (
                  <View style={styles.loadingContainer}>
                    <ActivityIndicator color="#FFF" size="small" />
                    <Text style={styles.loginText}> Đang đăng nhập...</Text>
                  </View>
                ) : (
                  <Text style={styles.loginText}>Đăng nhập</Text>
                )}
              </TouchableOpacity>

              {/* Temporarily hidden register entry
              <View style={styles.registerRow}>
                <Text style={styles.registerHint}>Chưa có tài khoản? </Text>
                <TouchableOpacity
                  disabled={loading}
                  onPress={() => navigation.navigate('Register')}
                >
                  <Text style={styles.registerLink}>Đăng ký ngay</Text>
                </TouchableOpacity>
              </View>
              */}
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      {/* ✅ Custom Alert - Giống CartScreen */}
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

  keyboardView: {
    flex: 1,
  },

  scrollContent: {
    flexGrow: 1,
    justifyContent: 'flex-start',
    paddingTop: Platform.OS === 'ios' ? 20 : 28,
    paddingBottom: 16,
  },

  content: {
    paddingHorizontal: 24,
  },

  // LOGO
  logoWrapper: {
    alignItems: 'center',
    marginBottom: 18,
  },
  logoImage: {
    width: 170,
    height: 170,
    resizeMode: 'contain',
    marginBottom: 8,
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

  forgotContainer: {
    alignSelf: 'flex-end',
    marginBottom: 18,
  },
  forgot: {
    fontSize: 13,
    fontWeight: '500',
    color: PRIMARY,
  },

  loginButton: {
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
  },
  loginButtonDisabled: {
    backgroundColor: '#93BBFD',
    shadowOpacity: 0,
    elevation: 0,
  },
  loginText: {
    color: '#FFF',
    fontSize: 16,
    fontWeight: '600',
  },
  loadingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },

  registerRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: 20,
  },
  registerHint: {
    fontSize: 14,
    color: '#6B7280',
  },
  registerLink: {
    fontSize: 14,
    fontWeight: '600',
    color: PRIMARY,
  },
});