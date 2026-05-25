import React from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  StatusBar,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Icon from 'react-native-vector-icons/Ionicons';
import Colors from '../../../../style/Colors';

const DailyScreen = ({ route, navigation }) => {
  const { invoice } = route.params || {};

  console.log(
    '📱 DailyDetailScreen received invoice:',
    JSON.stringify(invoice, null, 2),
  );
  console.log('📱 route.params:', JSON.stringify(route.params, null, 2));

  // Handle case when invoice is undefined
  if (!invoice) {
    console.warn('⚠️ Invoice is undefined!');
    return (
      <SafeAreaView style={styles.container}>
        <StatusBar barStyle="light-content" backgroundColor={Colors.primary} />
        <View style={styles.headerWrapper}>
          <TouchableOpacity
            style={styles.headerIconButton}
            onPress={() => navigation.goBack()}
          >
            <Icon name="chevron-back" size={22} color="#FFF" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Chi tiết</Text>
          <View style={styles.headerIconButton} />
        </View>
        <View
          style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}
        >
          <Icon name="alert-circle-outline" size={64} color="#D1D5DB" />
          <Text style={{ marginTop: 16, fontSize: 15, color: '#6B7280' }}>
            Không có dữ liệu
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  // Lấy danh sách sản phẩm từ invoice.items
  const products = invoice.items || [];

  const formatCurrency = amount => {
    // Convert string to number if needed
    const numAmount = typeof amount === 'string' ? parseFloat(amount) : amount;
    return Math.round(numAmount || 0)
      .toString()
      .replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor={Colors.primary} />

      {/* HEADER */}
      <View style={styles.headerWrapper}>
        <TouchableOpacity
          style={styles.headerIconButton}
          onPress={() => navigation.goBack()}
        >
          <Icon name="chevron-back" size={22} color="#FFF" />
        </TouchableOpacity>

        <Text style={styles.headerTitle}>Chi tiết ngày {invoice.date}</Text>

        <View style={styles.headerIconButton} />
      </View>

      <ScrollView
        style={styles.scrollView}
        showsVerticalScrollIndicator={false}
      >
        {/* Invoice Info Card */}
        <View style={styles.infoCard}>
          <View style={styles.infoHeader}>
            <View style={styles.dateIconWrapper}>
              <Icon name="calendar" size={20} color={Colors.primary} />
            </View>
            <View style={styles.infoHeaderText}>
              <Text style={styles.dateText}>{invoice.date}</Text>
              <Text style={styles.dateLabel}>Ngày giao dịch</Text>
            </View>
          </View>

          <View style={styles.warehouseRow}>
            <Icon name="location" size={16} color="#6B7280" />
            <Text style={styles.warehouseText}>
              {invoice.warehouse}
              {invoice.warehouseCode ? ` (${invoice.warehouseCode})` : ''}
            </Text>
          </View>

          <View style={styles.productSummary}>
            <View style={styles.productBadge}>
              <Icon name="cube-outline" size={14} color={Colors.primary} />
              <Text style={styles.productBadgeText}>
                {products.length} sản phẩm
              </Text>
            </View>
          </View>
        </View>

        {/* Product List Section */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Icon name="list-outline" size={20} color={Colors.primary} />
            <Text style={styles.sectionTitle}>Danh sách sản phẩm</Text>
          </View>

          <View style={styles.productList}>
            {products.map((product, idx) => (
              <ProductItem
                key={`${product.order_id}-${product.product_id}-${idx}`}
                product={product}
                index={idx}
                formatCurrency={formatCurrency}
              />
            ))}
          </View>
        </View>

        {/* Summary Card */}
        <View style={styles.summaryCard}>
          <View style={styles.summaryHeader}>
            <Icon name="calculator-outline" size={20} color={Colors.primary} />
            <Text style={styles.summaryTitle}>Tổng kết thanh toán</Text>
          </View>

          <View style={styles.summaryContent}>
            <View style={styles.summaryRow}>
              <Text style={styles.summaryLabel}>Tổng mua hàng</Text>
              <Text style={styles.summaryValue}>
                {formatCurrency(invoice.muaHang)}đ
              </Text>
            </View>

            <View style={styles.summaryRow}>
              <Text style={styles.summaryLabel}>Đã thanh toán</Text>
              <Text style={[styles.summaryValue, styles.greenText]}>
                {formatCurrency(invoice.thanhToan)}đ
              </Text>
            </View>

            <View style={styles.summaryDivider} />

            <View style={[styles.summaryRow, styles.totalRow]}>
              <Text style={styles.totalLabel}>Còn nợ</Text>
              <Text style={[styles.totalValue, styles.redText]}>
                {formatCurrency(invoice.conNo)}đ
              </Text>
            </View>
          </View>
        </View>

        {/* Note Box */}
        <View style={styles.noteBox}>
          <Icon name="information-circle-outline" size={18} color="#6B7280" />
          <Text style={styles.noteText}>
            Thông tin chi tiết đã được cập nhật lúc {invoice.date}
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

// Product Item Component
const ProductItem = ({ product, index, formatCurrency }) => {
  const formatQuantity = value => {
    if (value == null) return 0;
    return parseInt(value, 10);
  };
  return (
    <View style={styles.productItem}>
      <View style={styles.productIndex}>
        <Text style={styles.productIndexText}>{index + 1}</Text>
      </View>
      <View style={styles.productDetails}>
        <View style={styles.productNameRow}>
          <Text style={styles.productName}>{product.product_name}</Text>
          {product.product_unit_code && (
            <Text style={styles.productCode}>{product.product_unit_code}</Text>
          )}
        </View>

        <View style={styles.productCalc}>
          <Text style={styles.productCalcText}>
            {formatQuantity(product.quantity)} ×{' '}
            {formatCurrency(product.unit_price)}đ
          </Text>

          <Text style={styles.productTotal}>
            = {formatCurrency(product.subtotal)}đ
          </Text>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F3F4F6',
  },

  // HEADER
  headerWrapper: {
    backgroundColor: Colors.primary,
    paddingHorizontal: 16,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headerIconButton: {
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTitle: {
    flex: 1,
    textAlign: 'center',
    fontSize: 17,
    fontWeight: '600',
    color: '#FFF',
  },

  // SCROLL VIEW
  scrollView: {
    flex: 1,
  },

  // INFO CARD
  infoCard: {
    backgroundColor: '#FFF',
    margin: 16,
    marginBottom: 12,
    padding: 16,
    borderRadius: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
    borderWidth: 1,
    borderColor: '#F0F0F0',
  },
  infoHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0',
  },
  dateIconWrapper: {
    width: 48,
    height: 48,
    borderRadius: 12,
    backgroundColor: Colors.primary + '15',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  infoHeaderText: {
    flex: 1,
  },
  dateText: {
    fontSize: 17,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 2,
  },
  dateLabel: {
    fontSize: 12,
    color: '#6B7280',
  },
  warehouseRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  warehouseText: {
    fontSize: 13,
    color: '#6B7280',
    marginLeft: 6,
    flex: 1,
    lineHeight: 18,
  },
  productSummary: {
    marginTop: 4,
  },
  productBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#EFF6FF',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    alignSelf: 'flex-start',
    borderWidth: 1,
    borderColor: '#BFDBFE',
  },
  productBadgeText: {
    fontSize: 13,
    color: Colors.primary,
    fontWeight: '600',
    marginLeft: 6,
  },

  // SECTION
  section: {
    backgroundColor: '#FFF',
    marginHorizontal: 16,
    marginBottom: 12,
    padding: 16,
    borderRadius: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
    borderWidth: 1,
    borderColor: '#F0F0F0',
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#111827',
    marginLeft: 8,
  },

  // STATUS GROUP
  statusGroup: {
    marginBottom: 16,
  },
  statusGroupHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
    paddingBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  statusDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    marginRight: 8,
  },
  statusGroupTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#374151',
  },

  // PRODUCT LIST
  productList: {
    backgroundColor: '#F9FAFB',
    borderRadius: 10,
    padding: 12,
  },
  productItem: {
    flexDirection: 'row',
    marginBottom: 12,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  productIndex: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: Colors.primary + '15',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  productIndexText: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.primary,
  },
  productDetails: {
    flex: 1,
  },
  productNameRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 4,
  },
  productName: {
    fontSize: 14,
    fontWeight: '600',
    color: '#111827',
    flex: 1,
  },
  productCode: {
    fontSize: 11,
    color: '#9CA3AF',
    marginLeft: 8,
  },
  productTypeBadge: {
    backgroundColor: '#E0E7FF',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 4,
    alignSelf: 'flex-start',
    marginBottom: 6,
  },
  productTypeText: {
    fontSize: 10,
    color: '#4F46E5',
    fontWeight: '500',
  },
  productCalc: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  productCalcText: {
    fontSize: 12,
    color: '#6B7280',
  },
  productTotal: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.primary,
  },

  // SUMMARY CARD
  summaryCard: {
    backgroundColor: '#FFF',
    marginHorizontal: 16,
    marginBottom: 12,
    padding: 16,
    borderRadius: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
    borderWidth: 1,
    borderColor: '#F0F0F0',
  },
  summaryHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  summaryTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#111827',
    marginLeft: 8,
  },
  summaryContent: {
    backgroundColor: '#F9FAFB',
    borderRadius: 10,
    padding: 12,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  summaryLabel: {
    fontSize: 14,
    color: '#6B7280',
    fontWeight: '500',
  },
  summaryValue: {
    fontSize: 14,
    fontWeight: '700',
    color: '#111827',
  },
  summaryDivider: {
    height: 1,
    backgroundColor: '#E5E7EB',
    marginVertical: 4,
  },
  totalRow: {
    marginBottom: 0,
    paddingTop: 4,
  },
  totalLabel: {
    fontSize: 15,
    fontWeight: '600',
    color: '#111827',
  },
  totalValue: {
    fontSize: 16,
    fontWeight: '700',
  },
  greenText: {
    color: '#10B981',
  },
  redText: {
    color: '#EF4444',
  },

  // NOTE BOX
  noteBox: {
    flexDirection: 'row',
    backgroundColor: '#FFF',
    marginHorizontal: 16,
    marginBottom: 24,
    borderRadius: 10,
    padding: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  noteText: {
    flex: 1,
    fontSize: 12,
    color: '#6B7280',
    lineHeight: 18,
    marginLeft: 8,
  },
});

export default DailyScreen;
