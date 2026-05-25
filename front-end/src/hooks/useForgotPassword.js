// hooks/useForgotPassword.js
import { useState } from 'react';

export const useForgotPassword = (navigation) => {
  const [phone, setPhone] = useState('');
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});
  const [alertConfig, setAlertConfig] = useState({
    visible: false,
    title: '',
    message: '',
    buttons: [],
  });

  const showAlert = (title, message, buttons = []) => {
    setAlertConfig({
      visible: true,
      title,
      message,
      buttons: buttons.length > 0 ? buttons : [
        {
          text: 'OK',
          style: 'default',
          onPress: () => hideAlert(),
        },
      ],
    });
  };

  const hideAlert = () => {
    setAlertConfig({
      visible: false,
      title: '',
      message: '',
      buttons: [],
    });
  };

  const validatePhone = (phoneNumber) => {
    const phoneRegex = /^(0[3|5|7|8|9])+([0-9]{8})$/;
    if (!phoneNumber.trim()) {
      return 'Vui lòng nhập số điện thoại';
    }
    if (!phoneRegex.test(phoneNumber.trim())) {
      return 'Số điện thoại không hợp lệ';
    }
    return null;
  };

  const handleResetPassword = async () => {
    // Clear previous errors
    setErrors({});

    // Validate
    const phoneError = validatePhone(phone);
    if (phoneError) {
      setErrors({ phone: phoneError });
      return;
    }

    setLoading(true);

    try {
      // TODO: Implement API call to send reset password code
      // Example:
      // const response = await authService.forgotPassword(phone.trim());
      
      // Simulate API call
      await new Promise((resolve) => setTimeout(resolve, 1500));

      // Success - Show alert and navigate back
      showAlert(
        'Thành công',
        `Mã xác thực đã được gửi đến số điện thoại ${phone}. Vui lòng kiểm tra tin nhắn.`,
        [
          {
            text: 'OK',
            style: 'default',
            onPress: () => {
              hideAlert();
              navigation.goBack();
            },
          },
        ]
      );
    } catch (error) {
      // Error handling
      showAlert(
        'Lỗi',
        error.message || 'Không thể gửi mã xác thực. Vui lòng thử lại sau.',
      );
    } finally {
      setLoading(false);
    }
  };

  return {
    phone,
    setPhone,
    loading,
    errors,
    handleResetPassword,
    alertConfig,
    showAlert,
    hideAlert,
  };
};
