// hooks/useFeedback.js
import { useState } from 'react';
import { FeedbackService } from '../services/FeedbackService';
import { DeviceService } from '../services/deviceService';
import DeviceInfo from 'react-native-device-info';
import { Platform } from 'react-native';

export const useFeedback = () => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  /**
   * Tạo device info string theo format mong muốn
   */
  const getDeviceInfoString = async () => {
    try {
      const deviceInfo = await DeviceService.getSavedDeviceInfo();
      
      if (deviceInfo) {
        // Format: "iPhone 13 Pro, iOS 16.5" hoặc "Samsung Galaxy S21, Android 12"
        return `${deviceInfo.device_name}, ${Platform.OS === 'ios' ? 'iOS' : 'Android'} ${deviceInfo.system_version}`;
      }
      
      // Fallback nếu chưa có device info đã lưu
      const brand = await DeviceInfo.getBrand();
      const model = await DeviceInfo.getModel();
      const systemVersion = await DeviceInfo.getSystemVersion();
      
      return `${brand} ${model}, ${Platform.OS === 'ios' ? 'iOS' : 'Android'} ${systemVersion}`;
    } catch (err) {
      console.error('Error getting device info string:', err);
      return 'Unknown Device';
    }
  };

  /**
   * Submit feedback
   */
  const submitFeedback = async ({ subject, content, isAnonymous }) => {
    setLoading(true);
    setError(null);

    try {
      // Lấy thông tin thiết bị và app version
      const [deviceInfoString, appVersion] = await Promise.all([
        getDeviceInfoString(),
        DeviceInfo.getVersion(),
      ]);

      // Tạo payload
      const payload = {
        subject,
        content,
        is_anonymous: isAnonymous,
        app_version: appVersion,
        device_info: deviceInfoString,
      };

      // Gọi API
      const result = await FeedbackService.submitFeedback(payload);
      
      setLoading(false);
      return result;
    } catch (err) {
      console.error('Error in submitFeedback hook:', err);
      setError(err.message || 'Có lỗi xảy ra');
      setLoading(false);
      
      return {
        success: false,
        message: err.message || 'Có lỗi xảy ra',
        data: null,
      };
    }
  };

  /**
   * Lấy lịch sử feedback
   */
  const getFeedbackHistory = async () => {
    setLoading(true);
    setError(null);

    try {
      const result = await FeedbackService.getFeedbackHistory();
      setLoading(false);
      return result;
    } catch (err) {
      console.error('Error in getFeedbackHistory hook:', err);
      setError(err.message || 'Có lỗi xảy ra');
      setLoading(false);
      return { success: false, data: [] };
    }
  };

  return {
    loading,
    error,
    submitFeedback,
    getFeedbackHistory,
  };
};