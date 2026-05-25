import { Platform } from 'react-native';
import DeviceInfo from 'react-native-device-info';
import { getMessaging, getToken, registerDeviceForRemoteMessages } from '@react-native-firebase/messaging';
import AsyncStorage from '@react-native-async-storage/async-storage';

const DEVICE_INFO_KEY = 'device_info';
const FCM_TOKEN_KEY = 'fcm_token';

export const DeviceService = {
  // Lấy thông tin thiết bị đầy đủ
  async getDeviceInfo() {
    try {
      const [
        deviceId,
        deviceName,
        brand,
        model,
        systemVersion,
        appVersion,
        fcmToken,
      ] = await Promise.all([
        DeviceInfo.getUniqueId(),
        DeviceInfo.getDeviceName(),
        DeviceInfo.getBrand(),
        DeviceInfo.getModel(),
        DeviceInfo.getSystemVersion(),
        DeviceInfo.getVersion(),
        this.getFCMToken(),
      ]);

      const deviceInfo = {
        device_id: deviceId,
        device_name: `${brand} ${model}`,
        device_type: Platform.OS, 
        device_token: fcmToken || '',
        app_version: appVersion,
        system_version: systemVersion,
      };

      // Lưu device info vào AsyncStorage
      await AsyncStorage.setItem(DEVICE_INFO_KEY, JSON.stringify(deviceInfo));

      console.log('Device Info:', deviceInfo);
      return deviceInfo;
    } catch (error) {
      console.error('Error getting device info:', error);
      return null;
    }
  },

  // Lấy FCM Token - MODULAR API v2
  async getFCMToken() {
    try {
      // Thử lấy token đã lưu trước
      const savedToken = await AsyncStorage.getItem(FCM_TOKEN_KEY);
      if (savedToken) {
        return savedToken;
      }

      // Nếu chưa có, lấy token mới
      const messaging = getMessaging();
      await registerDeviceForRemoteMessages(messaging);
      const token = await getToken(messaging);
      
      if (token) {
        await AsyncStorage.setItem(FCM_TOKEN_KEY, token);
        return token;
      }
      
      return '';
    } catch (error) {
      console.error('Error getting FCM token:', error);
      return '';
    }
  },

  // Lấy device info đã lưu
  async getSavedDeviceInfo() {
    try {
      const saved = await AsyncStorage.getItem(DEVICE_INFO_KEY);
      return saved ? JSON.parse(saved) : null;
    } catch (error) {
      console.error('Error getting saved device info:', error);
      return null;
    }
  },

  // Cập nhật FCM token mới
  async updateFCMToken(newToken) {
    try {
      await AsyncStorage.setItem(FCM_TOKEN_KEY, newToken);
      
      // Cập nhật vào device info
      const deviceInfo = await this.getSavedDeviceInfo();
      if (deviceInfo) {
        deviceInfo.device_token = newToken;
        await AsyncStorage.setItem(DEVICE_INFO_KEY, JSON.stringify(deviceInfo));
      }
      
      console.log('FCM Token updated:', newToken);
      return true;
    } catch (error) {
      console.error('Error updating FCM token:', error);
      return false;
    }
  },
};