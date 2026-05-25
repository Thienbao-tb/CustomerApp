import React, { useState, useRef, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  StatusBar,
  Animated,
  Dimensions,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Colors from '../../style/Colors';
import AppHeader from '../../components/AppHeader';
import { usePromotions } from '../../hooks/usePromotions';

const { width } = Dimensions.get('window');
const TAB_WIDTH = width / 2;

const PromotionScreen = () => {
  const navigation = useNavigation();
  const [activeTab, setActiveTab] = useState('product');
  const animatedValue = useRef(new Animated.Value(0)).current;
  const scrollX = useRef(new Animated.Value(0)).current;
  const scrollViewRef = useRef(null);

  // Sử dụng hook để lấy dữ liệu từ API
  const {
    promotions,
    loading,
    refreshing,
    error,
    fetchMore,
    refresh,
    hasMore,
  } = usePromotions();

  const tabs = [
    { key: 'product', label: 'Theo Sản Phẩm' },
    { key: 'total', label: 'Theo Hóa Đơn' },
  ];

  const handleTabPress = (tabKey, index) => {
    setActiveTab(tabKey);

    Animated.spring(animatedValue, {
      toValue: index * TAB_WIDTH,
      useNativeDriver: false,
      friction: 8,
      tension: 40,
    }).start();

    if (scrollViewRef.current) {
      scrollViewRef.current.scrollTo({
        x: Math.max(0, (index - 1) * TAB_WIDTH),
        animated: true,
      });
    }
  };

  const translateX = Animated.subtract(animatedValue, scrollX);

  // Lọc promotions theo tab
  const filteredPromotions = useMemo(() => {
    if (!Array.isArray(promotions)) return [];

    return promotions.filter(item => {
      // Sử dụng method từ PromotionModel
      if (activeTab === 'product') {
        return item.isProductPromotion();
      } else if (activeTab === 'total') {
        return item.isTotalPromotion();
      }
      return false;
    });
  }, [promotions, activeTab]);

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

  // Render promotion badge
  const renderPromotionBadge = (item) => {    
    // Kiểm tra status từ backend (1 = đang áp dụng, 0 = ngừng áp dụng)
    const isStatusActive = item.isActive(); // status.value === 1
    
    // Kiểm tra thời gian có còn hiệu lực không
    const isDateActive = item.date_range.isCurrentlyActive();
    
    // Nếu status = 0 (ngừng áp dụng)
    if (!isStatusActive) {
      return (
        <View style={[styles.badge, styles.badgeInactive]}>
          <Text style={styles.badgeText}>Ngừng áp dụng</Text>
        </View>
      );
    }
    
    // Nếu status = 1 nhưng đã hết hạn
    if (isStatusActive && !isDateActive) {
      return (
        <View style={[styles.badge, styles.badgeExpired]}>
          <Text style={styles.badgeText}>Hết hạn</Text>
        </View>
      );
    }
    
    // Status = 1 và còn trong thời gian hiệu lực
    return (
      <View style={[styles.badge, styles.badgeActive]}>
        <Text style={styles.badgeText}>Đang hoạt động</Text>
      </View>
    );
  };

  const renderPromotionItem = ({ item }) => (
    <TouchableOpacity 
      style={styles.promotionCard}
      onPress={() => navigation.navigate('PromotionDetail', { 
        promotionData: item
      })}
      activeOpacity={0.7}
    >
      {/* Header với badge */}
      <View style={styles.cardHeader}>
        <Text style={styles.promotionName} numberOfLines={2}>
          {item.name || 'Chương trình khuyến mãi'}
        </Text>
        {renderPromotionBadge(item)}
      </View>
      
      {/* Thông tin ngày tháng */}
      <View style={styles.dateContainer}>
        <View style={styles.dateRow}>
          <Text style={styles.dateLabel}>Mã CT:</Text>
          <Text style={styles.dateValueHighlight}>
            {item.code || 'N/A'}
          </Text>
        </View>
        <View style={styles.dateDivider} />
        <View style={styles.dateRow}>
          <Text style={styles.dateLabel}>Bắt đầu:</Text>
          <Text style={styles.dateValue}>
            {formatDate(item.date_range?.start)}
          </Text>
        </View>
        <View style={styles.dateDivider} />
        <View style={styles.dateRow}>
          <Text style={styles.dateLabel}>Kết thúc:</Text>
          <Text style={styles.dateValue}>
            {formatDate(item.date_range?.end)}
          </Text>
        </View>
      </View>

      {/* Thông tin chi tiết */}
      <View style={styles.infoContainer}>
        {item.isProductPromotion() && (
          <>
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Sản phẩm áp dụng:</Text>
              <Text style={styles.infoValue}>
                {item.details.getTotalItems()} sản phẩm
              </Text>
            </View>
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Điều kiện:</Text>
              <Text style={styles.infoValue}>
                {item.details.getTotalLevels()} cấp độ
              </Text>
            </View>
          </>
        )}
        
        {item.isTotalPromotion() && (
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Điều kiện hóa đơn:</Text>
            <Text style={styles.infoValue}>
              {item.details.getTotalLevels()} mức
            </Text>
          </View>
        )}

        {/* Scope info */}
        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>Phạm vi:</Text>
          <Text style={styles.infoValue}>
            {item.scope.label}
          </Text>
        </View>
      </View>

      <View style={styles.detailButton}>
        <Text style={styles.detailButtonText}>Xem chi tiết</Text>
      </View>
    </TouchableOpacity>
  );

  // Loading lần đầu
  if (loading && promotions.length === 0) {
    return (
      <SafeAreaView style={styles.container}>
        <StatusBar barStyle="light-content" backgroundColor="#2563EB" />
        <AppHeader
          title="Chương trình khuyến mãi"
          onBack={() => navigation.goBack()}
          showBack={true}
          backgroundColor={Colors.primary}
          titleColor="#FFF"
          height={60}
        />
        <View style={styles.centerContainer}>
          <ActivityIndicator size="large" color="#2563EB" />
          <Text style={styles.loadingText}>Đang tải...</Text>
        </View>
      </SafeAreaView>
    );
  }

  // Error state
  if (error && promotions.length === 0) {
    return (
      <SafeAreaView style={styles.container}>
        <StatusBar barStyle="light-content" backgroundColor="#2563EB" />
        <AppHeader
          title="Chương trình khuyến mãi"
          onBack={() => navigation.goBack()}
          showBack={true}
          backgroundColor={Colors.primary}
          titleColor="#FFF"
          height={60}
        />
        <View style={styles.centerContainer}>
          <Text style={styles.errorText}>{error}</Text>
          <TouchableOpacity 
            style={styles.retryButton}
            onPress={refresh}
          >
            <Text style={styles.retryButtonText}>Thử lại</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#2563EB" />
      
      {/* App Bar */}
      <AppHeader
        title="Chương trình khuyến mãi"
        onBack={() => navigation.goBack()}
        showBack={true}
        backgroundColor={Colors.primary}
        titleColor="#FFF"
        height={60}
      />

      {/* Tabs với Animated Background */}
      <View style={styles.tabWrapper}>
        <Animated.View
          style={[
            styles.animatedBackground,
            {
              width: TAB_WIDTH,
              transform: [{ translateX }],
            },
          ]}
        />

        <Animated.ScrollView
          ref={scrollViewRef}
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.tabsRow}
          scrollEventThrottle={16}
          onScroll={Animated.event(
            [{ nativeEvent: { contentOffset: { x: scrollX } } }],
            { useNativeDriver: false },
          )}
        >
          {tabs.map((tab, index) => {
            const isActive = activeTab === tab.key;
            return (
              <TouchableOpacity
                key={tab.key}
                style={[styles.tabItem, { width: TAB_WIDTH }]}
                onPress={() => handleTabPress(tab.key, index)}
                activeOpacity={0.8}
              >
                <Text style={[styles.tabText, isActive && styles.tabTextActive]}>
                  {tab.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </Animated.ScrollView>
      </View>

      {/* Promotion List */}
      <FlatList
        data={filteredPromotions}
        renderItem={renderPromotionItem}
        keyExtractor={(item) => item.id?.toString() || Math.random().toString()}
        contentContainerStyle={[
          styles.listContainer,
          filteredPromotions.length === 0 && styles.emptyListContainer
        ]}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={refresh}
            colors={['#2563EB']}
            tintColor="#2563EB"
          />
        }
        onEndReached={() => {
          if (hasMore && !loading) {
            fetchMore();
          }
        }}
        onEndReachedThreshold={0.5}
        ListFooterComponent={() => {
          if (loading && promotions.length > 0) {
            return (
              <View style={styles.footerLoader}>
                <ActivityIndicator size="small" color="#2563EB" />
              </View>
            );
          }
          return null;
        }}
        ListEmptyComponent={() => (
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyText}>
              Không có chương trình khuyến mãi nào
            </Text>
          </View>
        )}
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F5F5',
  },

  // TABS với Animation
  tabWrapper: {
    position: 'relative',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
    backgroundColor: '#F5F5F5',
  },
  animatedBackground: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    height: 44,
    backgroundColor: '#FFF',
    borderBottomWidth: 2,
    borderBottomColor: '#2563EB',
    zIndex: 0,
  },
  tabsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 44,
  },
  tabItem: {
    justifyContent: 'center',
    alignItems: 'center',
    height: 44,
    paddingHorizontal: 6,
    zIndex: 1,
  },
  tabText: {
    fontSize: 14,
    color: '#6B7280',
    fontWeight: '500',
  },
  tabTextActive: {
    color: '#2563EB',
    fontWeight: '600',
  },

  // List Container
  listContainer: {
    padding: 16,
  },
  emptyListContainer: {
    flexGrow: 1,
  },
  promotionCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  
  // Card Header
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 14,
  },
  promotionName: {
    flex: 1,
    fontSize: 16,
    fontWeight: '600',
    color: '#1F2937',
    lineHeight: 22,
    marginRight: 8,
  },
  
  // Badge
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    minWidth: 80,
    alignItems: 'center',
  },
  badgeActive: {
    backgroundColor: '#10B981', // Xanh lá - Đang hoạt động
  },
  badgeInactive: {
    backgroundColor: '#9CA3AF', // Xám - Ngừng áp dụng
  },
  badgeExpired: {
    backgroundColor: '#F59E0B', // Cam/Vàng - Hết hạn (thay vì đỏ)
  },
  badgeText: {
    color: '#FFF',
    fontSize: 10,
    fontWeight: '600',
  },
  
  // Date Container
  dateContainer: {
    backgroundColor: '#F9FAFB',
    borderRadius: 8,
    padding: 14,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  dateRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 4,
  },
  dateDivider: {
    height: 1,
    backgroundColor: '#E5E7EB',
    marginVertical: 8,
  },
  dateLabel: {
    fontSize: 13,
    color: '#6B7280',
    fontWeight: '500',
  },
  dateValue: {
    fontSize: 13,
    color: '#374151',
    fontWeight: '600',
  },
  dateValueHighlight: {
    fontSize: 13,
    color: '#2563EB',
    fontWeight: '700',
    letterSpacing: 0.3,
  },
  
  // Info Container
  infoContainer: {
    backgroundColor: '#F0F9FF',
    borderRadius: 8,
    padding: 12,
    marginBottom: 12,
    borderLeftWidth: 3,
    borderLeftColor: '#2563EB',
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  infoLabel: {
    fontSize: 12,
    color: '#6B7280',
    fontWeight: '500',
  },
  infoValue: {
    fontSize: 12,
    color: '#1F2937',
    fontWeight: '600',
  },
  
  detailButton: {
    backgroundColor: '#2563EB',
    borderRadius: 8,
    paddingVertical: 12,
    alignItems: 'center',
  },
  detailButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
  },

  // Loading & Error States
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  loadingText: {
    marginTop: 12,
    fontSize: 14,
    color: '#6B7280',
  },
  errorText: {
    fontSize: 14,
    color: '#DC2626',
    textAlign: 'center',
    marginBottom: 16,
  },
  retryButton: {
    backgroundColor: '#2563EB',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
  },
  retryButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 60,
  },
  emptyText: {
    fontSize: 14,
    color: '#9CA3AF',
    textAlign: 'center',
  },
  footerLoader: {
    paddingVertical: 20,
    alignItems: 'center',
  },
});

export default PromotionScreen;