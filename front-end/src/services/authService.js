// services/authService.js - WITH CART INTEGRATION
import AsyncStorage from '@react-native-async-storage/async-storage';
import { LoginResponse } from '../models';
import { DeviceService } from './deviceService';
import { API_CONFIG } from '../constant/ApiConfig';

const AUTH_TOKEN_KEY = 'auth_token';
const USER_INFO_KEY = 'user_info';
const CUSTOMER_INFO_KEY = 'customer_info';

// ✅ NEW: Cart-related keys
const CART_CACHE_KEY = 'cart_cache';
const CART_USER_KEY = 'cart_user_id';

export const AuthService = {
  /**
   * Đăng nhập
   */
  async login(phone, password) {
    try {
      console.log('🟢 [AuthService] Starting login...');

      // 1. Lấy thông tin thiết bị + FCM token
      const deviceInfo = await DeviceService.getDeviceInfo();

      if (!deviceInfo) {
        throw new Error('Không thể lấy thông tin thiết bị');
      }

      // 2. Gửi request login
      const response = await fetch(API_CONFIG.AUTH.LOGIN, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          phone,
          password,
          device_token: deviceInfo.device_token,
          device_type: deviceInfo.device_type,
          device_name: deviceInfo.device_name,
          device_id: deviceInfo.device_id,
          app_version: deviceInfo.app_version,
        }),
      });

      const jsonData = await response.json();

      // 3. Parse response
      const loginResponse = LoginResponse.fromJson(jsonData);

      // 4. Nếu đăng nhập thành công, lưu thông tin
      if (loginResponse.success && loginResponse.data) {
        await this.saveLoginData(loginResponse.data);

        // ✅ NEW: Clear old cart cache after successful login
        await this.clearCartCacheOnLogin(loginResponse.data.user);

        console.log('✅ [AuthService] Login successful');
      }

      return loginResponse;
    } catch (error) {
      console.error('❌ [AuthService] Login error:', error);
      throw error;
    }
  },

  /**
   * Lưu thông tin đăng nhập
   */
  async saveLoginData(loginData) {
    try {
      await AsyncStorage.multiSet([
        [AUTH_TOKEN_KEY, loginData.token],
        [USER_INFO_KEY, JSON.stringify(loginData.user.toJson())],
        [CUSTOMER_INFO_KEY, JSON.stringify(loginData.customer.toJson())],
      ]);

      console.log('✅ [AuthService] Login data saved successfully');
      return true;
    } catch (error) {
      console.error('❌ [AuthService] Error saving login data:', error);
      return false;
    }
  },

  /**
   * ✅ NEW: Clear cart cache khi login (nếu user khác)
   */
  async clearCartCacheOnLogin(user) {
    try {
      const newUserId = user.id || user.user_id;
      const cachedUserId = await AsyncStorage.getItem(CART_USER_KEY);

      console.log('🟢 [AuthService] Check cart cache:', {
        newUserId,
        cachedUserId,
      });

      // Nếu user khác hoặc không có cache -> clear cart cache
      if (cachedUserId && cachedUserId !== String(newUserId)) {
        console.log('🟡 [AuthService] User changed - clearing cart cache');
        await AsyncStorage.multiRemove([CART_CACHE_KEY, CART_USER_KEY]);
      }

      // Save new user ID
      if (newUserId) {
        await AsyncStorage.setItem(CART_USER_KEY, String(newUserId));
      }
    } catch (error) {
      console.error('❌ [AuthService] Error clearing cart cache:', error);
    }
  },

  /**
   * Lấy token đã lưu
   */
  async getAuthToken() {
    try {
      return await AsyncStorage.getItem(AUTH_TOKEN_KEY);
    } catch (error) {
      console.error('❌ [AuthService] Error getting auth token:', error);
      return null;
    }
  },

  /**
   * Lấy thông tin user
   */
  async getUserInfo() {
    try {
      const userJson = await AsyncStorage.getItem(USER_INFO_KEY);
      return userJson ? JSON.parse(userJson) : null;
    } catch (error) {
      console.error('❌ [AuthService] Error getting user info:', error);
      return null;
    }
  },

  /**
   * Lấy thông tin customer
   */
  async getCustomerInfo() {
    try {
      const customerJson = await AsyncStorage.getItem(CUSTOMER_INFO_KEY);
      return customerJson ? JSON.parse(customerJson) : null;
    } catch (error) {
      console.error('❌ [AuthService] Error getting customer info:', error);
      return null;
    }
  },

  /**
   * Kiểm tra đã đăng nhập chưa
   */
  async isLoggedIn() {
    try {
      const token = await this.getAuthToken();
      return !!token;
    } catch (error) {
      return false;
    }
  },

  
  async logout() {
    try {
      const authToken = await this.getAuthToken();
      const deviceInfo = await DeviceService.getSavedDeviceInfo();

      // ✅ Luôn cố gắng gọi API, nhưng KHÔNG block việc xóa local data
      if (authToken) {
        try {
          await fetch(API_CONFIG.AUTH.LOGOUT, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${authToken}`,
            },
            body: JSON.stringify({
              device_token: deviceInfo?.device_token,
            }),
          });
          console.log('✅ Logout API called');
        } catch (apiError) {
          // Log nhưng không throw - vẫn tiếp tục xóa local data
          console.warn('⚠️ Logout API error (continuing anyway):', apiError);
        }
      }

      // ✅ LUÔN xóa local data, bất kể API thành công hay không
      await this.clearCartCache();
      await AsyncStorage.multiRemove([
        AUTH_TOKEN_KEY,
        USER_INFO_KEY,
        CUSTOMER_INFO_KEY,
      ]);

      console.log('✅ Local data cleared');
      return true;
    } catch (error) {
      console.error('❌ Logout error:', error);
      // ✅ Vẫn return true để user có thể logout
      return true;
    }
  },
  /**
   * ✅ NEW: Clear cart cache
   */
  async clearCartCache() {
    try {
      console.log('🟡 [AuthService] Clearing cart cache...');
      await AsyncStorage.multiRemove([
        CART_CACHE_KEY,
        CART_USER_KEY,
        'guest_cart', // Also clear guest cart if any
      ]);
      console.log('✅ [AuthService] Cart cache cleared');
    } catch (error) {
      console.error('❌ [AuthService] Error clearing cart cache:', error);
    }
  },

  /**
   * Đăng xuất KHÔNG xóa FCM token
   * Dùng khi: Chỉ muốn logout nhưng vẫn nhận notification
   */
  async logoutKeepToken() {
    try {
      console.log('=== ĐĂNG XUẤT (GIỮ FCM TOKEN) ===');

      const authToken = await this.getAuthToken();

      // Gọi API logout KHÔNG gửi device_token
      if (authToken) {
        try {
          const response = await fetch(API_CONFIG.AUTH.LOGOUT, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${authToken}`,
            },
            // Body rỗng - không gửi device_token
            body: JSON.stringify({}),
          });

          const result = await response.json();
          console.log('Logout API response:', result);
        } catch (apiError) {
          console.warn('Logout API error:', apiError);
        }
      }

      // ✅ Clear cart cache
      await this.clearCartCache();

      // Xóa local data
      await AsyncStorage.multiRemove([
        AUTH_TOKEN_KEY,
        USER_INFO_KEY,
        CUSTOMER_INFO_KEY,
      ]);

      console.log(
        '✅ Đăng xuất thành công (FCM token giữ nguyên, cart cache đã xóa)',
      );
      return true;
    } catch (error) {
      console.error('Logout keep token error:', error);
      return false;
    }
  },

  /**
   * ✅ NEW: Update device token (FCM token refresh)
   */
  async updateDeviceToken(newToken) {
    try {
      const authToken = await this.getAuthToken();
      if (!authToken) {
        console.log(
          '🟡 [AuthService] No auth token, skip updating device token',
        );
        return false;
      }

      console.log('🟢 [AuthService] Updating device token...');

      const response = await fetch(API_CONFIG.AUTH.UPDATE_DEVICE_TOKEN, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({
          device_token: newToken,
        }),
      });

      const result = await response.json();

      if (result.success) {
        console.log('✅ [AuthService] Device token updated');
        return true;
      } else {
        console.warn('⚠️ [AuthService] Failed to update device token:', result);
        return false;
      }
    } catch (error) {
      console.error('❌ [AuthService] Error updating device token:', error);
      return false;
    }
  },

  /**
   * Refresh user info với error handling đầy đủ
   */
  async refreshUserInfo() {
    try {
      const token = await this.getAuthToken();
      if (!token) {
        return { success: false, needReLogin: true };
      }
      const response = await fetch(API_CONFIG.AUTH.ME, {
        method: 'GET',
        headers: {
          'Accept': 'application/json',
          Authorization: `Bearer ${token}`,
        },
      });

      if (response.status === 401) {
        await this.logout();
        return {
          success: false,
          message: 'Phiên đăng nhập hết hạn',
          needReLogin: true,
        };
      }

      if (response.status === 403) {
        await this.logout();
        return {
          success: false,
          message: 'Tài khoản đã bị khóa',
          needReLogin: true,
        };
      }

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }

      const result = await response.json();

      if (result.success && result.data) {
        // ✅ Lấy data cũ để merge (tránh mất các field như id_customer)
        const oldUserInfo = await this.getUserInfo();
        const oldCustomerInfo = await this.getCustomerInfo();

        // Merge data mới với data cũ (ưu tiên data mới nhưng giữ lại các field cũ nếu thiếu)
        const mergedUser = {
          ...oldUserInfo,
          ...result.data.user,
        };

        const mergedCustomer = {
          ...oldCustomerInfo,
          ...result.data.customer,
        };

        // ✅ Cập nhật AsyncStorage với data đã merge
        await AsyncStorage.multiSet([
          [USER_INFO_KEY, JSON.stringify(mergedUser)],
          [CUSTOMER_INFO_KEY, JSON.stringify(mergedCustomer)],
        ]);

        console.log('✅ [AuthService] User info refreshed and merged');

        return {
          success: true,
          data: {
            user: mergedUser,
            customer: mergedCustomer,
          },
        };
      }

      return {
        success: false,
        message: result.message || 'Không thể lấy thông tin',
      };
    } catch (error) {
      console.error('Refresh error:', error);

      // Network error → không logout, dùng cached data
      return {
        success: false,
        message: 'Lỗi kết nối',
        useCache: true,
      };
    }
  },

  /**
   * Quên mật khẩu - Gửi email đặt lại mật khẩu
   */
  async forgotPassword(email) {
    try {
      const url = API_CONFIG.AUTH.FORGOT_PASSWORD;
      console.log('🟢 [AuthService] Sending forgot password request');
      console.log('📍 URL:', url);
      console.log('📧 Email:', email);

      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json',
        },
        body: JSON.stringify({
          email: email.trim(),
        }),
      });

      console.log('📡 Response status:', response.status);
      console.log('📡 Response ok:', response.ok);

      const jsonData = await response.json();
      console.log('📬 Response data:', jsonData);

      if (!response.ok) {
        throw new Error(jsonData.message || 'Không thể gửi email đặt lại mật khẩu');
      }

      return {
        success: true,
        message: jsonData.message || 'Email đặt lại mật khẩu đã được gửi',
      };
    } catch (error) {
      console.error('❌ [AuthService] Forgot password error:', error);
      console.error('❌ Error details:', {
        name: error.name,
        message: error.message,
        stack: error.stack,
      });
      
      // Xử lý error message rõ ràng hơn
      if (error.message === 'Network request failed') {
        throw new Error('Không thể kết nối tới server. Vui lòng kiểm tra kết nối mạng.');
      }
      
      throw error;
    }
  },

  /**
   * Đổi mật khẩu
   */
  async changePassword(currentPassword, newPassword, newPasswordConfirmation) {
    try {
      const authToken = await this.getAuthToken();
      
      if (!authToken) {
        throw new Error('Vui lòng đăng nhập lại');
      }

      const url = API_CONFIG.AUTH.CHANGE_PASSWORD;
      console.log('🟢 [AuthService] Sending change password request');
      console.log('📍 URL:', url);

      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json',
          'Authorization': `Bearer ${authToken}`,
        },
        body: JSON.stringify({
          current_password: currentPassword,
          new_password: newPassword,
          new_password_confirmation: newPasswordConfirmation,
        }),
      });

      console.log('📡 Response status:', response.status);

      const jsonData = await response.json();
      console.log('📬 Response data:', jsonData);

      if (!response.ok) {
        throw new Error(jsonData.message || 'Đổi mật khẩu thất bại');
      }

      return {
        success: true,
        message: jsonData.message || 'Đổi mật khẩu thành công',
      };
    } catch (error) {
      console.error('❌ [AuthService] Change password error:', error);
      
      // Xử lý error message rõ ràng hơn
      if (error.message === 'Network request failed') {
        throw new Error('Không thể kết nối tới server. Vui lòng kiểm tra kết nối mạng.');
      }
      
      throw error;
    }
  },
};
