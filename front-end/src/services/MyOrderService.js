// services/MyOrderService.js
import { AuthService } from './authService';
import { API_CONFIG } from '../constant/ApiConfig';
import {
  PendingOrder,
  PendingOrderItem,
  SyncedOrder,
  SyncedOrderItem,
  OrderPromotion,
  PromotionGift,
  Pagination,
} from '../models/OrderModel';

export const MyOrderService = {
  /**
   * ============================================
   * HELPER METHODS
   * ============================================
   */

  /**
   * Lấy auth token từ AuthService
   */
  async getAuthToken() {
    const callId = `${Date.now()}-${Math.random().toString(36).substr(2, 5)}`;
    
    try {
      console.log('🔑 [MyOrderService] START getAuthToken', { callId });
      
      const token = await AuthService.getAuthToken();
      
      console.log('🔍 [MyOrderService] Token check:', {
        callId,
        hasToken: !!token,
        tokenType: typeof token,
        tokenLength: token?.length || 0,
        tokenPreview: token ? `${token.substring(0, 15)}...${token.substring(token.length - 5)}` : 'null',
        isString: typeof token === 'string',
        isEmpty: token === '' || token === null || token === undefined
      });
      
      if (!token) {
        console.error('❌ [MyOrderService] No token found', { callId });
        throw new Error('Chưa đăng nhập');
      }
      
      console.log('✅ [MyOrderService] Token retrieved successfully', { callId });
      return token;
      
    } catch (error) {
      console.error('❌ [MyOrderService] Error getting auth token:', {
        callId,
        errorName: error.name,
        errorMessage: error.message,
        errorStack: error.stack
      });
      throw error;
    }
  },

  /**
   * Handle API errors
   */
  handleApiError(error, context) {
    console.error(`❌ [MyOrderService] ${context}:`, {
      errorName: error.name,
      errorMessage: error.message,
      errorStack: error.stack,
      context,
      timestamp: new Date().toISOString()
    });
    
    // Network errors
    if (error.name === 'TypeError' && error.message.includes('Network request failed')) {
      console.error('🌐 [MyOrderService] Network request failed - possible causes:', {
        possibleCauses: [
          'No internet connection',
          'Server is down',
          'Request timeout',
          'CORS error',
          'SSL/TLS error'
        ]
      });
      throw new Error('Lỗi kết nối mạng. Vui lòng kiểm tra internet và thử lại');
    }

    if (error.message?.includes('Failed to fetch')) {
      console.error('🌐 [MyOrderService] Failed to fetch - network issue:', {
        possibleCauses: [
          'Internet connection lost',
          'DNS resolution failed',
          'Server unreachable',
          'Request blocked by firewall'
        ]
      });
      throw new Error('Không thể kết nối đến máy chủ. Vui lòng thử lại');
    }

    if (error.message === 'Chưa đăng nhập') {
      console.error('🔐 [MyOrderService] Authentication error - no token');
      throw new Error('Vui lòng đăng nhập lại');
    }
    
    if (error.message?.includes('401') || error.message?.includes('Unauthorized')) {
      console.error('🔐 [MyOrderService] Authentication error - token expired/invalid');
      throw new Error('Phiên đăng nhập hết hạn. Vui lòng đăng nhập lại');
    }
    
    if (error.message?.includes('Network')) {
      console.error('🌐 [MyOrderService] Generic network error');
      throw new Error('Lỗi kết nối mạng. Vui lòng kiểm tra internet');
    }

    if (error.message?.includes('timeout')) {
      console.error('⏱️ [MyOrderService] Request timeout');
      throw new Error('Yêu cầu quá lâu. Vui lòng thử lại');
    }

    if (error.message?.includes('500') || error.message?.includes('502') || error.message?.includes('503')) {
      console.error('🖥️ [MyOrderService] Server error');
      throw new Error('Máy chủ đang bận. Vui lòng thử lại sau');
    }
    
    console.error('❓ [MyOrderService] Unknown error type - throwing original error');
    throw error;
  },

  /**
   * ============================================
   * API 1: CUSTOMER ORDERS (Pending/Completed)
   * ============================================
   */

  /**
   * Lấy danh sách đơn hàng chưa đồng bộ
   * @param {string|string[]} syncStatus - 'pending', 'completed', 'failed' hoặc array ['pending', 'completed']
   * @param {number} page - Trang hiện tại (mặc định 1)
   * @param {number} perPage - Số item mỗi trang (mặc định 15)
   * @returns {Promise<{orders: PendingOrder[], pagination: Pagination}>}
   */
  async getCustomerOrders(syncStatus = ['pending', 'completed'], page = 1, perPage = 15) {
    const requestId = `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    
    try {
      console.log('🟢 [MyOrderService] START getCustomerOrders', {
        requestId,
        syncStatus,
        page,
        perPage,
        timestamp: new Date().toISOString(),
      });

      // 1. Lấy token
      console.log('🔑 [MyOrderService] Getting auth token...', { requestId });
      const token = await this.getAuthToken();
      console.log('✅ [MyOrderService] Token retrieved:', { 
        requestId,
        tokenLength: token?.length || 0,
        tokenPreview: token ? `${token.substring(0, 10)}...` : 'null'
      });

      // 2. Chuẩn bị query params
      const statusParam = Array.isArray(syncStatus) 
        ? syncStatus.join(',') 
        : syncStatus;
      
      const queryParams = new URLSearchParams({
        sync_status: statusParam,
        page: page.toString(),
        per_page: perPage.toString(),
      });

      // 3. Call API
      const url = `${API_CONFIG.ORDER.GET_CUSTOMER_ORDER}?${queryParams}`;
      console.log('📡 [MyOrderService] Preparing fetch request:', { 
        requestId,
        url,
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': token ? 'Bearer [PRESENT]' : '[MISSING]'
        }
      });

      console.log('⏳ [MyOrderService] Sending fetch request...', { requestId });
      const fetchStartTime = Date.now();
      
      const response = await fetch(url, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
      });

      const fetchDuration = Date.now() - fetchStartTime;
      console.log('📥 [MyOrderService] Fetch response received:', { 
        requestId,
        status: response.status,
        statusText: response.statusText,
        ok: response.ok,
        duration: `${fetchDuration}ms`,
        headers: {
          'content-type': response.headers.get('content-type'),
          'content-length': response.headers.get('content-length'),
        }
      });

      if (!response.ok) {
        console.error('❌ [MyOrderService] HTTP Error:', {
          requestId,
          status: response.status,
          statusText: response.statusText,
          url
        });
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      console.log('📄 [MyOrderService] Parsing JSON response...', { requestId });
      const jsonData = await response.json();
      
      console.log('✅ [MyOrderService] Customer orders fetched successfully:', {
        requestId,
        success: jsonData.success,
        totalOrders: jsonData.data?.orders?.length || 0,
        hasPagination: !!jsonData.data?.pagination,
        responseKeys: Object.keys(jsonData),
        dataKeys: jsonData.data ? Object.keys(jsonData.data) : []
      });

      // 4. Parse response
      console.log('🔄 [MyOrderService] Parsing response data...', { requestId });
      const result = this.parseCustomerOrdersResponse(jsonData);
      console.log('✅ [MyOrderService] END getCustomerOrders', { 
        requestId,
        ordersCount: result.orders.length,
        totalDuration: `${Date.now() - parseInt(requestId.split('-')[0])}ms`
      });
      
      return result;

    } catch (error) {
      console.error('❌ [MyOrderService] FAILED getCustomerOrders:', {
        requestId,
        errorName: error.name,
        errorMessage: error.message,
        errorStack: error.stack,
        syncStatus,
        page,
        perPage
      });
      this.handleApiError(error, 'getCustomerOrders');
    }
  },

  /**
   * Parse customer orders response thành models
   */
  parseCustomerOrdersResponse(jsonData) {
    try {
      if (!jsonData.success || !jsonData.data) {
        throw new Error(jsonData.message || 'Lỗi lấy dữ liệu đơn hàng');
      }

      const { orders = [], pagination = {} } = jsonData.data;

      // Parse orders
      const parsedOrders = orders.map(orderData => {
        // Parse items trước
        const items = (orderData.items || []).map(itemData => 
          new PendingOrderItem(itemData)
        );

        // Tạo order với items đã parse
        return new PendingOrder({
          ...orderData,
          items,
        });
      });

      // Parse pagination
      const parsedPagination = new Pagination(pagination);

      console.log('✅ [MyOrderService] Parsed customer orders:', {
        ordersCount: parsedOrders.length,
        currentPage: parsedPagination.current_page,
        total: parsedPagination.total,
      });

      return {
        orders: parsedOrders,
        pagination: parsedPagination,
      };

    } catch (error) {
      console.error('❌ [MyOrderService] Error parsing customer orders:', error);
      throw error;
    }
  },

  /**
   * ============================================
   * API 2: ERP ORDERS (Synced Orders)
   * ============================================
   */

  /**
   * Lấy danh sách đơn hàng đã đồng bộ từ ERP
   * @param {string|string[]} saleStatus - 'processing', 'delivering', 'success', 'failed' hoặc array
   * @param {number} page - Trang hiện tại (mặc định 1)
   * @param {number} perPage - Số item mỗi trang (mặc định 15)
   * @returns {Promise<{orders: SyncedOrder[], pagination: Pagination}>}
   */
  async getErpOrders(saleStatus = ['processing', 'delivering', 'success'], page = 1, perPage = 15) {
    const requestId = `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    
    try {
      console.log('🟢 [MyOrderService] START getErpOrders', {
        requestId,
        saleStatus,
        page,
        perPage,
        timestamp: new Date().toISOString(),
      });

      // 1. Lấy token
      console.log('🔑 [MyOrderService] Getting auth token...', { requestId });
      const token = await this.getAuthToken();
      console.log('✅ [MyOrderService] Token retrieved:', { 
        requestId,
        tokenLength: token?.length || 0,
        tokenPreview: token ? `${token.substring(0, 10)}...` : 'null'
      });

      // 2. Chuẩn bị query params
      const statusParam = Array.isArray(saleStatus) 
        ? saleStatus.join(',') 
        : saleStatus;
      
      const queryParams = new URLSearchParams({
        sale_status: statusParam,
        page: page.toString(),
        per_page: perPage.toString(),
      });

      // 3. Call API
      const url = `${API_CONFIG.ORDER.GET_ERP_ORDER}?${queryParams}`;
      console.log('📡 [MyOrderService] Preparing fetch request:', { 
        requestId,
        url,
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': token ? 'Bearer [PRESENT]' : '[MISSING]'
        }
      });

      console.log('⏳ [MyOrderService] Sending fetch request...', { requestId });
      const fetchStartTime = Date.now();
      
      const response = await fetch(url, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
      });

      const fetchDuration = Date.now() - fetchStartTime;
      console.log('📥 [MyOrderService] Fetch response received:', { 
        requestId,
        status: response.status,
        statusText: response.statusText,
        ok: response.ok,
        duration: `${fetchDuration}ms`,
        headers: {
          'content-type': response.headers.get('content-type'),
          'content-length': response.headers.get('content-length'),
        }
      });

      if (!response.ok) {
        console.error('❌ [MyOrderService] HTTP Error:', {
          requestId,
          status: response.status,
          statusText: response.statusText,
          url
        });
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      console.log('📄 [MyOrderService] Parsing JSON response...', { requestId });
      const jsonData = await response.json();
      
      console.log('✅ [MyOrderService] ERP orders fetched successfully:', {
        requestId,
        success: jsonData.success,
        totalOrders: jsonData.data?.items?.length || 0,
        hasPagination: !!jsonData.data?.pagination,
        responseKeys: Object.keys(jsonData),
        dataKeys: jsonData.data ? Object.keys(jsonData.data) : []
      });

      // 4. Parse response
      console.log('🔄 [MyOrderService] Parsing response data...', { requestId });
      const result = this.parseErpOrdersResponse(jsonData);
      console.log('✅ [MyOrderService] END getErpOrders', { 
        requestId,
        ordersCount: result.orders.length,
        totalDuration: `${Date.now() - parseInt(requestId.split('-')[0])}ms`
      });
      
      return result;

    } catch (error) {
      console.error('❌ [MyOrderService] FAILED getErpOrders:', {
        requestId,
        errorName: error.name,
        errorMessage: error.message,
        errorStack: error.stack,
        saleStatus,
        page,
        perPage
      });
      this.handleApiError(error, 'getErpOrders');
    }
  },

  /**
   * Parse ERP orders response thành models
   */
  parseErpOrdersResponse(jsonData) {
    try {
      if (!jsonData.success || !jsonData.data) {
        throw new Error(jsonData.message || 'Lỗi lấy dữ liệu đơn hàng ERP');
      }

      const { items = [], pagination = {} } = jsonData.data;

      // Parse orders
      const parsedOrders = items.map(orderData => {
        // Parse items
        const orderItems = (orderData.items || []).map(itemData => 
          new SyncedOrderItem(itemData)
        );

        // Parse promotions
        const promotions = (orderData.promotions || []).map(promoData => {
          // Parse gifts trong promotion
          const gifts = (promoData.gifts || []).map(giftData => 
            new PromotionGift(giftData)
          );

          return new OrderPromotion({
            ...promoData,
            gifts,
          });
        });

        // Tạo order với items và promotions đã parse
        return new SyncedOrder({
          ...orderData,
          items: orderItems,
          promotions,
        });
      });

      // Parse pagination
      const parsedPagination = new Pagination(pagination);

      console.log('✅ [MyOrderService] Parsed ERP orders:', {
        ordersCount: parsedOrders.length,
        currentPage: parsedPagination.current_page,
        total: parsedPagination.total,
      });

      return {
        orders: parsedOrders,
        pagination: parsedPagination,
      };

    } catch (error) {
      console.error('❌ [MyOrderService] Error parsing ERP orders:', error);
      throw error;
    }
  },

  /**
   * ============================================
   * UTILITY METHODS
   * ============================================
   */

  /**
   * Lấy chi tiết một đơn hàng pending theo ID
   */
  async getCustomerOrderById(orderId) {
    try {
      console.log('🟢 [MyOrderService] Fetching customer order by ID:', orderId);

      const token = await this.getAuthToken();
      const url = `${API_CONFIG.ORDERS.CUSTOMER_ORDERS}/${orderId}`;

      const response = await fetch(url, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      const jsonData = await response.json();
      
      if (!jsonData.success || !jsonData.data) {
        throw new Error(jsonData.message || 'Không tìm thấy đơn hàng');
      }

      // Parse items
      const items = (jsonData.data.items || []).map(itemData => 
        new PendingOrderItem(itemData)
      );

      // Return parsed order
      return new PendingOrder({
        ...jsonData.data,
        items,
      });

    } catch (error) {
      this.handleApiError(error, 'getCustomerOrderById');
    }
  },

  /**
   * Lấy chi tiết một đơn hàng ERP theo ID
   */
  async getErpOrderById(orderId) {
    try {
      console.log('🟢 [MyOrderService] Fetching ERP order by ID:', orderId);

      const token = await this.getAuthToken();
      const url = `${API_CONFIG.ORDERS.ERP_ORDERS}/${orderId}`;

      const response = await fetch(url, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      const jsonData = await response.json();
      
      if (!jsonData.success || !jsonData.data) {
        throw new Error(jsonData.message || 'Không tìm thấy đơn hàng');
      }

      const orderData = jsonData.data;

      // Parse items
      const items = (orderData.items || []).map(itemData => 
        new SyncedOrderItem(itemData)
      );

      // Parse promotions
      const promotions = (orderData.promotions || []).map(promoData => {
        const gifts = (promoData.gifts || []).map(giftData => 
          new PromotionGift(giftData)
        );
        return new OrderPromotion({
          ...promoData,
          gifts,
        });
      });

      // Return parsed order
      return new SyncedOrder({
        ...orderData,
        items,
        promotions,
      });

    } catch (error) {
      this.handleApiError(error, 'getErpOrderById');
    }
  },

  /**
   * Refresh orders (cả pending và synced)
   */
  async refreshAllOrders(page = 1, perPage = 15) {
    try {
      console.log('🟢 [MyOrderService] Refreshing all orders...');

      const [customerOrders, erpOrders] = await Promise.all([
        this.getCustomerOrders(['pending', 'completed', 'failed'], page, perPage),
        this.getErpOrders(['processing', 'delivering', 'success', 'failed'], page, perPage),
      ]);

      return {
        customerOrders,
        erpOrders,
      };
    } catch (error) {
      this.handleApiError(error, 'refreshAllOrders');
    }
  },
};