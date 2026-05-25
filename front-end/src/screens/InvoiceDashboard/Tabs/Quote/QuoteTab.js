import React, { useState } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity } from 'react-native';
import Icon from 'react-native-vector-icons/Ionicons';
import Colors from '../../../../style/Colors';
 
const QuoteTab = () => {
  const [quotes] = useState([
    {
      id: '1',
      date: '10/12/2025 11:30:00',
      quoteCode: 'BG/0025',
      salesPerson: 'Nguyễn Văn A',
      customer: 'Nhà thuốc Long Châu',
      products: [
        { name: 'Tadimax', unit: 'Lo', quantity: 20, unitPrice: 33000, total: 660000 },
        { name: 'Acetaphen', unit: 'Hộp', quantity: 10, unitPrice: 33000, total: 330000 }
      ],
      totalProducts: 30,
      totalAmount: 990000,
      status: 'pending',
      validUntil: '17/12/2025'
    },
    {
      id: '2',
      date: '09/12/2025 14:20:00',
      quoteCode: 'BG/0024',
      salesPerson: 'Trần Thị B',
      customer: 'Nhà thuốc Phương Chính',
      products: [
        { name: 'Tadimax', unit: 'Lo', quantity: 15, unitPrice: 29700, total: 445500 }
      ],
      totalProducts: 15,
      totalAmount: 445500,
      status: 'approved',
      validUntil: '16/12/2025'
    },
    {
      id: '3',
      date: '09/12/2025 09:15:00',
      quoteCode: 'BG/0023',
      salesPerson: 'Lê Văn C',
      customer: 'Nhà thuốc Minh Phương',
      products: [
        { name: 'Tadimax', unit: 'Lo', quantity: 25, unitPrice: 29700, total: 742500 }
      ],
      totalProducts: 25,
      totalAmount: 742500,
      status: 'rejected',
      validUntil: '15/12/2025'
    }
  ]);

  const [expandedItems, setExpandedItems] = useState({});

  const formatCurrency = (amount) => {
    return amount.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  };

  const toggleExpand = (id) => {
    setExpandedItems(prev => ({
      ...prev,
      [id]: !prev[id]
    }));
  };

  const getStatusInfo = (status) => {
    switch (status) {
      case 'approved':
        return { color: '#10B981', text: 'Đã duyệt', icon: 'checkmark-circle' };
      case 'pending':
        return { color: '#F59E0B', text: 'Chờ duyệt', icon: 'time' };
      case 'rejected':
        return { color: '#EF4444', text: 'Từ chối', icon: 'close-circle' };
      default:
        return { color: '#6B7280', text: 'Khác', icon: 'help-circle' };
    }
  };

  const totalAmount = quotes.reduce((sum, item) => sum + item.totalAmount, 0);

  const renderQuoteItem = ({ item }) => {
    const isExpanded = expandedItems[item.id];
    const statusInfo = getStatusInfo(item.status);

    return (
      <TouchableOpacity 
        style={styles.quoteCard}
        onPress={() => toggleExpand(item.id)}
        activeOpacity={0.7}
      >
        {/* Compact View */}
        <View style={styles.compactView}>
          <View style={styles.leftSection}>
            <View style={styles.codeRow}>
              <Icon name="document-text" size={16} color={Colors.primary} />
              <Text style={styles.quoteCode}>{item.quoteCode}</Text>
              <View style={[styles.statusBadge, { backgroundColor: statusInfo.color + '20' }]}>
                <Icon name={statusInfo.icon} size={10} color={statusInfo.color} />
                <Text style={[styles.statusText, { color: statusInfo.color }]}>
                  {statusInfo.text}
                </Text>
              </View>
            </View>
            <View style={styles.dateRow}>
              <Icon name="calendar-outline" size={12} color="#9CA3AF" />
              <Text style={styles.dateText}>{item.date}</Text>
            </View>
          </View>
          
          <View style={styles.rightSection}>
            <View style={styles.quantityBadge}>
              <Icon name="cube-outline" size={12} color={Colors.primary} />
              <Text style={styles.quantityText}>{item.totalProducts} SP</Text>
            </View>
            <Text style={styles.amountValue}>
              {formatCurrency(item.totalAmount)}đ
            </Text>
          </View>

          <Icon 
            name={isExpanded ? "chevron-up" : "chevron-down"} 
            size={20} 
            color="#9CA3AF" 
            style={styles.expandIcon}
          />
        </View>

        {/* Expanded Details */}
        {isExpanded && (
          <View style={styles.expandedView}>
            <View style={styles.divider} />
            
            <View style={styles.detailRow}>
              <Icon name="person-outline" size={14} color="#6B7280" />
              <Text style={styles.detailLabel}>Người bán:</Text>
              <Text style={styles.detailValue}>{item.salesPerson}</Text>
            </View>

            <View style={styles.detailRow}>
              <Icon name="business-outline" size={14} color="#6B7280" />
              <Text style={styles.detailLabel}>Khách hàng:</Text>
              <Text style={styles.detailValue}>{item.customer}</Text>
            </View>

            <View style={styles.detailRow}>
              <Icon name="time-outline" size={14} color="#6B7280" />
              <Text style={styles.detailLabel}>Hiệu lực đến:</Text>
              <Text style={styles.detailValue}>{item.validUntil}</Text>
            </View>

            <Text style={styles.productsTitle}>Sản phẩm:</Text>
            {item.products.map((product, idx) => (
              <View key={idx} style={styles.productRow}>
                <Icon name="cube" size={14} color={Colors.primary} />
                <Text style={styles.productText}>
                  {product.name} - {product.unit} (x{product.quantity})
                </Text>
                <Text style={styles.productAmount}>
                  {formatCurrency(product.total)}đ
                </Text>
              </View>
            ))}

            <View style={styles.totalSection}>
              <Text style={styles.totalLabel}>Tổng cộng:</Text>
              <Text style={styles.totalValue}>{formatCurrency(item.totalAmount)}đ</Text>
            </View>
          </View>
        )}
      </TouchableOpacity>
    );
  };

  return (
    <View style={styles.container}>
      {/* Header Info */}
      <View style={styles.headerInfo}>
        <View style={styles.headerItem}>
          <Icon name="document-text" size={18} color={Colors.primary} />
          <Text style={styles.headerLabel}>Tổng báo giá: </Text>
          <Text style={styles.headerValue}>{quotes.length}</Text>
        </View>
        <View style={styles.headerItem}>
          <Icon name="pricetag" size={18} color="#10B981" />
          <Text style={styles.headerLabel}>Báo giá</Text>
        </View>
      </View>

      <FlatList
        data={quotes}
        renderItem={renderQuoteItem}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Icon name="document-outline" size={48} color="#9CA3AF" />
            <Text style={styles.emptyText}>Không có dữ liệu trong bảng</Text>
          </View>
        }
      />

      {/* Summary Footer */}
      <View style={styles.summaryFooter}>
        <View style={styles.summaryContent}>
          <View style={styles.summaryIcon}>
            <Icon name="calculator" size={24} color={Colors.primary} />
          </View>
          <View style={styles.summaryInfo}>
            <Text style={styles.summaryLabel}>Tổng cộng</Text>
            <Text style={styles.summaryValue}>{formatCurrency(totalAmount)}đ</Text>
          </View>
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
  headerInfo: {
    flexDirection: 'row',
    backgroundColor: '#FFF',
    marginHorizontal: 12,
    marginTop: 12,
    marginBottom: 8,
    padding: 12,
    borderRadius: 10,
    justifyContent: 'space-around',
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
  listContent: {
    padding: 12,
    paddingBottom: 100,
  },
  quoteCard: {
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
  codeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexWrap: 'wrap',
  },
  quoteCode: {
    fontSize: 14,
    fontWeight: '600',
    color: '#111827',
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    gap: 3,
  },
  statusText: {
    fontSize: 10,
    fontWeight: '600',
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
  rightSection: {
    alignItems: 'flex-end',
    gap: 4,
  },
  quantityBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#EFF6FF',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    gap: 4,
    borderWidth: 1,
    borderColor: '#DBEAFE',
  },
  quantityText: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.primary,
  },
  amountValue: {
    fontSize: 14,
    fontWeight: '700',
    color: '#111827',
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
    width: 90,
  },
  detailValue: {
    flex: 1,
    fontSize: 12,
    color: '#374151',
    fontWeight: '500',
  },
  productsTitle: {
    fontSize: 12,
    fontWeight: '600',
    color: '#111827',
    marginTop: 4,
    marginBottom: 4,
  },
  productRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#F9FAFB',
    padding: 8,
    borderRadius: 6,
    marginVertical: 2,
  },
  productText: {
    flex: 1,
    fontSize: 12,
    color: '#374151',
    fontWeight: '500',
  },
  productAmount: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.primary,
  },
  totalSection: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#F0F9FF',
    padding: 12,
    borderRadius: 8,
    marginTop: 6,
    borderWidth: 1,
    borderColor: '#DBEAFE',
  },
  totalLabel: {
    fontSize: 14,
    color: '#111827',
    fontWeight: '600',
  },
  totalValue: {
    fontSize: 16,
    fontWeight: '700',
    color: Colors.primary,
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
  },
  emptyText: {
    marginTop: 12,
    fontSize: 14,
    color: '#9CA3AF',
    fontWeight: '500',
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

export default QuoteTab;