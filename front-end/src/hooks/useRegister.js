// hooks/useRegister.js
import { useState, useEffect, useCallback } from 'react';
import { API_CONFIG } from '../constant/ApiConfig';
import { useCustomAlert } from './useCustomAlert';

export function useRegister(navigation) {
  // --- Form fields ---
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [address, setAddress] = useState('');
  const [saleCode, setSaleCode] = useState('');

  // --- UI state ---
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});

  // --- Location ---
  const [provinces, setProvinces] = useState([]);
  const [wards, setWards] = useState([]);
  const [selectedProvince, setSelectedProvince] = useState(null);
  const [selectedWard, setSelectedWard] = useState(null);
  const [loadingProvinces, setLoadingProvinces] = useState(false);
  const [loadingWards, setLoadingWards] = useState(false);

  // --- Modal ---
  const [provinceModalVisible, setProvinceModalVisible] = useState(false);
  const [wardModalVisible, setWardModalVisible] = useState(false);

  const { alertConfig, showAlert, hideAlert } = useCustomAlert();

  // --- Fetch provinces on mount ---
  useEffect(() => {
    const fetchProvinces = async () => {
      setLoadingProvinces(true);
      try {
        const res = await fetch(API_CONFIG.LOCATION.PROVINCES);
        const json = await res.json();
        if (json.success && Array.isArray(json.data)) {
          setProvinces(json.data);
        }
      } catch (err) {
        console.warn('[useRegister] fetchProvinces error:', err);
      } finally {
        setLoadingProvinces(false);
      }
    };
    fetchProvinces();
  }, []);

  // --- Fetch wards when province changes ---
  useEffect(() => {
    if (!selectedProvince) {
      setWards([]);
      setSelectedWard(null);
      return;
    }
    const fetchWards = async () => {
      setLoadingWards(true);
      setWards([]);
      setSelectedWard(null);
      try {
        const res = await fetch(API_CONFIG.LOCATION.WARDS(selectedProvince.id));
        const json = await res.json();
        if (json.success && Array.isArray(json.data)) {
          setWards(json.data);
        }
      } catch (err) {
        console.warn('[useRegister] fetchWards error:', err);
      } finally {
        setLoadingWards(false);
      }
    };
    fetchWards();
  }, [selectedProvince]);

  // --- Validation ---
  const validate = useCallback(() => {
    const newErrors = {};

    if (!fullName.trim()) {
      newErrors.fullName = 'Vui lòng nhập họ và tên';
    }

    if (!selectedProvince) {
      newErrors.province = 'Vui lòng chọn tỉnh / thành phố';
    }

    if (!selectedWard) {
      newErrors.ward = 'Vui lòng chọn phường / xã';
    }

    if (!address.trim()) {
      newErrors.address = 'Vui lòng nhập địa chỉ cụ thể';
    }

    if (!email.trim()) {
      newErrors.email = 'Vui lòng nhập email';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      newErrors.email = 'Email không hợp lệ';
    }

    const phoneClean = phone.trim();
    if (!phoneClean) {
      newErrors.phone = 'Vui lòng nhập số điện thoại';
    } else if (!/^[0-9]{10,11}$/.test(phoneClean)) {
      newErrors.phone = 'Số điện thoại không hợp lệ (10-11 chữ số)';
    }

    if (!password) {
      newErrors.password = 'Vui lòng nhập mật khẩu';
    } else if (password.length < 6) {
      newErrors.password = 'Mật khẩu phải có ít nhất 6 ký tự';
    }

    if (!confirmPassword) {
      newErrors.confirmPassword = 'Vui lòng xác nhận mật khẩu';
    } else if (password !== confirmPassword) {
      newErrors.confirmPassword = 'Mật khẩu xác nhận không khớp';
    }

    return newErrors;
  }, [fullName, selectedProvince, selectedWard, address, email, phone, password, confirmPassword]);

  // --- Submit ---
  const handleRegister = useCallback(async () => {
    const validationErrors = validate();
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    setErrors({});
    setLoading(true);

    // Nối chuỗi địa chỉ: địa chỉ cụ thể, phường/xã, tỉnh/thành phố, Việt Nam
    const fullAddress = [
      address.trim(),
      selectedWard.ten,
      selectedProvince.ten,
      'Việt Nam',
    ].join(', ');

    const body = {
      name: fullName.trim(),
      address: fullAddress,
      email: email.trim().toLowerCase(),
      phone: phone.trim(),
      password,
      password_confirmation: confirmPassword,
      ...(saleCode.trim() ? { sale_code: saleCode.trim() } : {}),
    };

    try {
      const res = await fetch(API_CONFIG.AUTH.REGISTER, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });

      const json = await res.json();

      if (json.success) {
        showAlert(
          'Đăng ký thành công',
          'Tài khoản của bạn đã được tạo. Vui lòng đăng nhập để tiếp tục.',
          [{
            text: 'Đăng nhập ngay',
            onPress: () => navigation.replace('Login'),
          }],
        );
      } else {
        const message = json.message || 'Đăng ký thất bại. Vui lòng thử lại.';
        // Map lỗi từ server vào inline errors nếu có
        if (json.errors) {
          const serverErrors = {};
          if (json.errors.email) serverErrors.email = json.errors.email[0];
          if (json.errors.phone) serverErrors.phone = json.errors.phone[0];
          if (json.errors.name) serverErrors.fullName = json.errors.name[0];
          if (json.errors.password) serverErrors.password = json.errors.password[0];
          setErrors(serverErrors);
        }
        showAlert('Đăng ký thất bại', message, [{ text: 'Đóng' }]);
      }
    } catch (err) {
      console.error('[useRegister] handleRegister error:', err);
      showAlert('Lỗi kết nối', 'Không thể kết nối đến máy chủ. Vui lòng thử lại.', [{ text: 'Đóng' }]);
    } finally {
      setLoading(false);
    }
  }, [validate, fullName, address, selectedWard, selectedProvince, email, phone, password, saleCode, navigation, showAlert]);

  const handleSelectProvince = useCallback((province) => {
    setSelectedProvince(province);
    setProvinceModalVisible(false);
  }, []);

  const handleSelectWard = useCallback((ward) => {
    setSelectedWard(ward);
    setWardModalVisible(false);
  }, []);

  return {
    // Fields
    fullName, setFullName,
    email, setEmail,
    phone, setPhone,
    password, setPassword,
    confirmPassword, setConfirmPassword,
    address, setAddress,
    saleCode, setSaleCode,
    // UI
    loading,
    errors,
    alertConfig,
    hideAlert,
    // Location data
    provinces,
    wards,
    selectedProvince,
    selectedWard,
    loadingProvinces,
    loadingWards,
    // Modal control
    provinceModalVisible,
    setProvinceModalVisible,
    wardModalVisible,
    setWardModalVisible,
    // Handlers
    handleSelectProvince,
    handleSelectWard,
    handleRegister,
  };
}

