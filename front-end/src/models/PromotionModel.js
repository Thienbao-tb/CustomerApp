export class PromotionModel {
  constructor(data = {}) {
    this.id = data.id ?? null;
    this.name = data.name ?? '';
    this.code = data.code ?? '';

    this.type = new PromotionType(data.type);
    this.scope = new PromotionScope(data.scope);
    this.status = new PromotionStatus(data.status);

    this.date_range = new PromotionDateRange(data.date_range);

    this.mode = data.mode ?? ''; // 'group' | 'customer'
    this.warehouse_id = data.warehouse_id ?? null;
    this.warehouse_name = data.warehouse_name ?? '';

    this.note = data.note ?? '';
    this.content = data.content ?? '';
    this.image_path = data.image_path ?? null;

    this.is_stackable = data.is_stackable ?? false;

    this.display_settings = new PromotionDisplaySettings(
      data.display_settings
    );

    this.created_by = data.created_by ?? '';
    this.created_at = data.created_at ?? '';

    this.details = new PromotionDetails(data.details, this.type.value);
  }

  // Helper methods
  isProductPromotion() {
    return this.type.value === 'product';
  }

  isTotalPromotion() {
    return this.type.value === 'total';
  }

  isActive() {
    return this.status.isActive(); // Dùng method từ PromotionStatus
  }
}

/**
 * Type - Loại khuyến mãi
 */
export class PromotionType {
  constructor(data = {}) {
    this.value = data?.value ?? ''; // 'product' | 'total'
    this.label = data?.label ?? '';
  }

  isProduct() {
    return this.value === 'product';
  }

  isTotal() {
    return this.value === 'total';
  }
}

/**
 * Scope - Phạm vi áp dụng
 */
export class PromotionScope {
  constructor(data = {}) {
    this.type = data?.type ?? ''; // 'all' | 'group' | 'specific'
    this.label = data?.label ?? '';
    this.groups = data?.groups ?? []; // Array of group IDs
    this.customer_ids = data?.customer_ids ?? []; // Array of customer IDs
  }

  isForAllCustomers() {
    return this.type === 'all';
  }

  isForGroups() {
    return this.type === 'group';
  }

  isForSpecificCustomers() {
    return this.type === 'specific';
  }
}

/**
 * Status - Trạng thái
 */
export class PromotionStatus {
  constructor(data = {}) {
    this.value = data?.value ?? 0; // 1: active (đang áp dụng), 0: inactive (ngừng áp dụng)
    this.label = data?.label ?? '';
  }

  isActive() {
    return this.value === 1; // 1 = đang áp dụng
  }

  isInactive() {
    return this.value === 0; // 0 = ngừng áp dụng
  }
}

/**
 * Date range - Thời gian áp dụng
 */
export class PromotionDateRange {
  constructor(data = {}) {
    this.start = data?.start ?? null; // 'YYYY-MM-DD HH:mm:ss'
    this.end = data?.end ?? null; // 'YYYY-MM-DD HH:mm:ss'
  }

  isValid() {
    return this.start && this.end;
  }

  isCurrentlyActive() {
    if (!this.isValid()) return false;
    
    const now = new Date();
    const start = new Date(this.start);
    const end = new Date(this.end);
    
    return now >= start && now <= end;
  }
}

/**
 * Display settings - Cài đặt hiển thị
 */
export class PromotionDisplaySettings {
  constructor(data = {}) {
    this.show_in_internal_app = data?.show_in_internal_app ?? false;
    this.show_in_customer_app = data?.show_in_customer_app ?? false;
    this.show_in_customer_web = data?.show_in_customer_web ?? false;
  }
}

/**
 * Details - Chi tiết khuyến mãi
 */
export class PromotionDetails {
  constructor(data = {}, promotionType = '') {
    // Levels chứa các điều kiện khuyến mãi
    this.levels = Array.isArray(data?.levels)
      ? data.levels.map(item => new PromotionLevel(item, promotionType))
      : [];

    // Items chứa danh sách sản phẩm áp dụng khuyến mãi (chỉ có ở product promotion)
    this.items = Array.isArray(data?.items)
      ? data.items.map(item => new PromotionItem(item))
      : [];
  }

  getTotalLevels() {
    return this.levels.length;
  }

  getTotalItems() {
    return this.items.length;
  }
}

/**
 * Level - Điều kiện khuyến mãi
 */
export class PromotionLevel {
  constructor(data = {}, promotionType = '') {
    this.id = data.id ?? null;

    // Item chỉ có ở product promotion - xác định level này áp dụng cho sản phẩm nào
    this.item = promotionType === 'product' 
      ? new PromotionLevelItem(data.item)
      : null;

    // Condition - điều kiện để được khuyến mãi
    this.condition = new PromotionCondition(data.condition, promotionType);

    // Discount - giảm giá (có thể là % hoặc số tiền cố định)
    this.discount = promotionType === 'product'
      ? new PromotionDiscount(data.discount)
      : (data.discount ?? 0); // Với total promotion, discount là số %

    // Giá gốc và giá tùy chỉnh (chỉ có ở product promotion)
    this.original_price = data.original_price ?? null;
    this.custom_price = data.custom_price ?? null;

    // Gift settings
    this.gift_mode = data.gift_mode ?? 'none'; // 'none' | 'multiple' | 'choose_one'
    this.max_gift_times = data.max_gift_times ?? 0; // 0 = unlimited
    
    // Gifts - quà tặng kèm theo
    this.gifts = Array.isArray(data.gifts)
      ? data.gifts.map(item => new PromotionGift(item))
      : [];
  }

  hasGifts() {
    return this.gifts.length > 0;
  }

  isMultipleGiftMode() {
    return this.gift_mode === 'multiple';
  }

  isChooseOneGiftMode() {
    return this.gift_mode === 'choose_one';
  }

  hasNoGifts() {
    return this.gift_mode === 'none';
  }

  isUnlimitedGiftTimes() {
    return this.max_gift_times === 0;
  }
}

/**
 * Level Item - Sản phẩm áp dụng cho level (chỉ có ở product promotion)
 */
export class PromotionLevelItem {
  constructor(data = {}) {
    this.product_id = data?.product_id ?? null;
    this.product_name = data?.product_name ?? '';
    this.product_code = data?.product_code ?? null;
  }
}

/**
 * Condition - Điều kiện khuyến mãi
 */
export class PromotionCondition {
  constructor(data = {}, promotionType = '') {
    if (promotionType === 'product') {
      // Product promotion: điều kiện về số lượng
      this.quantity = data?.quantity ?? null;
      this.operator = data?.operator ?? null; // '>=', '>', '=', 'none'
    } else if (promotionType === 'total') {
      // Total promotion: điều kiện về tổng tiền hóa đơn
      this.min_total = data?.min_total ?? null;
      this.max_total = data?.max_total ?? null; // 0 = no max limit
    }
  }

  // Helper method để hiển thị điều kiện dạng text
  getConditionText(promotionType = '') {
    if (promotionType === 'product') {
      if (this.operator === 'none') {
        return 'Không có điều kiện số lượng';
      }
      return `Số lượng ${this.operator} ${this.quantity}`;
    } else if (promotionType === 'total') {
      const minText = this.min_total ? `≥ ${this.formatMoney(this.min_total)}` : '';
      const maxText = this.max_total > 0 ? ` và ≤ ${this.formatMoney(this.max_total)}` : '';
      return `Tổng hóa đơn ${minText}${maxText}`;
    }
    return '';
  }

  formatMoney(amount) {
    return new Intl.NumberFormat('vi-VN', {
      style: 'currency',
      currency: 'VND'
    }).format(amount);
  }
}

/**
 * Discount - Giảm giá (chỉ có ở product promotion)
 */
export class PromotionDiscount {
  constructor(data = {}) {
    this.percent = data?.percent ?? 0; // % giảm giá
    this.amount = data?.amount ?? 0; // Số tiền giảm cố định
  }

  hasPercentDiscount() {
    return this.percent > 0;
  }

  hasAmountDiscount() {
    return this.amount > 0;
  }

  getDiscountText() {
    if (this.hasPercentDiscount() && this.hasAmountDiscount()) {
      return `Giảm ${this.percent}% + ${this.formatMoney(this.amount)}`;
    } else if (this.hasPercentDiscount()) {
      return `Giảm ${this.percent}%`;
    } else if (this.hasAmountDiscount()) {
      return `Giảm ${this.formatMoney(this.amount)}`;
    }
    return 'Không giảm giá';
  }

  formatMoney(amount) {
    return new Intl.NumberFormat('vi-VN', {
      style: 'currency',
      currency: 'VND'
    }).format(amount);
  }
}

/**
 * Gift - Quà tặng
 */
export class PromotionGift {
  constructor(data = {}) {
    this.id = data.id ?? null;
    this.name = data.name ?? '';
    this.product_id = data.product_id ?? null;
    this.product_code = data.product_code ?? null;
    this.product_name = data.product_name ?? '';
    this.quantity = data.quantity ?? 1;
    this.price = data.price ?? 0; // Giá bán của quà (thường là 0 - miễn phí)
    this.is_choice = data.is_choice ?? false; // true nếu là lựa chọn trong choose_one mode
    this.type = data.type ?? ''; // 'product' | 'total'
  }

  isFree() {
    return this.price === 0;
  }

  isChoice() {
    return this.is_choice === true;
  }
}

/**
 * Item - Sản phẩm áp dụng khuyến mãi (trong details.items)
 */
export class PromotionItem {
  constructor(data = {}) {
    this.product_id = data.product_id ?? null;
    this.product_name = data.product_name ?? '';
    this.product_code = data.product_code ?? null;
    this.current_price = data.current_price ?? null;
  }
}

// Export utility functions
export const PromotionUtils = {
  /**
   * Kiểm tra xem khách hàng có được áp dụng khuyến mãi không
   */
  isCustomerEligible(promotion, customerId, customerGroups = []) {
    if (promotion.scope.isForAllCustomers()) {
      return true;
    }
    
    if (promotion.scope.isForSpecificCustomers()) {
      return promotion.scope.customer_ids.includes(customerId);
    }
    
    if (promotion.scope.isForGroups()) {
      return customerGroups.some(groupId => 
        promotion.scope.groups.includes(groupId)
      );
    }
    
    return false;
  },

  /**
   * Tìm level phù hợp với số lượng/tổng tiền
   */
  findMatchingLevel(promotion, value) {
    if (promotion.isProductPromotion()) {
      // Tìm level có điều kiện số lượng phù hợp (từ cao xuống thấp)
      return promotion.details.levels
        .filter(level => {
          if (level.condition.operator === 'none') return true;
          if (level.condition.operator === '>=') return value >= level.condition.quantity;
          if (level.condition.operator === '>') return value > level.condition.quantity;
          if (level.condition.operator === '=') return value === level.condition.quantity;
          return false;
        })
        .sort((a, b) => (b.condition.quantity || 0) - (a.condition.quantity || 0))[0];
    } else if (promotion.isTotalPromotion()) {
      // Tìm level có tổng tiền phù hợp
      return promotion.details.levels.find(level => {
        const min = level.condition.min_total || 0;
        const max = level.condition.max_total || Infinity;
        return value >= min && (max === 0 || value <= max);
      });
    }
    
    return null;
  }
};