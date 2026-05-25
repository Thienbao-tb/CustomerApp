import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  StatusBar,
} from 'react-native';
import Icon from 'react-native-vector-icons/Ionicons';
import Colors from '../../style/Colors';
import { SafeAreaView } from 'react-native-safe-area-context';
import AppHeader from '../../components/AppHeader';
import { useNavigation } from '@react-navigation/native';
 
const PromotionDetailScreen = ({ route }) => {
  const navigation = useNavigation();
  
  // Nhận dữ liệu từ navigation params
  const promotionData = route?.params?.promotionData;

  // Nếu không có dữ liệu, hiển thị thông báo
  if (!promotionData) {
    return (
      <SafeAreaView style={styles.container}>
        <StatusBar barStyle="light-content" backgroundColor="#2563EB" />
        <AppHeader
          title="Chi tiết khuyến mãi"
          onBack={() => navigation.goBack()}
          showBack={true}
          backgroundColor={Colors.primary}
          titleColor="#FFF"
          height={60}
        />
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyText}>Không tìm thấy thông tin khuyến mãi</Text>
        </View>
      </SafeAreaView>
    );
  }

  // Format currency
  const formatCurrency = amount => {
    return new Intl.NumberFormat('vi-VN', {
      style: 'currency',
      currency: 'VND',
    }).format(amount);
  };

  // Format date
  const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
    
    try {
      const date = new Date(dateString);
      const day = String(date.getDate()).padStart(2, '0');
      const month = String(date.getMonth() + 1).padStart(2, '0');
      const year = date.getFullYear();
      const hours = String(date.getHours()).padStart(2, '0');
      const minutes = String(date.getMinutes()).padStart(2, '0');
      
      return `${day}/${month}/${year} ${hours}:${minutes}`;
    } catch (error) {
      return dateString;
    }
  };

  // Render operator
  const getOperatorText = (operator) => {
    const operators = {
      '>=': '≥',
      '>': '>',
      '=': '=',
      '<=': '≤',
      '<': '<',
      'none': 'không yêu cầu'
    };
    return operators[operator] || operator;
  };

  // Render gift mode
  const getGiftModeText = (mode) => {
    const modes = {
      'none': 'Không có quà',
      'multiple': 'Tặng tất cả',
      'choose_one': 'Chọn 1 trong số quà'
    };
    return modes[mode] || mode;
  };

  // Render khuyến mãi theo sản phẩm (product)
  const renderProductPromotion = () => {
    const levels = promotionData.details?.levels || [];
    const items = promotionData.details?.items || [];
    
    return (
      <>
        {/* Sản phẩm áp dụng */}
        {items.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>
              Sản phẩm áp dụng ({items.length})
            </Text>
            <View style={styles.productList}>
              {items.map((item, index) => (
                <View key={item.product_id || index} style={styles.productItem}>
                  <Icon name="checkmark-circle" size={18} color="#4CAF50" />
                  <View style={styles.productInfo}>
                    <Text style={styles.productName}>
                      {item.product_name || 'Sản phẩm'}
                    </Text>
                    {item.product_code && (
                      <Text style={styles.productCode}>
                        Mã: {item.product_code}
                      </Text>
                    )}
                  </View>
                </View>
              ))}
            </View>
          </View>
        )}

        {/* Điều kiện áp dụng */}
        {levels.length > 0 ? (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>
              Điều kiện áp dụng ({levels.length} cấp độ)
            </Text>
            {levels.map((level, index) => (
              <View key={level.id || index} style={styles.conditionCard}>
                <View style={styles.conditionHeader}>
                  <View style={styles.conditionHeaderLeft}>
                    <Icon name="pricetag" size={20} color="#2563EB" />
                    <Text style={styles.conditionTitle}>
                      Cấp độ {index + 1}
                    </Text>
                  </View>
                  {level.gift_mode !== 'none' && (
                    <View style={styles.giftModeBadge}>
                      <Icon name="gift" size={14} color="#FFF" />
                      <Text style={styles.giftModeText}>
                        {getGiftModeText(level.gift_mode)}
                      </Text>
                    </View>
                  )}
                </View>

                {/* Sản phẩm của level */}
                {level.item && (
                  <View style={styles.levelItemContainer}>
                    <Icon name="cube-outline" size={16} color="#6B7280" />
                    <Text style={styles.levelItemText}>
                      {level.item.product_name}
                      {level.item.product_code && ` (${level.item.product_code})`}
                    </Text>
                  </View>
                )}

                <View style={styles.conditionContent}>
                  {/* Điều kiện số lượng */}
                  {level.condition && level.condition.operator !== 'none' && (
                    <View style={styles.conditionRow}>
                      <Icon name="calculator-outline" size={16} color="#6B7280" />
                      <Text style={styles.conditionLabel}>Số lượng:</Text>
                      <Text style={styles.conditionValue}>
                        {getOperatorText(level.condition.operator)} {level.condition.quantity}
                      </Text>
                    </View>
                  )}
                  
                  {/* Giá gốc */}
                  {level.original_price && (
                    <View style={styles.conditionRow}>
                      <Icon name="cash-outline" size={16} color="#6B7280" />
                      <Text style={styles.conditionLabel}>Giá gốc:</Text>
                      <Text style={styles.conditionValue}>
                        {formatCurrency(level.original_price)}
                      </Text>
                    </View>
                  )}

                  {/* Chiết khấu */}
                  {level.discount && (
                    <View style={styles.conditionRow}>
                      <Icon name="trending-down-outline" size={16} color="#EF4444" />
                      <Text style={styles.conditionLabel}>Chiết khấu:</Text>
                      <Text style={[styles.conditionValue, styles.discountText]}>
                        {level.discount.getDiscountText()}
                      </Text>
                    </View>
                  )}
                  
                  {/* Giá khuyến mãi */}
                  {level.custom_price && (
                    <View style={styles.conditionRow}>
                      <Icon name="pricetag-outline" size={16} color="#10B981" />
                      <Text style={styles.conditionLabel}>Giá KM:</Text>
                      <Text style={[styles.conditionValue, styles.promoPrice]}>
                        {formatCurrency(level.custom_price)}
                      </Text>
                    </View>
                  )}

                  {/* Giới hạn số lần tặng quà */}
                  {level.max_gift_times > 0 && (
                    <View style={styles.conditionRow}>
                      <Icon name="infinite-outline" size={16} color="#6B7280" />
                      <Text style={styles.conditionLabel}>Giới hạn quà:</Text>
                      <Text style={styles.conditionValue}>
                        Tối đa {level.max_gift_times} lần
                      </Text>
                    </View>
                  )}

                  {/* Quà tặng */}
                  {level.gifts && level.gifts.length > 0 && (
                    <View style={styles.giftsSection}>
                      <View style={styles.giftsSectionHeader}>
                        <Icon name="gift-outline" size={16} color="#10B981" />
                        <Text style={styles.giftsSectionTitle}>
                          Quà tặng ({level.gifts.length}):
                        </Text>
                      </View>
                      <View style={styles.giftContainer}>
                        {level.gifts.map((gift, giftIndex) => (
                          <View key={gift.id || giftIndex} style={styles.giftItem}>
                            <Icon 
                              name={gift.is_choice ? "radio-button-on" : "ellipse"} 
                              size={12} 
                              color={gift.is_choice ? "#2563EB" : "#10B981"} 
                            />
                            <Text style={styles.giftValue}>
                              {gift.name} x{gift.quantity}
                              {gift.price > 0 && ` (${formatCurrency(gift.price)})`}
                            </Text>
                          </View>
                        ))}
                      </View>
                    </View>
                  )}
                </View>
              </View>
            ))}
          </View>
        ) : (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Điều kiện áp dụng</Text>
            <Text style={styles.emptyText}>Không có điều kiện khuyến mãi</Text>
          </View>
        )}
      </>
    );
  };

  // Render khuyến mãi theo hóa đơn (total)
  const renderTotalPromotion = () => {
    const levels = promotionData.details?.levels || [];
    const items = promotionData.details?.items || [];
    
    return (
      <>
        {/* Sản phẩm áp dụng (nếu có) */}
        {items.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>
              Sản phẩm tính vào hóa đơn ({items.length})
            </Text>
            <View style={styles.productList}>
              {items.map((item, index) => (
                <View key={item.product_id || index} style={styles.productItem}>
                  <Icon name="checkmark-circle" size={18} color="#4CAF50" />
                  <View style={styles.productInfo}>
                    <Text style={styles.productName}>
                      {item.product_name || 'Sản phẩm'}
                    </Text>
                    {item.product_code && (
                      <Text style={styles.productCode}>
                        Mã: {item.product_code}
                      </Text>
                    )}
                  </View>
                </View>
              ))}
            </View>
          </View>
        )}

        {/* Điều kiện theo mức hóa đơn */}
        {levels.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>
              Điều kiện theo mức hóa đơn ({levels.length} mức)
            </Text>
            {levels.map((level, index) => (
              <View key={level.id || index} style={styles.conditionCard}>
                <View style={styles.conditionHeader}>
                  <View style={styles.conditionHeaderLeft}>
                    <Icon name="receipt" size={20} color="#2563EB" />
                    <Text style={styles.conditionTitle}>
                      Mức {index + 1}
                    </Text>
                  </View>
                  {level.gift_mode !== 'none' && (
                    <View style={styles.giftModeBadge}>
                      <Icon name="gift" size={14} color="#FFF" />
                      <Text style={styles.giftModeText}>
                        {getGiftModeText(level.gift_mode)}
                      </Text>
                    </View>
                  )}
                </View>

                <View style={styles.conditionContent}>
                  {/* Điều kiện tổng tiền */}
                  {level.condition && (
                    <View style={styles.conditionRow}>
                      <Icon name="wallet-outline" size={16} color="#6B7280" />
                      <Text style={styles.conditionLabel}>Tổng hóa đơn:</Text>
                      <Text style={styles.conditionValue}>
                        {level.condition.getConditionText('total')}
                      </Text>
                    </View>
                  )}

                  {/* Chiết khấu % */}
                  {level.discount > 0 && (
                    <View style={styles.conditionRow}>
                      <Icon name="trending-down-outline" size={16} color="#EF4444" />
                      <Text style={styles.conditionLabel}>Chiết khấu:</Text>
                      <Text style={[styles.conditionValue, styles.discountText]}>
                        {level.discount}%
                      </Text>
                    </View>
                  )}

                  {/* Quà tặng */}
                  {level.gifts && level.gifts.length > 0 && (
                    <View style={styles.giftsSection}>
                      <View style={styles.giftsSectionHeader}>
                        <Icon name="gift-outline" size={16} color="#10B981" />
                        <Text style={styles.giftsSectionTitle}>
                          Quà tặng ({level.gifts.length}):
                        </Text>
                      </View>
                      <View style={styles.giftContainer}>
                        {level.gifts.map((gift, giftIndex) => (
                          <View key={gift.id || giftIndex} style={styles.giftItem}>
                            <Icon 
                              name={gift.is_choice ? "radio-button-on" : "ellipse"} 
                              size={12} 
                              color={gift.is_choice ? "#2563EB" : "#10B981"} 
                            />
                            <Text style={styles.giftValue}>
                              {gift.name} x{gift.quantity}
                              {gift.price > 0 && ` (${formatCurrency(gift.price)})`}
                            </Text>
                          </View>
                        ))}
                      </View>
                    </View>
                  )}
                </View>
              </View>
            ))}
          </View>
        )}
      </>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#2563EB" />

      {/* Header */}
      <AppHeader
        title="Chi tiết khuyến mãi"
        onBack={() => navigation.goBack()}
        showBack={true}
        backgroundColor={Colors.primary}
        titleColor="#FFF"
        height={60}
      />

      <ScrollView
        style={styles.scrollView}
        showsVerticalScrollIndicator={false}
      >
        {/* Thông tin chung */}
        <View style={styles.mainInfo}>
          {/* Tên chương trình */}
          <View style={styles.nameContainer}>
            <Text style={styles.promotionName}>
              {promotionData.name || 'Chương trình khuyến mãi'}
            </Text>
            {/* Status badge */}
            {(() => {
              const isStatusActive = promotionData.isActive(); // status.value === 1 (đang áp dụng)
              const isDateActive = promotionData.date_range.isCurrentlyActive();
              
              let badgeStyle = styles.statusInactive;
              let badgeText = 'Ngừng áp dụng';
              
              if (!isStatusActive) {
                // status.value === 0
                badgeStyle = styles.statusInactive;
                badgeText = 'Ngừng áp dụng';
              } else if (isStatusActive && !isDateActive) {
                // status.value === 1 nhưng hết hạn
                badgeStyle = styles.statusExpired;
                badgeText = 'Hết hạn';
              } else {
                // status.value === 1 và còn hiệu lực
                badgeStyle = styles.statusActive;
                badgeText = 'Đang hoạt động';
              }
              
              return (
                <View style={[styles.statusBadge, badgeStyle]}>
                  <Text style={styles.statusText}>{badgeText}</Text>
                </View>
              );
            })()}
          </View>

          {/* Thông tin cơ bản */}
          <View style={styles.dateInfo}>
            <View style={styles.dateRow}>
              <Icon name="qr-code" size={14} color="#3B82F6" />
              <Text style={styles.dateLabel}>Mã CT:</Text>
              <Text style={styles.dateValue}>
                {promotionData.code || 'N/A'}
              </Text>
            </View>
            <View style={styles.dateDivider} />
            <View style={styles.dateRow}>
              <Icon name="apps" size={14} color="#8B5CF6" />
              <Text style={styles.dateLabel}>Loại:</Text>
              <Text style={styles.dateValue}>
                {promotionData.type.label}
              </Text>
            </View>
            <View style={styles.dateDivider} />
            <View style={styles.dateRow}>
              <Icon name="people" size={14} color="#F59E0B" />
              <Text style={styles.dateLabel}>Phạm vi:</Text>
              <Text style={styles.dateValue}>
                {promotionData.scope.label}
              </Text>
            </View>
            <View style={styles.dateDivider} />
            <View style={styles.dateRow}>
              <Icon name="play-circle" size={18} color="#10B981" />
              <Text style={styles.dateLabel}>Bắt đầu:</Text>
              <Text style={styles.dateValue}>
                {formatDate(promotionData.date_range?.start)}
              </Text>
            </View>
            <View style={styles.dateDivider} />
            <View style={styles.dateRow}>
              <Icon name="stop-circle" size={18} color="#EF4444" />
              <Text style={styles.dateLabel}>Kết thúc:</Text>
              <Text style={styles.dateValue}>
                {formatDate(promotionData.date_range?.end)}
              </Text>
            </View>
          </View>
        </View>

        {/* Render theo loại khuyến mãi */}
        {promotionData.isProductPromotion() && renderProductPromotion()}
        {promotionData.isTotalPromotion() && renderTotalPromotion()}

        {/* Ghi chú */}
        {(promotionData.note || promotionData.content) && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Ghi chú</Text>
            <View style={styles.noteContainer}>
              <Icon name="information-circle-outline" size={20} color="#F59E0B" />
              <Text style={styles.noteText}>
                {promotionData.note || promotionData.content}
              </Text>
            </View>
          </View>
        )}

        <View style={styles.bottomSpace} />
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F5F5',
  },
  scrollView: {
    flex: 1,
  },

  // Empty state
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  emptyText: {
    fontSize: 14,
    color: '#9CA3AF',
    textAlign: 'center',
    marginTop: 8,
  },

  // Thông tin chung
  mainInfo: {
    backgroundColor: '#FFF',
    padding: 16,
    marginBottom: 12,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },

  // Tên chương trình
  nameContainer: {
    backgroundColor: '#F8FAFC',
    borderLeftWidth: 4,
    borderLeftColor: '#2563EB',
    borderRadius: 8,
    padding: 14,
    marginBottom: 16,
  },
  promotionName: {
    fontSize: 17,
    fontWeight: '700',
    color: '#1E293B',
    lineHeight: 24,
    marginBottom: 8,
  },
  statusBadge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
    minWidth: 80,
    alignItems: 'center',
  },
  statusActive: {
    backgroundColor: '#10B981', // Xanh lá - Đang hoạt động
  },
  statusInactive: {
    backgroundColor: '#9CA3AF', // Xám - Ngừng áp dụng
  },
  statusExpired: {
    backgroundColor: '#F59E0B', // Cam/Vàng - Hết hạn
  },
  statusText: {
    color: '#FFF',
    fontSize: 11,
    fontWeight: '600',
  },

  // Thời gian
  dateInfo: {
    backgroundColor: '#F9FAFB',
    borderRadius: 10,
    padding: 14,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  dateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 2,
  },
  dateDivider: {
    height: 1,
    backgroundColor: '#E5E7EB',
    marginVertical: 10,
  },
  dateLabel: {
    fontSize: 13,
    color: '#6B7280',
    marginLeft: 8,
    marginRight: 8,
    fontWeight: '500',
    minWidth: 70,
  },
  dateValue: {
    fontSize: 13,
    color: '#1F2937',
    fontWeight: '600',
    flex: 1,
  },

  // Section
  section: {
    backgroundColor: '#FFF',
    padding: 16,
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: '#1F2937',
    marginBottom: 12,
    paddingBottom: 8,
    borderBottomWidth: 2,
    borderBottomColor: '#E5E7EB',
  },

  // Product List
  productList: {
    backgroundColor: '#F9FAFB',
    borderRadius: 8,
    padding: 12,
  },
  productItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  productInfo: {
    flex: 1,
    marginLeft: 8,
  },
  productName: {
    fontSize: 13,
    color: '#374151',
    fontWeight: '500',
  },
  productCode: {
    fontSize: 11,
    color: '#9CA3AF',
    marginTop: 2,
  },

  // Condition Card
  conditionCard: {
    backgroundColor: '#F9FAFB',
    borderRadius: 8,
    padding: 12,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  conditionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  conditionHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  conditionTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#2563EB',
    marginLeft: 8,
  },
  giftModeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#10B981',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  giftModeText: {
    color: '#FFF',
    fontSize: 10,
    fontWeight: '600',
    marginLeft: 4,
  },
  levelItemContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#E0F2FE',
    padding: 8,
    borderRadius: 6,
    marginBottom: 10,
  },
  levelItemText: {
    fontSize: 12,
    color: '#0369A1',
    fontWeight: '500',
    marginLeft: 6,
    flex: 1,
  },
  conditionContent: {
    gap: 8,
  },
  conditionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 4,
  },
  conditionLabel: {
    fontSize: 13,
    color: '#6B7280',
    marginLeft: 6,
    marginRight: 8,
    fontWeight: '500',
    minWidth: 90,
  },
  conditionValue: {
    fontSize: 13,
    color: '#1F2937',
    fontWeight: '600',
    flex: 1,
  },
  discountText: {
    color: '#EF4444',
  },
  promoPrice: {
    color: '#10B981',
  },

  // Gifts Section
  giftsSection: {
    marginTop: 8,
    padding: 10,
    backgroundColor: '#F0FDF4',
    borderRadius: 6,
    borderLeftWidth: 3,
    borderLeftColor: '#10B981',
  },
  giftsSectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  giftsSectionTitle: {
    fontSize: 13,
    color: '#059669',
    fontWeight: '600',
    marginLeft: 6,
  },
  giftContainer: {
    gap: 6,
  },
  giftItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingLeft: 8,
  },
  giftValue: {
    fontSize: 12,
    color: '#047857',
    fontWeight: '500',
    marginLeft: 6,
    flex: 1,
  },

  // Note
  noteContainer: {
    backgroundColor: '#FEF3C7',
    borderRadius: 8,
    padding: 12,
    flexDirection: 'row',
    alignItems: 'flex-start',
    borderLeftWidth: 4,
    borderLeftColor: '#F59E0B',
  },
  noteText: {
    flex: 1,
    fontSize: 13,
    color: '#92400E',
    marginLeft: 8,
    lineHeight: 18,
  },

  bottomSpace: {
    height: 20,
  },
});

export default PromotionDetailScreen;