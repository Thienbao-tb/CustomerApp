// front-end\src\models\ProductModel.js
export class Product {
  constructor(data) {
    this.id = data.id || null;
    this.code = data.code || '';
    this.name = data.name || '';
    this.unit = data.unit || '';
    this.cost = data.cost || null;
    this.price = data.price || '0.0000';
    this.alertQuantity = data.alert_quantity || '0.0000';
    this.image = data.image || 'no_image.png';
    this.categoryId = data.category_id || null;
    this.subcategoryId = data.subcategory_id || null;
    this.cf1 = data.cf1 || '';
    this.cf2 = data.cf2 || '';
    this.cf3 = data.cf3 || '';
    this.cf4 = data.cf4 || '';
    this.cf5 = data.cf5 || '';
    this.cf6 = data.cf6 || '';
    this.quantity = data.quantity || '0.0000';
    this.taxRate = data.tax_rate || null;
    this.trackQuantity = data.track_quantity || '1';
    this.details = data.details || '';
    this.warehouse = data.warehouse || null;
    this.barcodeSymbology = data.barcode_symbology || 'code128';
    this.file = data.file || null;
    this.productDetails = data.product_details || '';
    this.product_detail = data.product_detail || '';
    this.taxMethod = data.tax_method || '0';
    this.type = data.type || 'standard';
    
    // Supplier information
    this.supplier1 = data.supplier1 || null;
    this.supplier1price = data.supplier1price || null;
    this.supplier2 = data.supplier2 || null;
    this.supplier2price = data.supplier2price || null;
    this.supplier3 = data.supplier3 || null;
    this.supplier3price = data.supplier3price || null;
    this.supplier4 = data.supplier4 || null;
    this.supplier4price = data.supplier4price || null;
    this.supplier5 = data.supplier5 || null;
    this.supplier5price = data.supplier5price || null;
    
    // Supplier part numbers
    this.supplier1PartNo = data.supplier1_part_no || null;
    this.supplier2PartNo = data.supplier2_part_no || null;
    this.supplier3PartNo = data.supplier3_part_no || null;
    this.supplier4PartNo = data.supplier4_part_no || null;
    this.supplier5PartNo = data.supplier5_part_no || null;
    
    // Promotion
    this.promotion = data.promotion || null;
    this.promoPrice = data.promo_price || null;
    this.startDate = data.start_date || null;
    this.endDate = data.end_date || null;
    
    // Units
    this.saleUnit = data.sale_unit || '';
    this.purchaseUnit = data.purchase_unit || '';
    
    // Brand and other info
    this.brand = data.brand || null;
    this.giaSi = data.gia_si || null;
    this.xuatxu = data.xuatxu || null;
    this.baohanh = data.baohanh || null;
    this.groupId = data.group_id || null;
    
    // E-commerce
    this.idWoo = data.id_woo || '0';
    this.weight = data.weight || null;
    this.idWooAttr = data.id_woo_attr || '0';
    this.vitri = data.vitri || null;
    this.isActiveTmdt = data.is_active_tmdt || '0';
    this.tmdtProductId = data.tmdt_product_id || null;
    
    // System fields
    this.externalId = data.external_id || null;
    this.created = data.created || '';
    this.userInit = data.user_init || null;
    this.updated = data.updated || '';
    
    // Category info
    this.categoryName = data.category_name || '';
    this.categoryCode = data.category_code || '';
    
    // Brand info (NEW)
    this.brandName = data.brand_name || '';
    this.brandCode = data.brand_code || '';
    
    // Unit info (NEW)
    this.unitName = data.unit_name || '';
    this.unitCode = data.unit_code || '';
  }

  // Helper methods
  getDisplayName() {
    return `${this.code} - ${this.name}`;
  }

  getFormattedPrice() {
    return parseFloat(this.price).toLocaleString('vi-VN', {
      style: 'currency',
      currency: 'VND'
    });
  }

  isInStock() {
    return parseFloat(this.quantity) > 0;
  }

  getStockStatus() {
    const stockNum = parseFloat(this.quantity);
    const alertNum = parseFloat(this.alertQuantity);
    
    if (stockNum === 0) return 'Hết hàng';
    if (stockNum <= alertNum) return 'Sắp hết';
    return 'Còn hàng';
  }

  isLowStock() {
    return parseFloat(this.quantity) <= parseFloat(this.alertQuantity);
  }

  hasPromotion() {
    if (!this.promotion || this.promotion === '0') return false;
    
    const now = new Date();
    const start = this.startDate ? new Date(this.startDate) : null;
    const end = this.endDate ? new Date(this.endDate) : null;
    
    if (start && now < start) return false;
    if (end && now > end) return false;
    
    return true;
  }

  getActivePrice() {
    return this.hasPromotion() && this.promoPrice 
      ? this.promoPrice 
      : this.price;
  }

  getFormattedActivePrice() {
    return parseFloat(this.getActivePrice()).toLocaleString('vi-VN', {
      style: 'currency',
      currency: 'VND'
    });
  }
  
  // New helper methods for brand and unit info
  getBrandDisplay() {
    return this.brandName || this.brandCode || 'N/A';
  }
  
  getUnitDisplay() {
    return this.unitName || this.unitCode || 'N/A';
  }
}

export class ProductListResponse {
  constructor(data) {
    this.status = data.status || '';
    this.data = (data.data || []).map(item => new Product(item));
    this.pagination = data.pagination || {
      total_records: 0,
      total_pages: 0,
      current_page: 1,
      per_page: 5,
      offset: 0,
      has_next: false,
      has_prev: false
    };
  }

  getTotalRecords() {
    return this.pagination.total_records || 0;
  }

  getTotalPages() {
    return this.pagination.total_pages || 0;
  }

  getCurrentPage() {
    return this.pagination.current_page || 1;
  }

  hasNextPage() {
    return this.pagination.has_next || false;
  }

  hasPrevPage() {
    return this.pagination.has_prev || false;
  }
}