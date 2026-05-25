
// ─── Môi trường ───────────────────────────────────────────────
// Chỉnh thủ công: 'production' | 'development'
const ENV = 'production';
// ──────────────────────────────────────────────────────────────

const PROD_BASE_URL = 'https://kimdocpsapp.kimdopharma.com/api';
const DEV_BASE_URL = 'http://192.168.1.74:8000/api';

const BASE_URL = ENV === 'production' ? PROD_BASE_URL : DEV_BASE_URL;
const ERP_BASE_URL = 'https://erp.kimdopharma.com/api';
const ERP_BASE_URL_ASYNC = 'https://erp.kimdopharma.com/api_sync/';

const LOCAL_BASE_URL = BASE_URL;

export const PRODUCT_IMAGE_BASE_URL = 'https://erp.kimdopharma.com/assets/uploads/';
export const X_API_KEY = 'gszjgproqj4nivesvgs4564zjgproqjnivesv';



export const API_CONFIG = {
  BASE_URL,
  AUTH: {
    //Đăng nhập
    LOGIN: `${LOCAL_BASE_URL}/auth/login`,

    //Đăng ký
    REGISTER: `${LOCAL_BASE_URL}/auth/register`,

    //Đăng xuất
    LOGOUT: `${LOCAL_BASE_URL}/auth/logout`,

    //Lấy thông tin user hiện tại
    ME: `${LOCAL_BASE_URL}/auth/me`, 

    //Quên mật khẩu
    FORGOT_PASSWORD: `${LOCAL_BASE_URL}/forgot-password`,

    //Đổi mật khẩu
    CHANGE_PASSWORD: `${LOCAL_BASE_URL}/auth/change-password`,
  },
  FEEDBACK: {
    // Gửi phản hồi
    SUBMIT: `${LOCAL_BASE_URL}/feedback`,
  },
  PROMOTION: {
    // Lấy danh sách khuyến mãi
    LIST: `${BASE_URL}/promotions`,
  },
  PROMOTION_TEXT: {
    // Lấy danh sách khuyến mãi dạng text
    LIST: `${LOCAL_BASE_URL}/promotion-text`,
    // Lấy chi tiết khuyến mãi dạng text
    DETAIL: promotionId => `${LOCAL_BASE_URL}/promotion-text/${promotionId}`,
  },
  LOCATION: {
    PROVINCES: `${LOCAL_BASE_URL}/locations/provinces`,
    WARDS: provinceId =>
      `${LOCAL_BASE_URL}/locations/wards?parent_id=${provinceId}`,
  },

  PRODUCT: {
    // Lấy danh sách sản phẩm với tham số lọc
    LIST: (params = {}) => {
      const queryParams = new URLSearchParams();
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined && value !== null && value !== '') {
          queryParams.append(key, value);
        }
      });
      const queryString = queryParams.toString();
      return `${LOCAL_BASE_URL}/products${queryString ? `?${queryString}` : ''}`;
    },
  },
  CART: {
    // Lấy giỏ hàng hiện tại
    GET_CART: `${LOCAL_BASE_URL}/cart`,

    // Lấy số lượng items
    GET_COUNT: `${LOCAL_BASE_URL}/cart/count`,

    // Thêm sản phẩm
    ADD_ITEM: `${LOCAL_BASE_URL}/cart/items/add`, 

    // Cập nhật số lượng (cần itemId)
    UPDATE_ITEM: itemId => `${LOCAL_BASE_URL}/cart/items/${itemId}/update`, 

    // Cập nhật nhiều items
    UPDATE_ITEMS_BULK: `${LOCAL_BASE_URL}/cart/items/update-bulk`, 

    // Toggle selection của 1 item (cần itemId)
    TOGGLE_ITEM_SELECTION: itemId =>
      `${LOCAL_BASE_URL}/cart/items/${itemId}/toggle-select`, 

    // Toggle selection tất cả items
    TOGGLE_ALL_SELECTION: `${LOCAL_BASE_URL}/cart/items/toggle-select-all`, 

    // Xóa item (cần itemId)
    REMOVE_ITEM: itemId => `${LOCAL_BASE_URL}/cart/items/${itemId}/remove`,

    // Xóa nhiều items
    REMOVE_ITEMS_BULK: `${LOCAL_BASE_URL}/cart/items/remove-bulk`,

    // Xóa toàn bộ giỏ hàng
    CLEAR_CART: `${LOCAL_BASE_URL}/cart/clear`,

    // Merge guest cart khi login
    MERGE_CART: `${LOCAL_BASE_URL}/cart/merge`,

    // Validate giỏ hàng trước checkout
    VALIDATE_CART: `${LOCAL_BASE_URL}/cart/validate`,

    // Checkout
    CHECKOUT: `${LOCAL_BASE_URL}/cart/checkout`,

    // Lịch sử checkout
    CHECKOUT_HISTORY: `${LOCAL_BASE_URL}/cart/history`,
  },
  ORDER: {
    // Tạo đơn hàng mới
    CREATE: `${LOCAL_BASE_URL}/orders/create`,

    //Checkout giỏ hàng
    CHECKOUT: `${LOCAL_BASE_URL}/checkout`,

    //Lây danh sách đơn hàng customer + erp
    LIST: (tab, page = 1) => `${BASE_URL}/orders/unified-orders?tab=${tab}&page=${page}`,

    // Lấy chi tiết đơn hàng theo orderType và id
    DETAIL: (orderType, id) =>
      `${LOCAL_BASE_URL}/orders/detail?order_type=${orderType}&id=${id}`,

    // Hủy đơn hàng (draft)
    CANCEL: orderId => `${LOCAL_BASE_URL}/orders/${orderId}/cancel`,

    //Chỉnh sửa đơn hàng tạm
    UPDATE: customerOrderId => `${LOCAL_BASE_URL}/orders/${customerOrderId}`,
  },
  NOTIFICATION: {
    // Lấy danh sách thông báo (có phân trang)
    LIST: (params = {}) => {
      const queryParams = new URLSearchParams();
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined && value !== null && value !== '') {
          queryParams.append(key, value);
        }
      });
      const queryString = queryParams.toString();
      return `${LOCAL_BASE_URL}/notifications${
        queryString ? `?${queryString}` : ''
      }`;
    },

    // Lấy chi tiết một thông báo
    DETAIL: notificationId =>
      `${LOCAL_BASE_URL}/notifications/${notificationId}`,

    // Đếm số thông báo chưa đọc
    COUNT_UNREAD: `${LOCAL_BASE_URL}/notifications/unread/count`,

    // Lấy danh sách thông báo chưa đọc
    GET_UNREAD: `${LOCAL_BASE_URL}/notifications/unread/list`,

    // Lọc thông báo theo type
    FILTER_BY_TYPE: type => `${LOCAL_BASE_URL}/notifications/filter/${type}`,

    // Đánh dấu đã đọc một thông báo (POST thay vì PUT)
    MARK_AS_READ: notificationId =>
      `${LOCAL_BASE_URL}/notifications/${notificationId}/read`,

    // Đánh dấu đã đọc tất cả thông báo (POST)
    MARK_ALL_AS_READ: `${LOCAL_BASE_URL}/notifications/read/all`,

    // Xóa một thông báo (POST thay vì DELETE)
    DELETE: notificationId =>
      `${LOCAL_BASE_URL}/notifications/${notificationId}/delete`,

    // Xóa tất cả thông báo đã đọc (POST)
    DELETE_ALL_READ: `${LOCAL_BASE_URL}/notifications/delete/all-read`,

    // Tạo thông báo mới (dành cho admin)
    CREATE: `${LOCAL_BASE_URL}/notifications/create`,
  },
  NOTIFICATION_SETTINGS: {
    GET: `${LOCAL_BASE_URL}/notifications/settings`,
    UPDATE: `${LOCAL_BASE_URL}/notifications/settings`,
  },
  DEBT: {
    DASHBOARD: `${LOCAL_BASE_URL}/orders/customer-debt`,
    BYDAY: `${LOCAL_BASE_URL}/orders/orderbyday`,
    INVOICE: `${LOCAL_BASE_URL}/orders/invoice`,
    ORDER : `${LOCAL_BASE_URL}/orders`,
  },
  PURCHASE_HISTORY: {
    // Lấy danh sách đơn hàng theo trạng thái
    LIST: `${LOCAL_BASE_URL}/orders/orders-by-status`,
    
    // Lấy chi tiết đơn hàng ERP
    DETAIL: (orderId) => `${LOCAL_BASE_URL}/orders/erp-detail?id=${orderId}`,
  },
  HOME: {
    TOP_PRODUCTS: (customerId) =>  `${ERP_BASE_URL_ASYNC}api_customer_frequently_purchased?customer_id=${customerId}&limit=4`,
    NEW_ORDERS: `${LOCAL_BASE_URL}/orders/unified-orders?tab=all&per_page=3`,
  },
};
