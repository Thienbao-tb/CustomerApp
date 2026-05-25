// services/NotificationService.js
import AsyncStorage from '@react-native-async-storage/async-storage';
import { AuthService } from './authService';
import { API_CONFIG } from '../constant/ApiConfig';
import { Notification, NotificationListResponse } from '../models/Notification';

const NOTIFICATION_CACHE_KEY = 'notification_cache';
const LAST_FETCH_TIME_KEY = 'notification_last_fetch';
const CACHE_DURATION = 5 * 60 * 1000; // 5 phút

export const NotificationService = {
  /**
   * Helper: Tạo headers với auth token
   */
  async _getHeaders() {
    const token = await AuthService.getAuthToken();
    console.log('🔑 [NotificationService] Auth token:', token ? `${token.substring(0, 20)}...` : 'NO TOKEN');
    return {
      'Content-Type': 'application/json',
      'Authorization': token ? `Bearer ${token}` : '',
    };
  },

  /**
   * Helper: Xử lý response
   */
  async _handleResponse(response) {
    console.log('📥 [NotificationService] Response received');
    console.log('   - Status:', response.status);
    console.log('   - Status Text:', response.statusText);
    console.log('   - Headers:', JSON.stringify([...response.headers.entries()]));

    // Kiểm tra content-type trước khi parse JSON
    const contentType = response.headers.get('content-type');
    console.log('   - Content-Type:', contentType);

    if (!contentType || !contentType.includes('application/json')) {
      const text = await response.text();
      console.error('❌ [NotificationService] Response is not JSON');
      console.error('   - Raw response (first 500 chars):', text.substring(0, 500));
      throw new Error('Server trả về không đúng định dạng JSON. Vui lòng kiểm tra lại API.');
    }

    const rawText = await response.text();
    

    let jsonData;
    try {
      jsonData = JSON.parse(rawText);
      console.log('✅ [NotificationService] JSON parsed successfully');
      console.log('   - Data:', JSON.stringify(jsonData).substring(0, 300));
    } catch (parseError) {
      console.error('❌ [NotificationService] JSON parse error:', parseError.message);
      console.error('   - Raw text:', rawText);
      throw new Error('Không thể đọc dữ liệu từ server');
    }
    
    if (!response.ok) {
      console.error('❌ [NotificationService] Response not OK');
      console.error('   - Error message:', jsonData.message);
      throw new Error(jsonData.message || 'Có lỗi xảy ra khi kết nối với server');
    }
    
    return jsonData;
  },

  /**
   * Lấy danh sách thông báo (có phân trang)
   * @param {Object} params - { page, per_page, type, is_read }
   * @param {boolean} useCache - Sử dụng cache hay không
   */
  async getNotifications(params = {}, useCache = true) {
    try {
      console.log('═══════════════════════════════════════════');
      console.log('🟢 [NotificationService] getNotifications START');
      console.log('   - Params:', JSON.stringify(params));
      console.log('   - Use cache:', useCache);

      // Kiểm tra cache nếu được yêu cầu
      if (useCache && !params.page && !params.type) {
        console.log('🔍 [NotificationService] Checking cache...');
        const cachedData = await this._getCachedNotifications();
        if (cachedData) {
          console.log('✅ [NotificationService] Using cached notifications');
          console.log('   - Total cached:', cachedData.total);
          console.log('═══════════════════════════════════════════');
          return cachedData;
        }
        console.log('⚠️ [NotificationService] No valid cache found');
      }

      const headers = await this._getHeaders();
      const url = API_CONFIG.NOTIFICATION.LIST(params);

      console.log('📡 [NotificationService] Making API request');
      console.log('   - URL:', url);
      console.log('   - Method: GET');
      console.log('   - Headers:', JSON.stringify(headers));

      const response = await fetch(url, {
        method: 'GET',
        headers,
      });

      const jsonData = await this._handleResponse(response);
      const notificationList = new NotificationListResponse(jsonData);

      console.log('✅ [NotificationService] Notifications fetched successfully');
      console.log('   - Total:', notificationList.total);
      console.log('   - Items:', notificationList.data?.length || 0);

      // Cache data nếu là trang đầu và không filter
      if (!params.page && !params.type) {
        console.log('💾 [NotificationService] Caching notifications...');
        await this._cacheNotifications(notificationList);
      }

      console.log('═══════════════════════════════════════════');
      return notificationList;
    } catch (error) {
      console.error('═══════════════════════════════════════════');
      console.error('❌ [NotificationService] getNotifications ERROR');
      console.error('   - Error message:', error.message);
      console.error('   - Error stack:', error.stack);
      console.error('═══════════════════════════════════════════');
      throw error;
    }
  },

  /**
   * Lấy chi tiết một thông báo
   * @param {number} notificationId
   */
  async getNotificationDetail(notificationId) {
    try {
      console.log('═══════════════════════════════════════════');
      console.log('🟢 [NotificationService] getNotificationDetail START');
      console.log('   - Notification ID:', notificationId);

      const headers = await this._getHeaders();
      const url = API_CONFIG.NOTIFICATION.DETAIL(notificationId);

      console.log('📡 [NotificationService] Making API request');
      console.log('   - URL:', url);
      console.log('   - Method: GET');

      const response = await fetch(url, {
        method: 'GET',
        headers,
      });

      const jsonData = await this._handleResponse(response);
      const notification = Notification.fromApiResponse(jsonData.data);

      console.log('✅ [NotificationService] Notification detail fetched');
      console.log('   - Title:', notification.title);
      console.log('═══════════════════════════════════════════');

      return {
        success: true,
        data: notification,
      };
    } catch (error) {
      console.error('═══════════════════════════════════════════');
      console.error('❌ [NotificationService] getNotificationDetail ERROR');
      console.error('   - Notification ID:', notificationId);
      console.error('   - Error:', error.message);
      console.error('═══════════════════════════════════════════');
      throw error;
    }
  },

  /**
   * Đếm số thông báo chưa đọc
   */
  async getUnreadCount() {
    try {
      console.log('═══════════════════════════════════════════');
      console.log('🟢 [NotificationService] getUnreadCount START');

      const headers = await this._getHeaders();
      const url = API_CONFIG.NOTIFICATION.COUNT_UNREAD;

      console.log('📡 [NotificationService] Making API request');
      console.log('   - URL:', url);
      console.log('   - Method: GET');

      const response = await fetch(url, {
        method: 'GET',
        headers,
      });

      const jsonData = await this._handleResponse(response);

      console.log('✅ [NotificationService] Unread count fetched');
      console.log('   - Count:', jsonData.unread_count);
      console.log('═══════════════════════════════════════════');

      return jsonData;
    } catch (error) {
      console.error('═══════════════════════════════════════════');
      console.error('❌ [NotificationService] getUnreadCount ERROR');
      console.error('   - Error:', error.message);
      console.error('═══════════════════════════════════════════');
      throw error;
    }
  },

  /**
   * Lấy danh sách thông báo chưa đọc
   */
  async getUnreadNotifications() {
    try {
      console.log('═══════════════════════════════════════════');
      console.log('🟢 [NotificationService] getUnreadNotifications START');

      const headers = await this._getHeaders();
      const url = API_CONFIG.NOTIFICATION.GET_UNREAD;

      console.log('📡 [NotificationService] Making API request');
      console.log('   - URL:', url);
      console.log('   - Method: GET');

      const response = await fetch(url, {
        method: 'GET',
        headers,
      });

      const jsonData = await this._handleResponse(response);
      const notificationList = new NotificationListResponse(jsonData);

      console.log('✅ [NotificationService] Unread notifications fetched');
      console.log('   - Total:', notificationList.total);
      console.log('═══════════════════════════════════════════');

      return notificationList;
    } catch (error) {
      console.error('═══════════════════════════════════════════');
      console.error('❌ [NotificationService] getUnreadNotifications ERROR');
      console.error('   - Error:', error.message);
      console.error('═══════════════════════════════════════════');
      throw error;
    }
  },

  /**
   * Lọc thông báo theo type
   * @param {string} type - order_confirmed, order_shipped, etc.
   */
  async filterByType(type) {
    try {
      console.log('═══════════════════════════════════════════');
      console.log('🟢 [NotificationService] filterByType START');
      console.log('   - Type:', type);

      const headers = await this._getHeaders();
      const url = API_CONFIG.NOTIFICATION.FILTER_BY_TYPE(type);

      console.log('📡 [NotificationService] Making API request');
      console.log('   - URL:', url);
      console.log('   - Method: GET');

      const response = await fetch(url, {
        method: 'GET',
        headers,
      });

      const jsonData = await this._handleResponse(response);
      const notificationList = new NotificationListResponse(jsonData);

      console.log('✅ [NotificationService] Filtered notifications fetched');
      console.log('   - Total:', notificationList.total);
      console.log('═══════════════════════════════════════════');

      return notificationList;
    } catch (error) {
      console.error('═══════════════════════════════════════════');
      console.error('❌ [NotificationService] filterByType ERROR');
      console.error('   - Type:', type);
      console.error('   - Error:', error.message);
      console.error('═══════════════════════════════════════════');
      throw error;
    }
  },

  /**
   * Đánh dấu đã đọc một thông báo
   * @param {number} notificationId
   */
  async markAsRead(notificationId) {
    try {
      console.log('═══════════════════════════════════════════');
      console.log('🟢 [NotificationService] markAsRead START');
      console.log('   - Notification ID:', notificationId);

      const headers = await this._getHeaders();
      const url = API_CONFIG.NOTIFICATION.MARK_AS_READ(notificationId);

      console.log('📡 [NotificationService] Making API request');
      console.log('   - URL:', url);
      console.log('   - Method: POST');
      console.log('   - Headers:', JSON.stringify(headers));
      console.log('   - Body: {}');

      const response = await fetch(url, {
        method: 'POST',
        headers,
        body: JSON.stringify({}),
      });

      console.log('📥 [NotificationService] Response received');
      console.log('   - Status:', response.status);
      console.log('   - Content-Type:', response.headers.get('content-type'));

      const rawText = await response.text();
    

      let jsonData;
      try {
        jsonData = JSON.parse(rawText);
        console.log('✅ [NotificationService] JSON parsed successfully');
        console.log('   - Response data:', JSON.stringify(jsonData));
      } catch (parseError) {
        console.error('❌ [NotificationService] Cannot parse JSON');
        console.error('   - Raw response:', rawText);
        console.error('   - Parse error:', parseError.message);
        throw new Error('Server trả về không đúng định dạng JSON');
      }

      if (!response.ok) {
        console.error('❌ [NotificationService] Response not OK');
        console.error('   - Message:', jsonData.message);
        throw new Error(jsonData.message || 'Không thể cập nhật trạng thái');
      }

      await this._clearCache();

      console.log('✅ [NotificationService] Marked as read successfully');
      console.log('═══════════════════════════════════════════');

      return jsonData;
    } catch (error) {
      console.error('═══════════════════════════════════════════');
      console.error('❌ [NotificationService] markAsRead ERROR');
      console.error('   - Notification ID:', notificationId);
      console.error('   - Error message:', error.message);
      console.error('   - Error stack:', error.stack);
      console.error('═══════════════════════════════════════════');
      throw error;
    }
  },

  /**
   * Đánh dấu đã đọc tất cả thông báo
   */
  async markAllAsRead() {
    try {
      console.log('═══════════════════════════════════════════');
      console.log('🟢 [NotificationService] markAllAsRead START');

      const headers = await this._getHeaders();
      const url = API_CONFIG.NOTIFICATION.MARK_ALL_AS_READ;

      console.log('📡 [NotificationService] Making API request');
      console.log('   - URL:', url);
      console.log('   - Method: POST');

      const response = await fetch(url, {
        method: 'POST',
        headers,
        body: JSON.stringify({}),
      });

      const jsonData = await this._handleResponse(response);

      await this._clearCache();

      console.log('✅ [NotificationService] All marked as read');
      console.log('═══════════════════════════════════════════');

      return jsonData;
    } catch (error) {
      console.error('═══════════════════════════════════════════');
      console.error('❌ [NotificationService] markAllAsRead ERROR');
      console.error('   - Error:', error.message);
      console.error('═══════════════════════════════════════════');
      throw error;
    }
  },

  /**
   * Xóa một thông báo
   * @param {number} notificationId
   */
  async deleteNotification(notificationId) {
    try {
      console.log('═══════════════════════════════════════════');
      console.log('🟢 [NotificationService] deleteNotification START');
      console.log('   - Notification ID:', notificationId);

      const headers = await this._getHeaders();
      const url = API_CONFIG.NOTIFICATION.DELETE(notificationId);

      console.log('📡 [NotificationService] Making API request');
      console.log('   - URL:', url);
      console.log('   - Method: POST');

      const response = await fetch(url, {
        method: 'POST',
        headers,
        body: JSON.stringify({}),
      });

      const jsonData = await this._handleResponse(response);

      await this._clearCache();

      console.log('✅ [NotificationService] Notification deleted');
      console.log('═══════════════════════════════════════════');

      return jsonData;
    } catch (error) {
      console.error('═══════════════════════════════════════════');
      console.error('❌ [NotificationService] deleteNotification ERROR');
      console.error('   - Notification ID:', notificationId);
      console.error('   - Error:', error.message);
      console.error('═══════════════════════════════════════════');
      throw error;
    }
  },

  /**
   * Xóa tất cả thông báo đã đọc
   */
  async deleteAllRead() {
    try {
      console.log('═══════════════════════════════════════════');
      console.log('🟢 [NotificationService] deleteAllRead START');

      const headers = await this._getHeaders();
      const url = API_CONFIG.NOTIFICATION.DELETE_ALL_READ;

      console.log('📡 [NotificationService] Making API request');
      console.log('   - URL:', url);
      console.log('   - Method: POST');

      const response = await fetch(url, {
        method: 'POST',
        headers,
        body: JSON.stringify({}),
      });

      const jsonData = await this._handleResponse(response);

      await this._clearCache();

      console.log('✅ [NotificationService] All read notifications deleted');
      console.log('═══════════════════════════════════════════');

      return jsonData;
    } catch (error) {
      console.error('═══════════════════════════════════════════');
      console.error('❌ [NotificationService] deleteAllRead ERROR');
      console.error('   - Error:', error.message);
      console.error('═══════════════════════════════════════════');
      throw error;
    }
  },

  /**
   * Tạo thông báo mới (dành cho admin)
   * @param {Object} notificationData
   */
  async createNotification(notificationData) {
    try {
      console.log('═══════════════════════════════════════════');
      console.log('🟢 [NotificationService] createNotification START');
      console.log('   - Data:', JSON.stringify(notificationData));

      const headers = await this._getHeaders();
      const url = API_CONFIG.NOTIFICATION.CREATE;

      console.log('📡 [NotificationService] Making API request');
      console.log('   - URL:', url);
      console.log('   - Method: POST');
      console.log('   - Body:', JSON.stringify(notificationData));

      const response = await fetch(url, {
        method: 'POST',
        headers,
        body: JSON.stringify(notificationData),
      });

      const jsonData = await this._handleResponse(response);

      console.log('✅ [NotificationService] Notification created');
      console.log('   - Notification ID:', jsonData.notification_id);
      console.log('═══════════════════════════════════════════');

      return jsonData;
    } catch (error) {
      console.error('═══════════════════════════════════════════');
      console.error('❌ [NotificationService] createNotification ERROR');
      console.error('   - Data:', JSON.stringify(notificationData));
      console.error('   - Error:', error.message);
      console.error('═══════════════════════════════════════════');
      throw error;
    }
  },

  // ============================================
  // CACHE HELPERS
  // ============================================

  /**
   * Lấy thông báo từ cache
   */
  async _getCachedNotifications() {
    try {
      console.log('🔍 [Cache] Checking cached notifications...');
      const cachedData = await AsyncStorage.getItem(NOTIFICATION_CACHE_KEY);
      const lastFetchTime = await AsyncStorage.getItem(LAST_FETCH_TIME_KEY);

      console.log('   - Has cached data:', !!cachedData);
      console.log('   - Last fetch time:', lastFetchTime);

      if (!cachedData || !lastFetchTime) {
        console.log('⚠️ [Cache] No cache found');
        return null;
      }

      const timeSinceLastFetch = Date.now() - parseInt(lastFetchTime);
      console.log('   - Time since last fetch:', `${Math.round(timeSinceLastFetch / 1000)}s`);
      console.log('   - Cache duration:', `${CACHE_DURATION / 1000}s`);

      // Nếu cache quá cũ (> CACHE_DURATION), bỏ qua
      if (timeSinceLastFetch > CACHE_DURATION) {
        console.log('🟡 [Cache] Cache expired');
        return null;
      }

      const parsedData = JSON.parse(cachedData);
      console.log('✅ [Cache] Valid cache found');
      console.log('   - Total items:', parsedData.total);
      
      return new NotificationListResponse(parsedData);
    } catch (error) {
      console.error('❌ [Cache] Error getting cache:', error.message);
      return null;
    }
  },

  /**
   * Lưu thông báo vào cache
   */
  async _cacheNotifications(notificationList) {
    try {
      console.log('💾 [Cache] Caching notifications...');
      console.log('   - Total items:', notificationList.total);
      
      await AsyncStorage.multiSet([
        [NOTIFICATION_CACHE_KEY, JSON.stringify(notificationList)],
        [LAST_FETCH_TIME_KEY, Date.now().toString()],
      ]);
      
      console.log('✅ [Cache] Notifications cached successfully');
    } catch (error) {
      console.error('❌ [Cache] Error caching:', error.message);
    }
  },

  /**
   * Xóa cache
   */
  async _clearCache() {
    try {
      console.log('🗑️ [Cache] Clearing cache...');
      await AsyncStorage.multiRemove([
        NOTIFICATION_CACHE_KEY,
        LAST_FETCH_TIME_KEY,
      ]);
      console.log('✅ [Cache] Cache cleared');
    } catch (error) {
      console.error('❌ [Cache] Error clearing cache:', error.message);
    }
  },

  /**
   * Force refresh - Xóa cache và fetch lại
   */
  async refreshNotifications() {
    console.log('🔄 [NotificationService] Force refresh notifications');
    await this._clearCache();
    return await this.getNotifications({}, false);
  },

  // ============================================
  // REALTIME HELPERS (for FCM integration)
  // ============================================

  /**
   * Xử lý thông báo khi nhận từ FCM
   * @param {Object} remoteMessage - FCM remote message
   */
  async handleIncomingNotification(remoteMessage) {
    try {
      console.log('═══════════════════════════════════════════');
      console.log('🔔 [NotificationService] Incoming FCM notification');
      console.log('   - Message ID:', remoteMessage.messageId);
      console.log('   - Data:', JSON.stringify(remoteMessage.data));
      console.log('   - Notification:', JSON.stringify(remoteMessage.notification));

      // Clear cache để fetch lại data mới
      await this._clearCache();

      console.log('✅ [NotificationService] Notification handled');
      console.log('═══════════════════════════════════════════');

      return true;
    } catch (error) {
      console.error('═══════════════════════════════════════════');
      console.error('❌ [NotificationService] Error handling notification');
      console.error('   - Error:', error.message);
      console.error('═══════════════════════════════════════════');
      return false;
    }
  },

  /**
   * Update badge count cho app icon
   */
  async updateBadgeCount() {
    try {
      console.log('🔢 [NotificationService] Updating badge count...');
      const result = await this.getUnreadCount();
      const count = result.unread_count || 0;

      console.log('✅ [NotificationService] Badge count updated:', count);

      // TODO: Update badge count trên app icon
      // Ví dụ: NotificationBadge.setCount(count);

      return count;
    } catch (error) {
      console.error('❌ [NotificationService] Error updating badge:', error.message);
      return 0;
    }
  },
};