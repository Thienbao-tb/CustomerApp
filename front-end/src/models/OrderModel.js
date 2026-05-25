/**
 * OrderModel.js
 * Models cho quản lý đơn hàng (pending và synced)
 */

/**
 * Model cho OrderItem (sản phẩm trong đơn hàng chưa đồng bộ)
 */
export class PendingOrderItem {
  constructor(data = {}) {
    this.id = data.id || null;
    this.customer_order_id = data.customer_order_id || null;
    this.product_id = data.product_id || null;
    this.product_name = data.product_name || '';
    this.product_code = data.product_code || '';
    this.quantity = parseFloat(data.quantity) || 0;
    this.unit_price = parseFloat(data.unit_price) || 0;
    this.created_at = data.created_at || null;
  }

  // Tính subtotal
  get subtotal() {
    return this.quantity * this.unit_price;
  }

  // Format giá tiền
  get formattedPrice() {
    return new Intl.NumberFormat('vi-VN', {
      style: 'currency',
      currency: 'VND'
    }).format(this.unit_price);
  }

  get formattedSubtotal() {
    return new Intl.NumberFormat('vi-VN', {
      style: 'currency',
      currency: 'VND'
    }).format(this.subtotal);
  }

  // Convert to JSON
  toJSON() {
    return {
      id: this.id,
      customer_order_id: this.customer_order_id,
      product_id: this.product_id,
      product_name: this.product_name,
      product_code: this.product_code,
      quantity: this.quantity,
      unit_price: this.unit_price,
      created_at: this.created_at
    };
  }
}

/**
 * Model cho Đơn hàng chưa đồng bộ (Pending Order)
 */
export class PendingOrder {
  constructor(data = {}) {
    this.id = data.id || null;
    this.warehouse_id = data.warehouse_id || null;
    this.customer_id = data.customer_id || null;
    this.sales_user_id = data.sales_user_id || null;
    this.note = data.note || '';
    this.sync_status = data.sync_status || 'pending';
    this.sync_attempts = data.sync_attempts || 0;
    this.max_sync_attempts = data.max_sync_attempts || 5;
    this.erp_order_id = data.erp_order_id || null;
    this.erp_reference_no = data.erp_reference_no || null;
    this.erp_response = data.erp_response || null;
    this.erp_error = data.erp_error || null;
    this.created_at = data.created_at || null;
    this.updated_at = data.updated_at || null;
    this.scheduled_sync_at = data.scheduled_sync_at || null;
    this.last_sync_attempt_at = data.last_sync_attempt_at || null;
    this.synced_at = data.synced_at || null;
    
    // Parse items
    this.items = Array.isArray(data.items)
      ? data.items.map(item => new PendingOrderItem(item))
      : [];
  }

  // Tính tổng tiền đơn hàng
  get totalAmount() {
    return this.items.reduce((sum, item) => sum + item.subtotal, 0);
  }

  // Format tổng tiền
  get formattedTotalAmount() {
    return new Intl.NumberFormat('vi-VN', {
      style: 'currency',
      currency: 'VND'
    }).format(this.totalAmount);
  }

  // Số lượng items
  get itemsCount() {
    return this.items.length;
  }

  // Tổng số lượng sản phẩm
  get totalQuantity() {
    return this.items.reduce((sum, item) => sum + item.quantity, 0);
  }

  // Check trạng thái
  get isPending() {
    return this.sync_status === 'pending';
  }

  get isCompleted() {
    return this.sync_status === 'completed';
  }

  get isFailed() {
    return this.sync_status === 'failed';
  }

  // Kiểm tra có thể đồng bộ không (sau 10 phút)
  get canSync() {
    if (!this.created_at) return false;
    const createdTime = new Date(this.created_at);
    const now = new Date();
    const diffMinutes = Math.floor((now - createdTime) / (1000 * 60));
    return diffMinutes >= 10;
  }

  // Số phút từ khi tạo đơn
  get minutesSinceCreated() {
    if (!this.created_at) return 0;
    const createdTime = new Date(this.created_at);
    const now = new Date();
    return Math.floor((now - createdTime) / (1000 * 60));
  }

  // Thời gian còn lại để đồng bộ
  get minutesUntilSync() {
    const remaining = 10 - this.minutesSinceCreated;
    return remaining > 0 ? remaining : 0;
  }

  // Badge color theo trạng thái
  get statusColor() {
    switch (this.sync_status) {
      case 'pending':
        return '#FFA500'; // Orange
      case 'completed':
        return '#4CAF50'; // Green
      case 'failed':
        return '#F44336'; // Red
      default:
        return '#9E9E9E'; // Grey
    }
  }

  // Nhãn trạng thái
  get statusLabel() {
    switch (this.sync_status) {
      case 'pending':
        return 'Chờ đồng bộ';
      case 'completed':
        return 'Đã đồng bộ';
      case 'failed':
        return 'Đồng bộ thất bại';
      default:
        return 'Không xác định';
    }
  }

  // Format ngày tháng
  get formattedCreatedAt() {
    if (!this.created_at) return '';
    return new Date(this.created_at).toLocaleString('vi-VN');
  }

  // Convert to JSON
  toJSON() {
    return {
      id: this.id,
      warehouse_id: this.warehouse_id,
      customer_id: this.customer_id,
      sales_user_id: this.sales_user_id,
      note: this.note,
      sync_status: this.sync_status,
      sync_attempts: this.sync_attempts,
      max_sync_attempts: this.max_sync_attempts,
      erp_order_id: this.erp_order_id,
      erp_reference_no: this.erp_reference_no,
      created_at: this.created_at,
      updated_at: this.updated_at,
      scheduled_sync_at: this.scheduled_sync_at,
      items: this.items.map(item => item.toJSON()),
      totalAmount: this.totalAmount,
      itemsCount: this.itemsCount
    };
  }
}

/**
 * Model cho SyncedOrderItem (sản phẩm trong đơn hàng đã đồng bộ)
 */
export class SyncedOrderItem {
  constructor(data = {}) {
    this.id = data.id || null;
    this.erp_order_id = data.erp_order_id || null;
    this.product_id = data.product_id || null;
    this.product_code = data.product_code || '';
    this.product_name = data.product_name || '';
    this.product_type = data.product_type || 'standard';
    this.net_unit_price = parseFloat(data.net_unit_price) || 0;
    this.unit_price = parseFloat(data.unit_price) || 0;
    this.real_unit_price = parseFloat(data.real_unit_price) || 0;
    this.quantity = parseFloat(data.quantity) || 0;
    this.tax_rate_id = data.tax_rate_id || null;
    this.tax = data.tax || '0%';
    this.item_tax = parseFloat(data.item_tax) || 0;
    this.discount = data.discount || '0';
    this.item_discount = parseFloat(data.item_discount) || 0;
    this.subtotal = parseFloat(data.subtotal) || 0;
    this.product_unit_id = data.product_unit_id || null;
    this.product_unit_code = data.product_unit_code || '';
    this.unit_quantity = parseFloat(data.unit_quantity) || 0;
    this.gift_id = data.gift_id || 0;
    this.promotion_id = data.promotion_id || 0;
    this.promotion_product = data.promotion_product || false;
    this.batch_promotion_id = data.batch_promotion_id || 0;
    this.batch_promotion_code = data.batch_promotion_code || null;
    this.batch_promotion_name = data.batch_promotion_name || null;
    this.batch_promotion_tier = data.batch_promotion_tier || null;
    this.batch_promotion_percent = parseFloat(data.batch_promotion_percent) || 0;
    this.batch_promotion_amount = parseFloat(data.batch_promotion_amount) || 0;
    this.is_batch_gift = data.is_batch_gift || false;
    this.warehouse_id = data.warehouse_id || null;
    this.product_image = data.product_image || 'no_image.png';
  }

  // Kiểm tra có phải quà tặng không
  get isGift() {
    return this.gift_id > 0;
  }

  // Kiểm tra có khuyến mãi không
  get hasPromotion() {
    return this.promotion_product || this.batch_promotion_id > 0;
  }

  // Format các giá trị tiền tệ
  get formattedUnitPrice() {
    return new Intl.NumberFormat('vi-VN', {
      style: 'currency',
      currency: 'VND'
    }).format(this.unit_price);
  }

  get formattedSubtotal() {
    return new Intl.NumberFormat('vi-VN', {
      style: 'currency',
      currency: 'VND'
    }).format(this.subtotal);
  }

  get formattedDiscount() {
    return new Intl.NumberFormat('vi-VN', {
      style: 'currency',
      currency: 'VND'
    }).format(this.item_discount);
  }

  // Convert to JSON
  toJSON() {
    return {
      id: this.id,
      erp_order_id: this.erp_order_id,
      product_id: this.product_id,
      product_code: this.product_code,
      product_name: this.product_name,
      quantity: this.quantity,
      unit_price: this.unit_price,
      subtotal: this.subtotal,
      item_discount: this.item_discount,
      item_tax: this.item_tax,
      gift_id: this.gift_id,
      promotion_product: this.promotion_product
    };
  }
}

/**
 * Model cho PromotionGift (quà tặng khuyến mãi)
 */
export class PromotionGift {
  constructor(data = {}) {
    this.id = data.id || null;
    this.erp_order_promotion_id = data.erp_order_promotion_id || null;
    this.product_id = data.product_id || null;
    this.product_code = data.product_code || '';
    this.product_name = data.product_name || '';
    this.quantity = parseFloat(data.quantity) || 0;
    this.created_at = data.created_at || null;
  }

  toJSON() {
    return {
      id: this.id,
      product_id: this.product_id,
      product_code: this.product_code,
      product_name: this.product_name,
      quantity: this.quantity
    };
  }
}

/**
 * Model cho OrderPromotion (khuyến mãi đơn hàng)
 */
export class OrderPromotion {
  constructor(data = {}) {
    this.id = data.id || null;
    this.erp_order_id = data.erp_order_id || null;
    this.promotion_id = data.promotion_id || null;
    this.promotion_code = data.promotion_code || '';
    this.promotion_name = data.promotion_name || '';
    this.promotion_type = data.promotion_type || '';
    this.promotion_type_label = data.promotion_type_label || '';
    this.promotion_mode = data.promotion_mode || '';
    this.is_stackable = data.is_stackable || false;
    this.discount_percent = parseFloat(data.discount_percent) || 0;
    this.discount_amount = parseFloat(data.discount_amount) || 0;
    this.discount_total = parseFloat(data.discount_total) || 0;
    this.created_at = data.created_at || null;
    
    // Parse gifts
    this.gifts = Array.isArray(data.gifts)
      ? data.gifts.map(gift => new PromotionGift(gift))
      : [];
  }

  // Có quà tặng không
  get hasGifts() {
    return this.gifts.length > 0;
  }

  // Format discount
  get formattedDiscountTotal() {
    return new Intl.NumberFormat('vi-VN', {
      style: 'currency',
      currency: 'VND'
    }).format(this.discount_total);
  }

  // Label loại khuyến mãi
  get typeLabel() {
    return this.promotion_type_label || 'Khuyến mãi';
  }

  toJSON() {
    return {
      id: this.id,
      promotion_id: this.promotion_id,
      promotion_code: this.promotion_code,
      promotion_name: this.promotion_name,
      promotion_type: this.promotion_type,
      discount_total: this.discount_total,
      gifts: this.gifts.map(gift => gift.toJSON())
    };
  }
}

/**
 * Model cho Đơn hàng đã đồng bộ (Synced Order)
 */
export class SyncedOrder {
  constructor(data = {}) {
    this.id = data.id || null;
    this.customer_order_id = data.customer_order_id || null;
    this.date = data.date || null;
    this.reference_no = data.reference_no || '';
    this.customer_id = data.customer_id || null;
    this.customer_name = data.customer_name || '';
    this.customer_address = data.customer_address || '';
    this.customer_phone = data.customer_phone || '';
    this.customer_email = data.customer_email || '';
    this.sales_name = data.sales_name || '';
    this.sales_phone = data.sales_phone || '';
    this.dieu_phoi_name = data.dieu_phoi_name || null;
    this.biller_id = data.biller_id || null;
    this.biller_name = data.biller_name || '';
    this.warehouse_id = data.warehouse_id || null;
    this.warehouse_name = data.warehouse_name || '';
    this.warehouse_code = data.warehouse_code || '';
    this.note = data.note || null;
    this.staff_note = data.staff_note || null;
    this.total = parseFloat(data.total) || 0;
    this.product_discount = parseFloat(data.product_discount) || 0;
    this.order_discount = parseFloat(data.order_discount) || 0;
    this.total_discount = parseFloat(data.total_discount) || 0;
    this.product_tax = parseFloat(data.product_tax) || 0;
    this.order_tax = parseFloat(data.order_tax) || 0;
    this.total_tax = parseFloat(data.total_tax) || 0;
    this.shipping = parseFloat(data.shipping) || 0;
    this.grand_total = parseFloat(data.grand_total) || 0;
    this.paid = parseFloat(data.paid) || 0;
    this.sale_status = data.sale_status || '';
    this.delivery_status = data.delivery_status || null;
    this.delivery_status_text = data.delivery_status_text || '';
    this.payment_status = data.payment_status || '';
    this.total_items = data.total_items || 0;
    this.phieu_xuat_api_id = data.phieu_xuat_api_id || null;
    this.phieu_xuat_api_code = data.phieu_xuat_api_code || '';
    this.vat_no = data.vat_no || null;
    this.invoice_status = data.invoice_status || '';
    this.created_by = data.created_by || null;
    this.updated_by = data.updated_by || null;
    this.synced_at = data.synced_at || null;
    this.created_at = data.created_at || null;
    this.updated_at = data.updated_at || null;
    this.is_synced = data.is_synced || false;
    
    // Parse items
    this.items = Array.isArray(data.items)
      ? data.items.map(item => new SyncedOrderItem(item))
      : [];
    
    // Parse promotions
    this.promotions = Array.isArray(data.promotions)
      ? data.promotions.map(promo => new OrderPromotion(promo))
      : [];
  }

  // Tính số tiền còn nợ
  get balanceDue() {
    return this.grand_total - this.paid;
  }

  // Kiểm tra trạng thái thanh toán
  get isPaid() {
    return this.paid >= this.grand_total;
  }

  get isPartiallyPaid() {
    return this.paid > 0 && this.paid < this.grand_total;
  }

  get isUnpaid() {
    return this.paid === 0;
  }

  // Có khuyến mãi không
  get hasPromotions() {
    return this.promotions.length > 0;
  }

  // Tổng giảm giá từ khuyến mãi
  get totalPromotionDiscount() {
    return this.promotions.reduce((sum, promo) => sum + promo.discount_total, 0);
  }

  // Tổng số quà tặng
  get totalGifts() {
    return this.promotions.reduce((sum, promo) => sum + promo.gifts.length, 0);
  }

  // Format các giá trị tiền tệ
  get formattedTotal() {
    return new Intl.NumberFormat('vi-VN', {
      style: 'currency',
      currency: 'VND'
    }).format(this.total);
  }

  get formattedGrandTotal() {
    return new Intl.NumberFormat('vi-VN', {
      style: 'currency',
      currency: 'VND'
    }).format(this.grand_total);
  }

  get formattedDiscount() {
    return new Intl.NumberFormat('vi-VN', {
      style: 'currency',
      currency: 'VND'
    }).format(this.total_discount);
  }

  get formattedTax() {
    return new Intl.NumberFormat('vi-VN', {
      style: 'currency',
      currency: 'VND'
    }).format(this.total_tax);
  }

  get formattedPaid() {
    return new Intl.NumberFormat('vi-VN', {
      style: 'currency',
      currency: 'VND'
    }).format(this.paid);
  }

  get formattedBalanceDue() {
    return new Intl.NumberFormat('vi-VN', {
      style: 'currency',
      currency: 'VND'
    }).format(this.balanceDue);
  }

  // Format ngày tháng
  get formattedDate() {
    if (!this.date) return '';
    return new Date(this.date).toLocaleString('vi-VN');
  }

  get formattedSyncedAt() {
    if (!this.synced_at) return '';
    return new Date(this.synced_at).toLocaleString('vi-VN');
  }

  // Badge color theo trạng thái thanh toán
  get paymentStatusColor() {
    if (this.isPaid) return '#4CAF50'; // Green
    if (this.isPartiallyPaid) return '#FFA500'; // Orange
    return '#F44336'; // Red
  }

  get paymentStatusLabel() {
    if (this.isPaid) return 'Đã thanh toán';
    if (this.isPartiallyPaid) return 'Thanh toán một phần';
    return 'Chưa thanh toán';
  }

  // Convert to JSON
  toJSON() {
    return {
      id: this.id,
      customer_order_id: this.customer_order_id,
      reference_no: this.reference_no,
      customer_name: this.customer_name,
      warehouse_name: this.warehouse_name,
      total: this.total,
      grand_total: this.grand_total,
      total_discount: this.total_discount,
      total_tax: this.total_tax,
      paid: this.paid,
      balance_due: this.balanceDue,
      sale_status: this.sale_status,
      payment_status: this.payment_status,
      date: this.date,
      synced_at: this.synced_at,
      items: this.items.map(item => item.toJSON()),
      promotions: this.promotions.map(promo => promo.toJSON())
    };
  }
}

/**
 * Model cho Pagination
 */
export class Pagination {
  constructor(data = {}) {
    this.current_page = data.current_page || 1;
    this.total = data.total || 0;
    this.per_page = data.per_page || 15;
    this.last_page = data.last_page || 1;
    this.from = data.from || null;
    this.to = data.to || null;
  }

  get hasMore() {
    return this.current_page < this.last_page;
  }

  get hasPrevious() {
    return this.current_page > 1;
  }

  toJSON() {
    return {
      current_page: this.current_page,
      total: this.total,
      per_page: this.per_page,
      last_page: this.last_page,
      from: this.from,
      to: this.to
    };
  }
}