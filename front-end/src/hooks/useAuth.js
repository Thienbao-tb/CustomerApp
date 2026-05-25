import { useState, useCallback } from 'react';
import { Alert } from 'react-native';
import { AuthService } from '../services/authService';

export const useLogin = (navigation) => {
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [secure, setSecure] = useState(true);
  const [errors, setErrors] = useState({});

  const toggleSecure = useCallback(() => {
    setSecure(prev => !prev);
  }, []);

  // Validate form - KHÔNG set state, chỉ return errors
  const validateForm = useCallback(() => {
    const newErrors = {};

    // Validate phone
    const phoneClean = phone.trim();
    if (!phoneClean) {
      newErrors.phone = 'Vui lòng nhập số điện thoại';
    } else if (phoneClean.length < 10) {
      newErrors.phone = 'Số điện thoại không hợp lệ';
    } else if (!/^[0-9]+$/.test(phoneClean)) {
      newErrors.phone = 'Số điện thoại chỉ chứa chữ số';
    }

    // Validate password
    if (!password.trim()) {
      newErrors.password = 'Vui lòng nhập mật khẩu';
    } else if (password.length < 6) {
      newErrors.password = 'Mật khẩu phải có ít nhất 6 ký tự';
    }

    return newErrors;
  }, [phone, password]);

  // Handle login
  const handleLogin = useCallback(async () => {
    // Validate và set errors MỘT LẦN duy nhất
    const validationErrors = validateForm();
    
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    // Clear errors nếu validate pass
    setErrors({});
    setLoading(true);

    try {
      const response = await AuthService.login(phone.trim(), password);

      if (response.success) {
        // Navigate to main app
        navigation.reset({
          index: 0,
          routes: [{ name: 'MainTabs' }],
        });
      } else {
        Alert.alert(
          'Đăng nhập thất bại',
          response.message || 'Số điện thoại hoặc mật khẩu không đúng'
        );
      }
    } catch (error) {
      console.error('Login error:', error);
      Alert.alert(
        'Lỗi',
        'Có lỗi xảy ra khi đăng nhập. Vui lòng thử lại.'
      );
    } finally {
      setLoading(false);
    }
  }, [phone, password, navigation, validateForm]);

  return {
    phone,
    setPhone,
    password,
    setPassword,
    loading,
    secure,
    toggleSecure,
    errors,
    handleLogin,
  };
};