import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, ActivityIndicator, Alert } from 'react-native';
import Icon from 'react-native-vector-icons/Ionicons';
import Colors from '../../../../style/Colors';
import { AuthService } from '../../../../services/authService';
import { API_CONFIG } from '../../../../constant/ApiConfig';
const InvoiceTab = () => {
  const [invoices, setInvoices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [expandedItems, setExpandedItems] = useState({});

  // Fetch data from API
  const fetchInvoices = async (isRefresh = false) => {
    try {
      if (isRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      // Get auth token
      const token = await AuthService.getAuthToken();
      
      if (!token) {
        Alert.alert('Lỗi', 'Vui lòng đăng nhập lại');
        return;
      }

      // Call API
      const response = await fetch(API_CONFIG.DEBT.INVOICE, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const result = await response.json();
      
      // Lấy array từ result.data theo cấu trúc API invoice
      const orderData = result.data || [];
      
      // Transform API data - flatten items: mỗi item là 1 card
      const transformedData = [];
      orderData.forEach((order) => {
        (order.items || []).forEach((item, itemIndex) => {
          transformedData.push({
            id: `${order.order_id}-${item.id || itemIndex}`,
            // Order info
            orderId: order.order_id,
            referenceNo: order.reference_no,
            orderDate: formatDate(order.order_date),
            orderGrandTotal: parseFloat(order.grand_total) || 0,
            orderPaid: parseFloat(order.paid) || 0,
            orderDebt: parseFloat(order.debt) || 0,
            paymentStatus: order.payment_status,
            warehouseId: order.warehouse_id,
            warehouseName: order.warehouse_name || 'Không có kho',
            warehouseCode: order.warehouse_code || 'N/A',
            // Item info
            itemId: item.id,
            productId: item.product_id,
            productCode: item.product_code,
            productName: item.product_name,
            productType: item.product_type,
            productUnitCode: item.product_unit_code,
            quantity: parseFloat(item.quantity) || 0,
            unitPrice: parseFloat(item.unit_price) || 0,
            netUnitPrice: parseFloat(item.net_unit_price) || 0,
            realUnitPrice: parseFloat(item.real_unit_price) || 0,
            discount: parseFloat(item.discount) || 0,
            itemDiscount: parseFloat(item.item_discount) || 0,
            tax: item.tax,
            itemTax: parseFloat(item.item_tax) || 0,
            subtotal: parseFloat(item.subtotal) || 0,
            productImage: item.product_image,
          });
        });
      });

      setInvoices(transformedData);
      console.log('✅ Fetched invoice items:', transformedData.length);
      
    } catch (error) {
      console.error('❌ Error fetching invoices:', error);
      Alert.alert('Lỗi', 'Không thể tải dữ liệu. Vui lòng thử lại.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  // Format date from YYYY-MM-DD HH:mm:ss to DD/MM/YYYY
  const formatDate = (dateString) => {
    const date = new Date(dateString);
    const day = String(date.getDate()).padStart(2, '0');
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const year = date.getFullYear();
    return `${day}/${month}/${year}`;
  };

  const formatCurrency = (amount) => {
    return Math.round(amount).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  };

  // Format tax từ "5.0000%" thành "5%"
  const formatTax = (taxString) => {
    if (!taxString) return '0%';
    const numericValue = parseFloat(taxString);
    return `${numericValue}%`;
  };

  const toggleExpand = (id) => {
    setExpandedItems(prev => ({
      ...prev,
      [id]: !prev[id]
    }));
  };

  // Get payment status info
  const getPaymentStatusInfo = (status) => {
    switch (status) {
      case 'paid':
      case 'dathanhtoan':
        return { text: 'Đã thanh toán', color: '#10B981', icon: 'checkmark-circle' };
      case 'chuathanhtoan':
        return { text: 'Chưa thanh toán', color: '#EF4444', icon: 'time' };
      case 'thanhtoanmotphan':
        return { text: 'Thanh toán một phần', color: '#F59E0B', icon: 'card' };
      default:
        return { text: 'Không xác định', color: '#6B7280', icon: 'help-circle' };
    }
  };

  // Calculate totals
  const totalItems = invoices.length;
  const totalQuantity = invoices.reduce((sum, item) => sum + item.quantity, 0);
  const totalAmount = invoices.reduce((sum, item) => sum + (item.quantity * item.unitPrice), 0);

  // Load data on mount
  useEffect(() => {
    fetchInvoices();
  }, []);

  const renderInvoiceItem = ({ item }) => {
    const isExpanded = expandedItems[item.id];
    const paymentInfo = getPaymentStatusInfo(item.paymentStatus);
    const isPaid = item.paymentStatus === 'paid' || item.paymentStatus === 'dathanhtoan';
    const isGift = item.unitPrice === 0; // Sản phẩm tặng nếu đơn giá = 0

    return (
      <TouchableOpacity 
        style={styles.invoiceCard}
        onPress={() => toggleExpand(item.id)}
        activeOpacity={0.7}
      >
        {/* Compact View - Hiển thị thông tin sản phẩm */}
        <View style={styles.compactView}>
          <View style={styles.leftSection}>
            <View style={styles.productRow}>
              <Icon name="cube" size={16} color={Colors.primary} />
              <Text style={styles.productName} numberOfLines={1}>
                {item.productName}
              </Text>
              {isGift && (
                <View style={styles.giftBadge}>
                  <Icon name="gift" size={10} color="#EF4444" />
                </View>
              )}
              
            </View>
            <View style={styles.dateRow}>
              <Icon name="receipt-outline" size={12} color="#9CA3AF" />
              <Text style={styles.orderIdText}>{item.referenceNo}</Text>
              <Text style={styles.dateText}> • {item.orderDate}</Text>
            </View>
          </View>
          
          <View style={styles.rightSection}>
            <View style={styles.quantityBadge}>
              <Text style={styles.quantityText}>x{Math.round(item.quantity)}</Text>
            </View>
            <Text style={[styles.totalAmount, item.unitPrice === 0 && styles.zeroAmount]}>
              {formatCurrency(item.quantity * item.unitPrice)}đ
            </Text>
          </View>

          <Icon 
            name={isExpanded ? "chevron-up" : "chevron-down"} 
            size={20} 
            color="#9CA3AF" 
            style={styles.expandIcon}
          />
        </View>

        {/* Expanded Details - Chi tiết sản phẩm và đơn hàng */}
        {isExpanded && (
          <View style={styles.expandedView}>
            <View style={styles.divider} />
            
            {/* Product Code */}
            {/* <View style={styles.detailRow}>
              <Icon name="barcode-outline" size={14} color="#6B7280" />
              <Text style={styles.detailLabel}>Mã SP:</Text>
              <Text style={styles.detailValue}>{item.productCode}</Text>
            </View> */}
            {/* Warehouse */}
            <View style={styles.detailRow}>
              <Icon name="location-outline" size={14} color="#6B7280" />
              <Text style={styles.detailLabel}>Kho:</Text>
              <Text style={styles.detailValue}>
                {item.warehouseName}
              </Text>
            </View>

            {/* Unit */}
            <View style={styles.detailRow}>
              <Icon name="layers-outline" size={14} color="#6B7280" />
              <Text style={styles.detailLabel}>Đơn vị:</Text>
              <Text style={styles.detailValue}>{item.productUnitCode}</Text>
            </View>

            {/* Unit Price */}
            <View style={styles.detailRow}>
              <Icon name="pricetag-outline" size={14} color="#6B7280" />
              <Text style={styles.detailLabel}>Đơn giá:</Text>
              <Text style={styles.detailValue}>
                {`${formatCurrency(item.unitPrice)}đ`}
              </Text>
            </View>

            {/* Quantity x Price */}
            <View style={styles.detailRow}>
              <Icon name="calculator-outline" size={14} color="#6B7280" />
              <Text style={styles.detailLabel}>Tính tiền:</Text>
              <Text style={styles.detailValue}>
                {Math.round(item.quantity)} x {formatCurrency(item.unitPrice)}đ
              </Text>
            </View>

            {/* Discount */}
            {/* {item.itemDiscount > 0 && (
              <View style={styles.detailRow}>
                <Icon name="trending-down-outline" size={14} color="#EF4444" />
                <Text style={styles.detailLabel}>Chiết khấu:</Text>
                <Text style={[styles.detailValue, styles.discountText]}>
                  -{formatCurrency(item.itemDiscount)}đ
                </Text>
              </View>
            )} */}

            {/* Tax */}
            <View style={styles.detailRow}>
              <Icon name="document-text-outline" size={14} color="#6B7280" />
              <Text style={styles.detailLabel}>Thuế:</Text>
              <Text style={styles.detailValue}>
                {formatTax(item.tax)} ({formatCurrency(item.itemTax)}đ)
              </Text>
            </View>

            

            {/* Subtotal */}
            <View style={styles.orderTotalRow}>
              <Text style={styles.orderTotalLabel}>Thành tiền:</Text>
              <Text style={[styles.orderTotalValue, isGift && { color: '#9CA3AF' }]}>
                {`${formatCurrency(item.quantity * item.unitPrice)}đ`}
              </Text>
            </View>
          </View>
        )}
      </TouchableOpacity>
    );
  };

  // Loading state
  if (loading) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color={Colors.primary} />
        <Text style={styles.loadingText}>Đang tải dữ liệu...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>

      {invoices.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Icon name="document-text-outline" size={64} color="#D1D5DB" />
          <Text style={styles.emptyText}>Chưa có dữ liệu hóa đơn</Text>
          <TouchableOpacity 
            style={styles.retryButton}
            onPress={() => fetchInvoices()}
          >
            <Text style={styles.retryButtonText}>Thử lại</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <>
          <FlatList
            data={invoices}
            renderItem={renderInvoiceItem}
            keyExtractor={(item) => item.id}
            contentContainerStyle={styles.listContent}
            showsVerticalScrollIndicator={false}
            refreshing={refreshing}
            onRefresh={() => fetchInvoices(true)}
          />

          {/* Summary Footer */}
          <View style={styles.summaryFooter}>
            <View style={styles.summaryContent}>
              <View style={styles.summaryIcon}>
                <Icon name="cube" size={24} color={Colors.primary} />
              </View>
              <View style={styles.summaryInfo}>
                
                <Text style={styles.summaryValue}>Tổng: {formatCurrency(totalAmount)}đ</Text>
              </View>
            </View>
          </View>
        </>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F3F4F6',
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F9FAFB',
  },
  loadingText: {
    marginTop: 12,
    fontSize: 14,
    color: '#6B7280',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 60,
  },
  emptyText: {
    marginTop: 16,
    fontSize: 15,
    color: '#6B7280',
    fontWeight: '500',
  },
  retryButton: {
    marginTop: 16,
    paddingHorizontal: 24,
    paddingVertical: 10,
    backgroundColor: Colors.primary,
    borderRadius: 8,
  },
  retryButtonText: {
    color: '#FFF',
    fontSize: 14,
    fontWeight: '600',
  },
  headerInfo: {
    flexDirection: 'row',
    backgroundColor: '#FFF',
    marginHorizontal: 12,
    marginTop: 12,
    marginBottom: 8,
    padding: 12,
    borderRadius: 10,
    justifyContent: 'space-around',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 2,
    borderWidth: 1,
    borderColor: '#F0F0F0',
  },
  headerItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  headerLabel: {
    fontSize: 13,
    color: '#6B7280',
    fontWeight: '500',
  },
  headerValue: {
    fontSize: 15,
    color: '#111827',
    fontWeight: '700',
  },
  refreshButton: {
    width: 36,
    height: 36,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F9FAFB',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  listContent: {
    padding: 12,
    paddingBottom: 100,
  },
  invoiceCard: {
    backgroundColor: '#FFF',
    borderRadius: 10,
    padding: 12,
    marginBottom: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 2,
    borderWidth: 1,
    borderColor: '#F0F0F0',
  },
  compactView: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  leftSection: {
    flex: 1,
    gap: 4,
  },
  productRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  productName: {
    flex: 1,
    fontSize: 14,
    fontWeight: '600',
    color: '#111827',
  },
  giftBadge: {
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: '#FEF2F2',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#FECACA',
  },
  statusBadge: {
    width: 22,
    height: 22,
    borderRadius: 11,
    justifyContent: 'center',
    alignItems: 'center',
  },
  productItemRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingLeft: 20,
    paddingVertical: 2,
  },
  productItemName: {
    flex: 1,
    fontSize: 11,
    color: '#374151',
  },
  productItemQty: {
    fontSize: 11,
    color: '#6B7280',
    fontWeight: '500',
  },
  dateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  dateText: {
    fontSize: 11,
    color: '#9CA3AF',
  },
  orderIdText: {
    fontSize: 11,
    color: '#6B7280',
    fontWeight: '600',
  },
  rightSection: {
    alignItems: 'flex-end',
    gap: 4,
  },
  quantityBadge: {
    backgroundColor: '#EFF6FF',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#DBEAFE',
  },
  quantityText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#2563EB',
  },
  totalAmount: {
    fontSize: 14,
    fontWeight: '700',
    color: '#111827',
  },
  zeroAmount: {
    color: '#9CA3AF',
  },
  expandIcon: {
    marginLeft: 4,
  },
  expandedView: {
    marginTop: 12,
    gap: 8,
  },
  divider: {
    height: 1,
    backgroundColor: '#F0F0F0',
    marginBottom: 4,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 6,
    paddingVertical: 2,
  },
  detailLabel: {
    fontSize: 12,
    color: '#6B7280',
    fontWeight: '500',
    width: 75,
  },
  detailValue: {
    flex: 1,
    fontSize: 12,
    color: '#374151',
    fontWeight: '500',
  },
  detailTotal: {
    fontWeight: '700',
    color: Colors.primary,
  },
  discountText: {
    color: '#EF4444',
  },
  orderTotalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#F9FAFB',
    padding: 10,
    borderRadius: 8,
    marginTop: 6,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  orderTotalLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: '#374151',
  },
  orderTotalValue: {
    fontSize: 15,
    fontWeight: '700',
    color: Colors.primary,
  },
  summaryFooter: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: '#FFF',
    padding: 16,
    borderTopWidth: 2,
    borderTopColor: Colors.primary,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 5,
  },
  summaryContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  summaryIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: Colors.primary + '15',
    justifyContent: 'center',
    alignItems: 'center',
  },
  summaryInfo: {
    flex: 1,
  },
  summaryLabel: {
    fontSize: 13,
    color: '#6B7280',
    fontWeight: '500',
    marginBottom: 2,
  },
  summaryValue: {
    fontSize: 20,
    fontWeight: '700',
    color: Colors.primary,
  },
});

export default InvoiceTab;