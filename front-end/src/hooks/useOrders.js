/**
 * useOrders.js
 * Custom Hook để quản lý trạng thái đơn hàng
 */

import { useState, useEffect, useCallback, useRef } from 'react';
import { Alert } from 'react-native';
import { OrderService } from '../services/OrderService';

/**
 * Custom Hook để quản lý danh sách đơn hàng Pending
 */
export const usePendingOrders = (initialStatus = 'pending') => {
  const [orders, setOrders] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [error, setError] = useState(null);

  // Load đơn hàng
  const loadOrders = useCallback(async (page = 1, status = initialStatus, isRefresh = false) => {
    try {
      if (isRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }
      setError(null);

      console.log('🔄 [usePendingOrders] Loading orders...', { page, status });

      const result = await OrderService.getPendingOrders({
        status,
        page,
        per_page: 15,
      });

      if (result.success) {
        if (isRefresh || page === 1) {
          setOrders(result.orders);
        } else {
          // Load more - append
          setOrders(prev => [...prev, ...result.orders]);
        }
        setPagination(result.pagination);
        setCurrentPage(page);

        console.log('✅ [usePendingOrders] Loaded successfully:', {
          ordersCount: result.orders.length,
          totalOrders: result.pagination.total,
        });
      } else {
        setError(result.error);
        Alert.alert('Lỗi', result.error);
      }
    } catch (err) {
      console.error('❌ [usePendingOrders] Error:', err);
      setError(err.message || 'Đã có lỗi xảy ra');
      Alert.alert('Lỗi', 'Đã có lỗi xảy ra khi tải đơn hàng');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [initialStatus]);

  // Refresh
  const refresh = useCallback((status = initialStatus) => {
    loadOrders(1, status, true);
  }, [loadOrders, initialStatus]);

  // Load more
  const loadMore = useCallback((status = initialStatus) => {
    if (pagination && pagination.hasMore && !loading) {
      loadOrders(currentPage + 1, status, false);
    }
  }, [pagination, loading, currentPage, loadOrders, initialStatus]);

  // Delete order
  const deleteOrder = useCallback(async (orderId) => {
    try {
      console.log('🗑️ [usePendingOrders] Deleting order:', orderId);

      const result = await OrderService.deleteOrder(orderId);

      if (result.success) {
        // Remove from local state
        setOrders(prev => prev.filter(order => order.id !== orderId));
        
        // Update pagination count
        if (pagination) {
          setPagination(prev => ({
            ...prev,
            total: prev.total - 1,
          }));
        }

        console.log('✅ [usePendingOrders] Deleted successfully');
        return { success: true };
      } else {
        Alert.alert('Lỗi', result.error);
        return { success: false, error: result.error };
      }
    } catch (err) {
      console.error('❌ [usePendingOrders] Delete error:', err);
      Alert.alert('Lỗi', 'Đã có lỗi xảy ra khi xóa đơn hàng');
      return { success: false, error: err.message };
    }
  }, [pagination]);

  // Sync order
  const syncOrder = useCallback(async (orderId) => {
    try {
      console.log('🔄 [usePendingOrders] Syncing order:', orderId);

      const result = await OrderService.syncOrder(orderId);

      if (result.success) {
        // Update order status in local state
        setOrders(prev =>
          prev.map(order =>
            order.id === orderId
              ? { ...order, sync_status: 'completed', synced_at: new Date().toISOString() }
              : order
          )
        );

        console.log('✅ [usePendingOrders] Synced successfully');
        return { success: true };
      } else {
        Alert.alert('Lỗi', result.error);
        return { success: false, error: result.error };
      }
    } catch (err) {
      console.error('❌ [usePendingOrders] Sync error:', err);
      Alert.alert('Lỗi', 'Đã có lỗi xảy ra khi đồng bộ đơn hàng');
      return { success: false, error: err.message };
    }
  }, []);

  // Update order in local state (sau khi edit)
  const updateOrderInState = useCallback((orderId, updatedData) => {
    setOrders(prev =>
      prev.map(order =>
        order.id === orderId ? { ...order, ...updatedData } : order
      )
    );
  }, []);

  // Initial load
  useEffect(() => {
    loadOrders(1, initialStatus);
  }, [initialStatus]); // Chỉ load lại khi initialStatus thay đổi

  return {
    orders,
    pagination,
    loading,
    refreshing,
    error,
    loadOrders,
    refresh,
    loadMore,
    deleteOrder,
    syncOrder,
    updateOrderInState,
  };
};

/**
 * Custom Hook để quản lý danh sách đơn hàng Synced
 */
export const useSyncedOrders = () => {
  const [orders, setOrders] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [error, setError] = useState(null);

  // Load đơn hàng
  const loadOrders = useCallback(async (page = 1, isRefresh = false) => {
    try {
      if (isRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }
      setError(null);

      console.log('🔄 [useSyncedOrders] Loading orders...', { page });

      const result = await OrderService.getSyncedOrders({
        page,
        per_page: 15,
      });

      if (result.success) {
        if (isRefresh || page === 1) {
          setOrders(result.orders);
        } else {
          setOrders(prev => [...prev, ...result.orders]);
        }
        setPagination(result.pagination);
        setCurrentPage(page);

        console.log('✅ [useSyncedOrders] Loaded successfully:', {
          ordersCount: result.orders.length,
          totalOrders: result.pagination.total,
        });
      } else {
        setError(result.error);
        Alert.alert('Lỗi', result.error);
      }
    } catch (err) {
      console.error('❌ [useSyncedOrders] Error:', err);
      setError(err.message || 'Đã có lỗi xảy ra');
      Alert.alert('Lỗi', 'Đã có lỗi xảy ra khi tải đơn hàng');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  // Refresh
  const refresh = useCallback(() => {
    loadOrders(1, true);
  }, [loadOrders]);

  // Load more
  const loadMore = useCallback(() => {
    if (pagination && pagination.hasMore && !loading) {
      loadOrders(currentPage + 1, false);
    }
  }, [pagination, loading, currentPage, loadOrders]);

  // Initial load
  useEffect(() => {
    loadOrders(1);
  }, [loadOrders]);

  return {
    orders,
    pagination,
    loading,
    refreshing,
    error,
    loadOrders,
    refresh,
    loadMore,
  };
};

/**
 * Custom Hook để quản lý chi tiết đơn hàng Pending
 */
export const usePendingOrderDetail = (orderId) => {
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [timeRemaining, setTimeRemaining] = useState(0);

  // Load chi tiết đơn hàng
  const loadOrderDetail = useCallback(async () => {
    if (!orderId) return;

    try {
      setLoading(true);
      setError(null);

      console.log('🔄 [usePendingOrderDetail] Loading detail:', orderId);

      const result = await OrderService.getPendingOrderDetail(orderId);

      if (result.success) {
        setOrder(result.order);
        console.log('✅ [usePendingOrderDetail] Loaded successfully');
      } else {
        setError(result.error);
        Alert.alert('Lỗi', result.error);
      }
    } catch (err) {
      console.error('❌ [usePendingOrderDetail] Error:', err);
      setError(err.message || 'Đã có lỗi xảy ra');
      Alert.alert('Lỗi', 'Đã có lỗi xảy ra khi tải chi tiết đơn hàng');
    } finally {
      setLoading(false);
    }
  }, [orderId]);

  // Update thời gian còn lại
  useEffect(() => {
    if (!order || !order.isPending) return;

    const updateTimer = () => {
      const remaining = order.minutesUntilSync;
      setTimeRemaining(remaining);
    };

    updateTimer();
    const interval = setInterval(updateTimer, 60000); // Update mỗi phút

    return () => clearInterval(interval);
  }, [order]);

  // Reload sau khi update
  const reload = useCallback(() => {
    loadOrderDetail();
  }, [loadOrderDetail]);

  // Initial load
  useEffect(() => {
    loadOrderDetail();
  }, [loadOrderDetail]);

  return {
    order,
    loading,
    error,
    timeRemaining,
    reload,
  };
};

/**
 * Custom Hook để quản lý chi tiết đơn hàng Synced
 */
export const useSyncedOrderDetail = (orderId) => {
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // Load chi tiết đơn hàng
  const loadOrderDetail = useCallback(async () => {
    if (!orderId) return;

    try {
      setLoading(true);
      setError(null);

      console.log('🔄 [useSyncedOrderDetail] Loading detail:', orderId);

      const result = await OrderService.getSyncedOrderDetail(orderId);

      if (result.success) {
        setOrder(result.order);
        console.log('✅ [useSyncedOrderDetail] Loaded successfully');
      } else {
        setError(result.error);
        Alert.alert('Lỗi', result.error);
      }
    } catch (err) {
      console.error('❌ [useSyncedOrderDetail] Error:', err);
      setError(err.message || 'Đã có lỗi xảy ra');
      Alert.alert('Lỗi', 'Đã có lỗi xảy ra khi tải chi tiết đơn hàng');
    } finally {
      setLoading(false);
    }
  }, [orderId]);

  // Reload
  const reload = useCallback(() => {
    loadOrderDetail();
  }, [loadOrderDetail]);

  // Initial load
  useEffect(() => {
    loadOrderDetail();
  }, [loadOrderDetail]);

  return {
    order,
    loading,
    error,
    reload,
  };
};

/**
 * Custom Hook để quản lý tất cả đơn hàng (mixed)
 * Dùng cho tab "Tất cả"
 */
export const useAllOrders = () => {
  const [orders, setOrders] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [error, setError] = useState(null);

  // Load tất cả đơn hàng
  const loadOrders = useCallback(async (page = 1, isRefresh = false) => {
    try {
      if (isRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }
      setError(null);

      console.log('🔄 [useAllOrders] Loading all orders...', { page });

      // Không filter status - lấy tất cả
      const result = await OrderService.getAllOrders({
        page,
        per_page: 15,
      });

      if (result.success) {
        if (isRefresh || page === 1) {
          setOrders(result.orders);
        } else {
          setOrders(prev => [...prev, ...result.orders]);
        }
        setPagination(result.pagination);
        setCurrentPage(page);

        console.log('✅ [useAllOrders] Loaded successfully:', {
          ordersCount: result.orders.length,
          totalOrders: result.pagination.total,
        });
      } else {
        setError(result.error);
        Alert.alert('Lỗi', result.error);
      }
    } catch (err) {
      console.error('❌ [useAllOrders] Error:', err);
      setError(err.message || 'Đã có lỗi xảy ra');
      Alert.alert('Lỗi', 'Đã có lỗi xảy ra khi tải đơn hàng');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  // Refresh
  const refresh = useCallback(() => {
    loadOrders(1, true);
  }, [loadOrders]);

  // Load more
  const loadMore = useCallback(() => {
    if (pagination && pagination.hasMore && !loading) {
      loadOrders(currentPage + 1, false);
    }
  }, [pagination, loading, currentPage, loadOrders]);

  // Initial load
  useEffect(() => {
    loadOrders(1);
  }, [loadOrders]);

  return {
    orders,
    pagination,
    loading,
    refreshing,
    error,
    loadOrders,
    refresh,
    loadMore,
  };
};

/**
 * Helper hook để format trạng thái đơn hàng
 */
export const useOrderStatusConfig = () => {
  const getStatusConfig = useCallback((status) => {
    const configs = {
      pending: {
        label: 'Đơn tạm',
        color: '#8B5CF6',
        bgColor: '#F5F3FF',
        icon: 'document-text-outline',
      },
      completed: {
        label: 'Đã đồng bộ',
        color: '#10B981',
        bgColor: '#D1FAE5',
        icon: 'checkmark-circle-outline',
      },
      failed: {
        label: 'Thất bại',
        color: '#EF4444',
        bgColor: '#FEE2E2',
        icon: 'close-circle-outline',
      },
    };
    return configs[status] || configs.pending;
  }, []);

  return { getStatusConfig };
};