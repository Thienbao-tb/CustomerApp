// hooks/useNotification.js
import { useState, useEffect, useCallback } from 'react';
import { NotificationService } from '../services/NotificationService';
import { Notification } from '../models/Notification';

export const useNotification = () => {
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [error, setError] = useState(null);

  /**
   * Fetch danh sách thông báo
   */
  const fetchNotifications = useCallback(async (page = 1, useCache = true) => {
    try {
      if (page === 1) {
        setLoading(true);
      }
      setError(null);

      const params = {
        page,
        per_page: 20,
      };

      const response = await NotificationService.getNotifications(params, useCache);

      if (page === 1) {
        setNotifications(response.data);
      } else {
        setNotifications(prev => [...prev, ...response.data]);
      }

      setCurrentPage(page);
      setHasMore(response.currentPage < response.lastPage);

      console.log('✅ [useNotification] Fetched notifications:', response.data.length);
    } catch (err) {
      console.error('❌ [useNotification] Error fetching:', err);
      setError(err.message);
      throw err; // Throw error để screen xử lý
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  /**
   * Fetch thông báo theo type (order, promo)
   */
  const fetchNotificationsByType = useCallback(async (type) => {
    try {
      setLoading(true);
      setError(null);

      const response = await NotificationService.filterByType(type);
      setNotifications(response.data);
      setHasMore(false); // Filter không phân trang

      console.log('✅ [useNotification] Filtered by type:', type);
    } catch (err) {
      console.error('❌ [useNotification] Error filtering:', err);
      setError(err.message);
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  /**
   * Fetch số lượng chưa đọc
   */
  const fetchUnreadCount = useCallback(async () => {
    try {
      const response = await NotificationService.getUnreadCount();
      setUnreadCount(response.unread_count || 0);
    } catch (err) {
      console.error('❌ [useNotification] Error fetching unread count:', err);
      // Don't throw error for unread count - it's not critical
    }
  }, []);

  /**
   * Refresh (pull to refresh)
   */
  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await Promise.all([
        fetchNotifications(1, false), // Force refresh, không dùng cache
        fetchUnreadCount(),
      ]);
    } catch (err) {
      // Error đã được throw từ fetchNotifications
      console.error('❌ [useNotification] Error refreshing:', err);
    }
  }, [fetchNotifications, fetchUnreadCount]);

  /**
   * Load more (pagination)
   */
  const loadMore = useCallback(() => {
    if (!loading && hasMore) {
      fetchNotifications(currentPage + 1, false);
    }
  }, [loading, hasMore, currentPage, fetchNotifications]);

  /**
   * Đánh dấu đã đọc một thông báo
   */
  const markAsRead = useCallback(async (notificationId) => {
    try {
      await NotificationService.markAsRead(notificationId);

      // ✅ Update local state và convert về Notification instance
      setNotifications(prev =>
        prev.map(notif => {
          if (notif.id === notificationId) {
            // Tạo object mới với is_read = 1
            const updatedData = {
              ...notif.toJSON(), // Lấy plain object từ instance
              is_read: 1,
              read_at: new Date().toISOString(),
            };
            
            // ✅ Convert về Notification instance
            return Notification.fromApiResponse(updatedData);
          }
          return notif;
        })
      );

      // Update unread count
      setUnreadCount(prev => Math.max(0, prev - 1));

      console.log('✅ [useNotification] Marked as read:', notificationId);
      return { success: true };
    } catch (err) {
      console.error('❌ [useNotification] Error marking as read:', err);
      throw err; // Throw error để screen xử lý
    }
  }, []);

  /**
   * Đánh dấu tất cả đã đọc
   */
  const markAllAsRead = useCallback(async () => {
    try {
      await NotificationService.markAllAsRead();

      // ✅ Update local state và convert về Notification instance
      setNotifications(prev =>
        prev.map(notif => {
          const updatedData = {
            ...notif.toJSON(),
            is_read: 1,
            read_at: new Date().toISOString(),
          };
          return Notification.fromApiResponse(updatedData);
        })
      );

      setUnreadCount(0);

      console.log('✅ [useNotification] All marked as read');
      return { success: true };
    } catch (err) {
      console.error('❌ [useNotification] Error marking all as read:', err);
      throw err;
    }
  }, []);

  /**
   * Xóa thông báo
   */
  const deleteNotification = useCallback(async (notificationId) => {
    try {
      await NotificationService.deleteNotification(notificationId);

      // Update local state
      setNotifications(prev => prev.filter(notif => notif.id !== notificationId));

      console.log('✅ [useNotification] Deleted:', notificationId);
      return { success: true };
    } catch (err) {
      console.error('❌ [useNotification] Error deleting:', err);
      throw err;
    }
  }, []);

  /**
   * Xóa tất cả đã đọc
   */
  const deleteAllRead = useCallback(async () => {
    try {
      await NotificationService.deleteAllRead();

      // Update local state - giữ lại những chưa đọc
      setNotifications(prev => prev.filter(notif => notif.isRead === 0));

      console.log('✅ [useNotification] All read deleted');
      return { success: true };
    } catch (err) {
      console.error('❌ [useNotification] Error deleting all read:', err);
      throw err;
    }
  }, []);

  /**
   * Lấy chi tiết thông báo
   */
  const getNotificationDetail = useCallback(async (notificationId) => {
    try {
      const response = await NotificationService.getNotificationDetail(notificationId);
      return response.data;
    } catch (err) {
      console.error('❌ [useNotification] Error getting detail:', err);
      throw err;
    }
  }, []);

  /**
   * Filter notifications local (for tabs)
   */
  const getFilteredNotifications = useCallback((type) => {
    if (type === 'all') {
      return notifications;
    }
    
    // Map type sang action_type trong database
    const typeMap = {
      order: 'open_order_detail',
      promo: 'open_promotion',
    };

    return notifications.filter(
      notif => notif.actionType === typeMap[type]
    );
  }, [notifications]);

  /**
   * Get unread notifications
   */
  const getUnreadNotifications = useCallback(() => {
    return notifications.filter(notif => notif.isRead === 0);
  }, [notifications]);

  /**
   * Initial load
   */
  useEffect(() => {
    fetchNotifications(1, true);
    fetchUnreadCount();
  }, []);

  return {
    // Data
    notifications,
    loading,
    refreshing,
    unreadCount,
    hasMore,
    error,

    // Actions
    fetchNotifications,
    fetchNotificationsByType,
    fetchUnreadCount,
    onRefresh,
    loadMore,
    markAsRead,
    markAllAsRead,
    deleteNotification,
    deleteAllRead,
    getNotificationDetail,

    // Helpers
    getFilteredNotifications,
    getUnreadNotifications,
  };
};