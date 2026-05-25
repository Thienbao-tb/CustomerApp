// models/Notification.js

export class Notification {
  constructor(data = {}) {
    this.id = data.id || null;
    this.customerId = data.customer_id || null;
    this.isRead = data.is_read || 0;
    this.readAt = data.read_at || null;
    this.type = data.type || '';
    this.title = data.title || '';
    this.body = data.body || '';
    this.data = data.data || {};
    this.imageUrl = data.image_url || null;
    this.actionType = data.action_type || null;
    this.actionData = data.action_data || {};
    this.targetType = data.target_type || 'user';
    this.scheduledAt = data.scheduled_at || null;
    this.sentAt = data.sent_at || null;
    this.status = data.status || 'pending';
    this.createdBy = data.created_by || null;
    this.isDeleted = data.is_deleted || 0;
    this.deletedAt = data.deleted_at || null;
    this.createdAt = data.created_at || null;
    this.updatedAt = data.updated_at || null;
  }

  /**
   * Chuyển đổi từ API response sang model
   */
  static fromApiResponse(apiData) {
    return new Notification(apiData);
  }

  /**
   * Chuyển đổi từ array API responses sang array models
   */
  static fromApiResponseArray(apiDataArray) {
    return apiDataArray.map(item => Notification.fromApiResponse(item));
  }

  /**
   * Chuyển đổi model sang object để gửi API
   */
  toApiRequest() {
    return {
      customer_id: this.customerId,
      type: this.type,
      title: this.title,
      body: this.body,
      data: this.data,
      image_url: this.imageUrl,
      action_type: this.actionType,
      action_data: this.actionData,
      target_type: this.targetType,
      scheduled_at: this.scheduledAt,
    };
  }

  /**
   * ✅ Chuyển về plain object với snake_case keys (giống API response)
   */
  toJSON() {
    return {
      id: this.id,
      customer_id: this.customerId,
      is_read: this.isRead,
      read_at: this.readAt,
      type: this.type,
      title: this.title,
      body: this.body,
      data: this.data,
      image_url: this.imageUrl,
      action_type: this.actionType,
      action_data: this.actionData,
      target_type: this.targetType,
      scheduled_at: this.scheduledAt,
      sent_at: this.sentAt,
      status: this.status,
      created_by: this.createdBy,
      is_deleted: this.isDeleted,
      deleted_at: this.deletedAt,
      created_at: this.createdAt,
      updated_at: this.updatedAt,
    };
  }

  /**
   * Kiểm tra thông báo đã đọc chưa
   */
  isReadNotification() {
    return this.isRead === 1;
  }

  /**
   * Đánh dấu đã đọc
   */
  markAsRead() {
    this.isRead = 1;
    this.readAt = new Date().toISOString();
  }

  /**
   * Đánh dấu chưa đọc
   */
  markAsUnread() {
    this.isRead = 0;
    this.readAt = null;
  }

  /**
   * Lấy thời gian tương đối (vd: "2 giờ trước")
   */
  getRelativeTime() {
    if (!this.createdAt) return '';

    const now = new Date();
    const createdDate = new Date(this.createdAt);
    const diffInSeconds = Math.floor((now - createdDate) / 1000);

    if (diffInSeconds < 60) return 'Vừa xong';
    if (diffInSeconds < 3600) return `${Math.floor(diffInSeconds / 60)} phút trước`;
    if (diffInSeconds < 86400) return `${Math.floor(diffInSeconds / 3600)} giờ trước`;
    if (diffInSeconds < 604800) return `${Math.floor(diffInSeconds / 86400)} ngày trước`;
    
    return createdDate.toLocaleDateString('vi-VN');
  }

  /**
   * Lấy icon theo loại thông báo
   */
  getIconByType() {
    const iconMap = {
      order_confirmed: '✅',
      order_shipped: '🚚',
      order_delivered: '📦',
      order_cancelled: '❌',
      promotion: '🎉',
      system: '🔔',
      payment: '💳',
      default: '📢',
    };

    return iconMap[this.type] || iconMap.default;
  }

  /**
   * Lấy màu theo loại thông báo
   */
  getColorByType() {
    const colorMap = {
      order_confirmed: '#10b981',
      order_shipped: '#3b82f6',
      order_delivered: '#8b5cf6',
      order_cancelled: '#ef4444',
      promotion: '#f59e0b',
      system: '#6b7280',
      payment: '#06b6d4',
      default: '#6b7280',
    };

    return colorMap[this.type] || colorMap.default;
  }

  /**
   * Clone notification
   */
  clone() {
    return new Notification({ ...this.toJSON() });
  }
}

/**
 * Notification List Response Model
 * Model để quản lý response danh sách thông báo có phân trang
 */
export class NotificationListResponse {
  constructor(data = {}) {
    this.success = data.success || false;
    this.data = Notification.fromApiResponseArray(data.data || []);
    this.currentPage = data.current_page || 1;
    this.perPage = data.per_page || 20;
    this.total = data.total || 0;
    this.lastPage = data.last_page || 1;
  }

  /**
   * Kiểm tra có trang tiếp theo không
   */
  hasNextPage() {
    return this.currentPage < this.lastPage;
  }

  /**
   * Kiểm tra có trang trước không
   */
  hasPreviousPage() {
    return this.currentPage > 1;
  }

  /**
   * Lấy số thông báo chưa đọc
   */
  getUnreadCount() {
    return this.data.filter(notification => !notification.isReadNotification()).length;
  }

  /**
   * Lọc thông báo chưa đọc
   */
  getUnreadNotifications() {
    return this.data.filter(notification => !notification.isReadNotification());
  }

  /**
   * Lọc theo type
   */
  filterByType(type) {
    return this.data.filter(notification => notification.type === type);
  }

  /**
   * Sắp xếp theo thời gian mới nhất
   */
  sortByNewest() {
    return [...this.data].sort((a, b) => {
      return new Date(b.createdAt) - new Date(a.createdAt);
    });
  }
}

export default Notification;