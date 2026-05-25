// hooks/useLogin.js - REFACTORED WITH CUSTOM ALERT
import { useState, useCallback, useContext } from 'react';
import { AuthService } from '../services/authService';
import { CartContext } from '../contexts/CartContext';
import { useCustomAlert } from './useCustomAlert';

export const useLogin = (navigation) => {
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [secure, setSecure] = useState(true);
  const [errors, setErrors] = useState({});

  const { refreshCart } = useContext(CartContext);
  
  const { alertConfig, showAlert, hideAlert } = useCustomAlert();

  // Custom setters với clear errors
  const handlePhoneChange = useCallback((value) => {
    setPhone(value);
    // Clear phone error khi user bắt đầu sửa
    if (errors.phone) {
      setErrors(prev => {
        const newErrors = { ...prev };
        delete newErrors.phone;
        return newErrors;
      });
    }
  }, [errors.phone]);

  const handlePasswordChange = useCallback((value) => {
    setPassword(value);
    // Clear password error khi user bắt đầu sửa
    if (errors.password) {
      setErrors(prev => {
        const newErrors = { ...prev };
        delete newErrors.password;
        return newErrors;
      });
    }
  }, [errors.password]);

  const validateInput = useCallback(() => {
    const newErrors = {};

    const phoneClean = phone.trim();
    if (!phoneClean) {
      newErrors.phone = 'Vui lòng nhập số điện thoại';
    } else if (phoneClean.length < 10) {
      newErrors.phone = 'Số điện thoại không hợp lệ';
    } else if (!/^[0-9]+$/.test(phoneClean)) {
      newErrors.phone = 'Số điện thoại chỉ chứa chữ số';
    }

    if (!password.trim()) {
      newErrors.password = 'Vui lòng nhập mật khẩu';
    } else if (password.length < 6) {
      newErrors.password = 'Mật khẩu phải có ít nhất 6 ký tự';
    }

    return newErrors;
  }, [phone, password]);

  const handleLogin = useCallback(async () => {
    const validationErrors = validateInput();
    
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    setErrors({});
    setLoading(true);

    try {
      console.log('=== BẮT ĐẦU ĐĂNG NHẬP ===');
      
      const loginResponse = await AuthService.login(phone.trim(), password);

      if (loginResponse.success && loginResponse.data) {
        console.log('✅ Đăng nhập thành công!');

        try {
          await refreshCart();
          console.log('✅ Cart refreshed');
        } catch (cartError) {
          console.warn('⚠️ Cart refresh failed:', cartError);
        }

        navigation.replace('MainTabs');
      } else {
        showAlert(
          'Đăng nhập thất bại',
          loginResponse.message || 'Số điện thoại hoặc mật khẩu không đúng',
          [{ text: 'Đóng' }]
        );
      }
    } catch (error) {
      console.error('Login error:', error);
      showAlert(
        'Lỗi',
        'Không thể kết nối đến máy chủ\n Vui lòng thử lại',
        [{ text: 'Đóng' }]
      );
    } finally {
      setLoading(false);
    }
  }, [phone, password, validateInput, navigation, refreshCart, showAlert]);

  const toggleSecure = useCallback(() => {
    setSecure(prev => !prev);
  }, []);

  return {
    phone,
    setPhone: handlePhoneChange,      
    password,
    setPassword: handlePasswordChange,
    loading,
    secure,
    toggleSecure,
    errors,
    handleLogin,
    alertConfig,
    showAlert,
    hideAlert,
  };
};