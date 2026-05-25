import React, { useState } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity } from 'react-native';
import Icon from 'react-native-vector-icons/Ionicons';
import Colors from '../../../../style/Colors';
 
const DepositTab = () => {
  const [deposits] = useState([
    {
      id: '1',
      date: '10/12/2025 14:30:00',
      depositCode: 'DC/0018',
      paymentMethod: 'Tiền mặt',
      cashBook: 'Thu tiền',
      note: 'Đặt cọc đơn hàng BH/0367',
      amount: 500000
    },
    {
      id: '2',
      date: '09/12/2025 16:45:00',
      depositCode: 'DC/0017',
      paymentMethod: 'Chuyển khoản',
      cashBook: 'Thu tiền',
      note: 'Đặt cọc đơn hàng BH/0365',
      amount: 1000000
    },
    {
      id: '3',
      date: '09/12/2025 10:20:00',
      depositCode: 'DC/0016',
      paymentMethod: 'Tiền mặt',
      cashBook: 'Thu tiền',
      note: 'Đặt cọc đợt 1',
      amount: 750000
    },
    {
      id: '4',
      date: '08/12/2025 11:00:00',
      depositCode: 'DC/0015',
      paymentMethod: 'Chuyển khoản',
      cashBook: 'Thu tiền',
      note: 'Đặt cọc đơn hàng BH/0360',
      amount: 300000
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

  const getPaymentMethodIcon = (method) => {
    switch (method) {
      case 'Tiền mặt':
        return 'cash-outline';
      case 'Chuyển khoản':
        return 'card-outline';
      default:
        return 'wallet-outline';
    }
  };

  const getPaymentMethodColor = (method) => {
    switch (method) {
      case 'Tiền mặt':
        return '#10B981';
      case 'Chuyển khoản':
        return '#3B82F6';
      default:
        return '#6B7280';
    }
  };

  const totalAmount = deposits.reduce((sum, item) => sum + item.amount, 0);

  const renderDepositItem = ({ item }) => {
    const isExpanded = expandedItems[item.id];

    return (
      <TouchableOpacity 
        style={styles.depositCard}
        onPress={() => toggleExpand(item.id)}
        activeOpacity={0.7}
      >
        {/* Compact View */}
        <View style={styles.compactView}>
          <View style={styles.leftSection}>
            <View style={styles.codeRow}>
              <Icon name="wallet" size={16} color={Colors.primary} />
              <Text style={styles.depositCode}>{item.depositCode}</Text>
            </View>
            <View style={styles.dateRow}>
              <Icon name="calendar-outline" size={12} color="#9CA3AF" />
              <Text style={styles.dateText}>{item.date}</Text>
            </View>
          </View>
          
          <View style={styles.rightSection}>
            <View style={[
              styles.methodBadge, 
              { backgroundColor: getPaymentMethodColor(item.paymentMethod) + '20' }
            ]}>
              <Icon 
                name={getPaymentMethodIcon(item.paymentMethod)} 
                size={12} 
                color={getPaymentMethodColor(item.paymentMethod)} 
              />
              <Text style={[
                styles.methodText,
                { color: getPaymentMethodColor(item.paymentMethod) }
              ]}>
                {item.paymentMethod}
              </Text>
            </View>
            <Text style={styles.amountValue}>
              {formatCurrency(item.amount)}đ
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
              <Icon name="book-outline" size={14} color="#6B7280" />
              <Text style={styles.detailLabel}>Sổ quỹ:</Text>
              <Text style={styles.detailValue}>{item.cashBook}</Text>
            </View>

            {item.note && (
              <View style={styles.detailRow}>
                <Icon name="chatbox-outline" size={14} color="#6B7280" />
                <Text style={styles.detailLabel}>Ghi chú:</Text>
                <Text style={styles.detailValue}>{item.note}</Text>
              </View>
            )}

            <View style={styles.amountSection}>
              <Icon name="cash-outline" size={16} color={Colors.primary} />
              <View style={styles.amountInfo}>
                <Text style={styles.amountLabel}>Số tiền đặt cọc</Text>
                <Text style={styles.amountTotal}>{formatCurrency(item.amount)}đ</Text>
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
          <Icon name="wallet" size={18} color={Colors.primary} />
          <Text style={styles.headerLabel}>Tổng phiếu: </Text>
          <Text style={styles.headerValue}>{deposits.length}</Text>
        </View>
        <View style={styles.headerItem}>
          <Icon name="trending-up" size={18} color="#10B981" />
          <Text style={styles.headerLabel}>Đặt cọc</Text>
        </View>
      </View>

      <FlatList
        data={deposits}
        renderItem={renderDepositItem}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Icon name="wallet-outline" size={48} color="#9CA3AF" />
            <Text style={styles.emptyText}>Không có dữ liệu trong bảng</Text>
          </View>
        }
      />

      {/* Summary Footer */}
      <View style={styles.summaryFooter}>
        <View style={styles.summaryContent}>
          <View style={styles.summaryIcon}>
            <Icon name="trending-up" size={24} color="#10B981" />
          </View>
          <View style={styles.summaryInfo}>
            <Text style={styles.summaryLabel}>Tổng đặt cọc</Text>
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
  depositCard: {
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
  },
  depositCode: {
    fontSize: 14,
    fontWeight: '600',
    color: '#111827',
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
  methodBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    gap: 4,
  },
  methodText: {
    fontSize: 11,
    fontWeight: '600',
  },
  amountValue: {
    fontSize: 14,
    fontWeight: '700',
    color: '#10B981',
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
    width: 70,
  },
  detailValue: {
    flex: 1,
    fontSize: 12,
    color: '#374151',
    fontWeight: '500',
  },
  amountSection: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: '#ECFDF5',
    padding: 12,
    borderRadius: 8,
    marginTop: 6,
    borderWidth: 1,
    borderColor: '#A7F3D0',
  },
  amountInfo: {
    flex: 1,
  },
  amountLabel: {
    fontSize: 12,
    color: '#065F46',
    fontWeight: '500',
    marginBottom: 2,
  },
  amountTotal: {
    fontSize: 16,
    fontWeight: '700',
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
    borderTopWidth: 2,
    borderTopColor: '#10B981',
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
    backgroundColor: '#D1FAE5',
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
    color: '#10B981',
  },
});

export default DepositTab;