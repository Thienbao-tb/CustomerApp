import React, { useState } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity } from 'react-native';
import Icon from 'react-native-vector-icons/Ionicons';
import Colors from '../../../../style/Colors';
 
const RecallTab = () => {
  const [returns] = useState([
    {
      id: '1',
      date: '10/12/2025 15:30:00',
      orderCode: 'TH/0012',
      warehouse: 'Kho Đô Hồ Chí Minh - Kho KCN Tân Bình',
      salesPerson: 'Nguyễn Văn A',
      customer: 'Nhà thuốc ABC',
      products: [
        { name: 'Tadimax', unit: 'Lo', quantity: 5, unitPrice: 29700, total: 148500 }
      ],
      totalProducts: 5,
      totalAmount: 148500,
      paid: 148500,
      remaining: 0,
      returnReason: 'Hàng lỗi',
      status: 'completed'
    },
    {
      id: '2',
      date: '09/12/2025 10:15:00',
      orderCode: 'TH/0011',
      warehouse: 'Kho Hà Nội - KCN Thăng Long',
      salesPerson: 'Trần Thị B',
      customer: 'Nhà thuốc XYZ',
      products: [
        { name: 'Acetaphen', unit: 'Hộp', quantity: 10, unitPrice: 33000, total: 330000 }
      ],
      totalProducts: 10,
      totalAmount: 330000,
      paid: 0,
      remaining: 330000,
      returnReason: 'Hết hạn sử dụng',
      status: 'pending'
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
      case 'completed':
        return { color: '#10B981', text: 'Hoàn thành', icon: 'checkmark-circle' };
      case 'pending':
        return { color: '#F59E0B', text: 'Chờ xử lý', icon: 'time' };
      default:
        return { color: '#6B7280', text: 'Khác', icon: 'help-circle' };
    }
  };

  const totalAmount = returns.reduce((sum, item) => sum + item.totalAmount, 0);
  const totalPaid = returns.reduce((sum, item) => sum + item.paid, 0);
  const totalRemaining = returns.reduce((sum, item) => sum + item.remaining, 0);

  const renderReturnItem = ({ item }) => {
    const isExpanded = expandedItems[item.id];
    const statusInfo = getStatusInfo(item.status);

    return (
      <TouchableOpacity 
        style={styles.returnCard}
        onPress={() => toggleExpand(item.id)}
        activeOpacity={0.7}
      >
        {/* Compact View */}
        <View style={styles.compactView}>
          <View style={styles.leftSection}>
            <View style={styles.codeRow}>
              <Icon name="return-down-back" size={16} color={Colors.primary} />
              <Text style={styles.returnCode}>{item.orderCode}</Text>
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
              <Icon name="cube-outline" size={12} color="#EF4444" />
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
              <Icon name="location-outline" size={14} color="#6B7280" />
              <Text style={styles.detailLabel}>Kho:</Text>
              <Text style={styles.detailValue} numberOfLines={2}>
                {item.warehouse}
              </Text>
            </View>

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

            <View style={styles.detailRow}>
              <Icon name="chatbox-outline" size={14} color="#6B7280" />
              <Text style={styles.detailLabel}>Lý do:</Text>
              <Text style={styles.detailValue}>{item.returnReason}</Text>
            </View>

            <View style={styles.moneySection}>
              <View style={styles.moneyRow}>
                <Text style={styles.moneyLabel}>Tổng cộng:</Text>
                <Text style={styles.moneyValue}>{formatCurrency(item.totalAmount)}đ</Text>
              </View>
              <View style={styles.moneyRow}>
                <Text style={styles.moneyLabel}>Đã thanh toán:</Text>
                <Text style={[styles.moneyValue, styles.paidValue]}>
                  {formatCurrency(item.paid)}đ
                </Text>
              </View>
              <View style={styles.moneyRow}>
                <Text style={styles.moneyLabel}>Dư nợ:</Text>
                <Text style={[styles.moneyValue, item.remaining > 0 ? styles.debtValue : styles.successValue]}>
                  {formatCurrency(item.remaining)}đ
                </Text>
              </View>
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
          <Icon name="return-down-back" size={18} color="#EF4444" />
          <Text style={styles.headerLabel}>Tổng phiếu: </Text>
          <Text style={styles.headerValue}>{returns.length}</Text>
        </View>
        <View style={styles.headerItem}>
          <Icon name="cube-outline" size={18} color="#F59E0B" />
          <Text style={styles.headerLabel}>SP thu hồi</Text>
        </View>
      </View>

      <FlatList
        data={returns}
        renderItem={renderReturnItem}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Icon name="archive-outline" size={48} color="#9CA3AF" />
            <Text style={styles.emptyText}>Không có dữ liệu trong bảng</Text>
          </View>
        }
      />

      {/* Summary Footer */}
      <View style={styles.summaryFooter}>
        <View style={styles.summaryRow}>
          <Text style={styles.summaryLabel}>Tổng cộng:</Text>
          <Text style={styles.summaryValue}>{formatCurrency(totalAmount)}đ</Text>
        </View>
        <View style={styles.summaryRow}>
          <Text style={styles.summaryLabel}>Đã thanh toán:</Text>
          <Text style={[styles.summaryValue, styles.paidSummary]}>
            {formatCurrency(totalPaid)}đ
          </Text>
        </View>
        <View style={styles.summaryRow}>
          <Text style={styles.summaryLabel}>Dư nợ:</Text>
          <Text style={[styles.summaryValue, styles.debtSummary]}>
            {formatCurrency(totalRemaining)}đ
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
    paddingBottom: 140,
  },
  returnCard: {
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
  returnCode: {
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
    backgroundColor: '#FEE2E2',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    gap: 4,
    borderWidth: 1,
    borderColor: '#FECACA',
  },
  quantityText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#EF4444',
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
  moneySection: {
    backgroundColor: '#F9FAFB',
    borderRadius: 8,
    padding: 10,
    marginTop: 6,
    gap: 6,
  },
  moneyRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  moneyLabel: {
    fontSize: 12,
    color: '#6B7280',
    fontWeight: '500',
  },
  moneyValue: {
    fontSize: 13,
    fontWeight: '700',
    color: '#111827',
  },
  paidValue: {
    color: '#10B981',
  },
  debtValue: {
    color: '#EF4444',
  },
  successValue: {
    color: '#10B981',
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
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 5,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  summaryLabel: {
    fontSize: 14,
    color: '#6B7280',
    fontWeight: '600',
  },
  summaryValue: {
    fontSize: 16,
    fontWeight: '700',
    color: '#111827',
  },
  paidSummary: {
    color: '#10B981',
  },
  debtSummary: {
    color: '#EF4444',
  },
});

export default RecallTab;