export class Customer {
  constructor(data = {}) {
    // IDs và mã
    this.id = data.id || 0;
    this.groupId = data.group_id || 0;
    this.groupName = data.group_name || '';
    this.customerGroupId = data.customer_group_id || null;
    this.customerGroupName = data.customer_group_name || null;
    this.customerCode = data.customer_code || '';
    
    // Thông tin cơ bản
    this.name = data.name || '';
    this.company = data.company || '';
    this.vatNo = data.vat_no || '';
    
    // Địa chỉ
    this.address = data.address || '';
    this.addressNew = data.address_new || null;
    this.city = data.city || '';
    this.cityId = data.city_id || null;
    this.cityIdNew = data.city_id_new || null;
    this.state = data.state || '';
    this.postalCode = data.postal_code || '';
    this.country = data.country || '';
    
    // Liên hệ
    this.phone = data.phone || '';
    this.email = data.email || '';
    this.contact = data.contact || null;
    
    // Custom fields
    this.cf1 = data.cf1 || '';
    this.cf2 = data.cf2 || '';
    this.cf3 = data.cf3 || '';
    this.cf4 = data.cf4 || '';
    this.cf5 = data.cf5 || '';
    this.cf6 = data.cf6 || '';
    
    // Thông tin thanh toán
    this.invoiceFooter = data.invoice_footer || null;
    this.paymentTerm = data.payment_term || 0;
    this.bankAccount = data.bank_account || null;
    
    // Logo và điểm thưởng
    this.logo = data.logo || '';
    this.awardPoints = data.award_points || 0;
    this.depositAmount = data.deposit_amount || null;
    
    // Nhóm giá
    this.priceGroupId = data.price_group_id || null;
    this.priceGroupName = data.price_group_name || null;
    
    // Số dư ban đầu
    this.nobandau = data.nobandau || 0;
    
    // IDs từ các hệ thống khác
    this.wooCustomerId = data.woo_customer_id || 0;
    this.santmdtCustomerId = data.santmdt_customer_id || 0;
    this.externalId = data.external_id || null;
    
    // Thông tin cá nhân
    this.gioitinh = data.gioitinh || 0;
    this.ngaysinh = data.ngaysinh || '';
    this.ghichu = data.ghichu || '';
    this.loaikhach = data.loaikhach || 0;
    this.facebook = data.facebook || '';
    
    // Import
    this.idimport = data.idimport || 0;
    
    // Thông tin VAT
    this.vatAddress = data.vat_address || null;
    this.nameBuyVat = data.name_buy_vat || null;
    
    // Kho hàng
    this.warehouseId = data.warehouse_id || null;
    this.isWarehouseTemp = data.is_warehouse_temp || 0;
    this.isDefaultWarehouse = data.is_default_warehouse || 0;
    
    // Thời gian
    this.created = data.created || '';
    this.userInit = data.user_init || null;
    this.updated = data.updated || null;
    
    // Danh sách nhân viên
    this.listNhanvien = data.list_nhanvien || null;
  }

  static fromJson(json) {
    return new Customer(json);
  }

  toJson() {
    return {
      id: this.id,
      group_id: this.groupId,
      group_name: this.groupName,
      customer_group_id: this.customerGroupId,
      customer_group_name: this.customerGroupName,
      customer_code: this.customerCode,
      name: this.name,
      company: this.company,
      vat_no: this.vatNo,
      address: this.address,
      address_new: this.addressNew,
      city: this.city,
      city_id: this.cityId,
      city_id_new: this.cityIdNew,
      state: this.state,
      postal_code: this.postalCode,
      country: this.country,
      phone: this.phone,
      email: this.email,
      contact: this.contact,
      cf1: this.cf1,
      cf2: this.cf2,
      cf3: this.cf3,
      cf4: this.cf4,
      cf5: this.cf5,
      cf6: this.cf6,
      invoice_footer: this.invoiceFooter,
      payment_term: this.paymentTerm,
      bank_account: this.bankAccount,
      logo: this.logo,
      award_points: this.awardPoints,
      deposit_amount: this.depositAmount,
      price_group_id: this.priceGroupId,
      price_group_name: this.priceGroupName,
      nobandau: this.nobandau,
      woo_customer_id: this.wooCustomerId,
      santmdt_customer_id: this.santmdtCustomerId,
      external_id: this.externalId,
      gioitinh: this.gioitinh,
      ngaysinh: this.ngaysinh,
      ghichu: this.ghichu,
      loaikhach: this.loaikhach,
      facebook: this.facebook,
      idimport: this.idimport,
      vat_address: this.vatAddress,
      name_buy_vat: this.nameBuyVat,
      warehouse_id: this.warehouseId,
      is_warehouse_temp: this.isWarehouseTemp,
      is_default_warehouse: this.isDefaultWarehouse,
      created: this.created,
      user_init: this.userInit,
      updated: this.updated,
      list_nhanvien: this.listNhanvien,
    };
  }

  // Helper methods để lấy thông tin quan trọng

  /**
   * Lấy địa chỉ đầy đủ (ưu tiên address_new)
   */
  getFullAddress() {
    const addr = this.addressNew || this.address || '';
    const city = this.city || '';
    return city ? `${addr}, ${city}` : addr;
  }

  /**
   * Lấy tên hiển thị (ưu tiên company)
   */
  getDisplayName() {
    return this.company || this.name || 'Chưa có tên';
  }

  /**
   * Kiểm tra có phải là kho hàng tạm không
   */
  isTemporaryWarehouse() {
    return this.isWarehouseTemp === 1;
  }

  /**
   * Kiểm tra có phải là kho mặc định không
   */
  isDefault() {
    return this.isDefaultWarehouse === 1;
  }

  /**
   * Format số dư ban đầu
   */
  getFormattedBalance() {
    return new Intl.NumberFormat('vi-VN', {
      style: 'currency',
      currency: 'VND'
    }).format(this.nobandau);
  }
}