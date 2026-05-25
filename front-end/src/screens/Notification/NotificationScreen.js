import React, { useState, useRef } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  StatusBar,
  ScrollView,
  Animated,
  Dimensions,
  FlatList,
  RefreshControl,
  ActivityIndicator,
  Modal,
  Pressable,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Icon from 'react-native-vector-icons/Ionicons';
import Colors from '../../style/Colors';
import AppHeader from '../../components/AppHeader';
import { useNavigation } from '@react-navigation/native';
import { useNotification } from '../../hooks/useNotification';
import { useCustomAlert } from '../../hooks/useCustomAlert';
import CustomAlert from '../../components/CustomAlert';

const { width } = Dimensions.get('window');
const TAB_WIDTH = width / 3;

export default function NotificationScreen() {
  const navigation = useNavigation();
  const {
    notifications,
    loading,
    refreshing,
    unreadCount,
    hasMore,
    onRefresh,
    loadMore,
    markAsRead,
    markAllAsRead,
    deleteAllRead,
    deleteNotification,
    getFilteredNotifications,
  } = useNotification();

  const { alertConfig, showAlert, hideAlert } = useCustomAlert();

  const [activeTab, setActiveTab] = useState('all');
  const [modalVisible, setModalVisible] = useState(false);
  const [selectedNotification, setSelectedNotification] = useState(null);
  const [settingsModalVisible, setSettingsModalVisible] = useState(false);

  const animatedValue = useRef(new Animated.Value(0 * TAB_WIDTH)).current;
  const scrollX = useRef(new Animated.Value(0)).current;
  const scrollViewRef = useRef(null);

  const tabs = [
    { id: 'all', label: 'Tất cả' },
    { id: 'order', label: 'Đơn hàng' },
    { id: 'promo', label: 'Khuyến mãi' },
  ];

  // Lọc thông báo theo tab
  const filteredNotifications = getFilteredNotifications(activeTab);

  const handleTabPress = (tabId, index) => {
    setActiveTab(tabId);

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

  // Xử lý khi nhấn vào thông báo
  const handleNotificationPress = async item => {
    // Đánh dấu đã đọc nếu chưa đọc
    if (true) {
      try {
        await markAsRead(item.id);
      } catch (error) {
        console.error('Error marking as read:', error);
        showAlert('Lỗi', 'Không thể cập nhật trạng thái\n Vui lòng thử lại', [
          { text: 'Đóng' },
        ]);
      }
    }

    // Navigate to detail
    navigation.navigate('NotificationDetail', {
      notificationId: item.id,
    });
  };

  // Xử lý khi nhấn icon 3 chấm
  const handleOptionsPress = (item, event) => {
    event.stopPropagation();
    setSelectedNotification(item);
    setModalVisible(true);
  };

  // Xử lý đánh dấu đã đọc
  const handleMarkAsRead = async () => {
    if (!selectedNotification) return;

    setModalVisible(false);

    try {
      await markAsRead(selectedNotification.id);
      setSelectedNotification(null);

      showAlert('Thành công', 'Đã đánh dấu thông báo là đã đọc', [
        { text: 'OK' },
      ]);
    } catch (error) {
      console.error('Error marking as read:', error);
      showAlert('Lỗi', 'Không thể cập nhật trạng thái\n Vui lòng thử lại', [
        { text: 'Đóng' },
      ]);
    }
  };

  // Xử lý xóa thông báo
  const handleDeleteNotification = () => {
    if (!selectedNotification) return;

    setModalVisible(false);

    showAlert('Xác nhận xóa', 'Bạn có chắc chắn muốn xóa thông báo này?', [
      {
        text: 'Hủy',
        style: 'cancel',
      },
      {
        text: 'Xóa',
        onPress: async () => {
          try {
            await deleteNotification(selectedNotification.id);
            setSelectedNotification(null);

            showAlert('Thành công', 'Đã xóa thông báo', [{ text: 'OK' }]);
          } catch (error) {
            console.error('Error deleting notification:', error);
            showAlert('Lỗi', 'Không thể xóa thông báo. Vui lòng thử lại.', [
              { text: 'Đóng' },
            ]);
          }
        },
      },
    ]);
  };

  // Xử lý đánh dấu tất cả đã đọc
  const handleMarkAllAsRead = async () => {
    setSettingsModalVisible(false);

    try {
      await markAllAsRead();
      showAlert('Thành công', 'Đã đánh dấu tất cả thông báo là đã đọc', [
        { text: 'OK' },
      ]);
    } catch (error) {
      console.error('Error marking all as read:', error);
      showAlert('Lỗi', 'Không thể cập nhật trạng thái\n Vui lòng thử lại', [
        { text: 'Đóng' },
      ]);
    }
  };

  // Xử lý xóa tất cả đã đọc
  const handleDeleteAllRead = () => {
    setSettingsModalVisible(false);

    showAlert(
      'Xác nhận xóa',
      'Bạn có chắc chắn muốn xóa tất cả thông báo đã đọc?',
      [
        {
          text: 'Hủy',
          style: 'cancel',
        },
        {
          text: 'Xóa',
          
          onPress: async () => {
            try {
              await deleteAllRead();
              showAlert('Thành công', 'Đã xóa tất cả thông báo đã đọc', [
                { text: 'OK' },
              ]);
            } catch (error) {
              console.error('Error deleting all read:', error);
              showAlert('Lỗi', 'Không thể xóa thông báo. Vui lòng thử lại.', [
                { text: 'Đóng' },
              ]);
            }
          },
        },
      ],
    );
  };

  // Get icon config based on type
  const getIconConfig = type => {
    const configs = {
      order_confirmed: {
        icon: 'checkmark-circle-outline',
        color: '#16A34A', // green-600
        bg: '#DCFCE7', // green-100
      },

      order_processing: {
        icon: 'sync-outline', // thể hiện đang xử lý
        color: '#2563EB', // blue-600
        bg: '#DBEAFE', // blue-100
      },

      order_shipping: {
        icon: 'cube-outline', // chuẩn hơn car (logistics)
        color: '#1D4ED8', // blue-700
        bg: '#E0E7FF', // indigo-100
      },

      order_completed: {
        icon: 'checkmark-done-outline',
        color: '#15803D', // green-700
        bg: '#ECFDF5', // green-50
      },

      order_failed: {
        icon: 'close-circle-outline',
        color: '#DC2626', // red-600
        bg: '#FEE2E2', // red-100
      },

      payment_partial: {
        icon: 'wallet-outline',
        color: '#EA580C', // orange-600
        bg: '#FFEDD5', // orange-100
      },

      payment_paid: {
        icon: 'cash-outline',
        color: '#059669', // emerald-600
        bg: '#D1FAE5', // emerald-100
      },

      system: {
        icon: 'alert-circle-outline',
        color: '#6B7280', // gray-500
        bg: '#F3F4F6', // gray-100
      },

      promotion: {
        icon: 'gift-outline',
        color: '#D97706', // amber-600
        bg: '#FEF3C7', // amber-100
      },
    };

    return configs[type] || configs.system;
  };

  // Render từng item thông báo
  const renderNotificationItem = ({ item }) => {
    const iconConfig = getIconConfig(item.type);
    const isUnread = item.isRead === 0;

    return (
      <TouchableOpacity
        style={styles.notificationCard}
        activeOpacity={0.7}
        onPress={() => handleNotificationPress(item)}
      >
        <View
          style={[
            styles.notificationContent,
            isUnread && styles.notificationContentUnread,
          ]}
        >
          {/* Icon bên trái */}
          <View
            style={[
              styles.notificationIcon,
              { backgroundColor: iconConfig.bg },
            ]}
          >
            <Icon name={iconConfig.icon} size={24} color={iconConfig.color} />
          </View>

          {/* Nội dung text */}
          <View style={styles.notificationText}>
            <View style={styles.notificationHeader}>
              <Text style={styles.notificationTitle} numberOfLines={2}>
                {item.title}
              </Text>

      
              {console.log ('Notification Item:', item.data)}

              <View style={styles.headerRight}>
                {isUnread && <View style={styles.unreadDot} />}

                {/* Icon 3 chấm ngang */}
                <TouchableOpacity
                  style={styles.optionsButton}
                  onPress={e => handleOptionsPress(item, e)}
                  activeOpacity={0.6}
                >
                  <Icon name="ellipsis-horizontal" size={20} color="#9CA3AF" />
                </TouchableOpacity>
              </View>
            </View>

            <Text style={styles.notificationMessage} numberOfLines={2}>
              {item.body}
            </Text>

            <View style={styles.notificationFooter}>
              <Icon name="time-outline" size={12} color="#9CA3AF" />
              <Text style={styles.notificationTime}>
                {item.getRelativeTime()}
              </Text>
            </View>
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  // Footer loading indicator
  const renderFooter = () => {
    if (!hasMore || activeTab !== 'all') return null;

    return (
      <View style={styles.footerLoader}>
        <ActivityIndicator size="small" color={Colors.primary} />
        <Text style={styles.footerText}>Đang tải thêm...</Text>
      </View>
    );
  };

  // Empty state
  const renderEmptyState = () => {
    if (loading && notifications.length === 0) {
      return (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={Colors.primary} />
          <Text style={styles.loadingText}>Đang tải thông báo...</Text>
        </View>
      );
    }

    return (
      <View style={styles.emptyState}>
        <View style={styles.emptyIconContainer}>
          <Icon name="notifications-outline" size={72} color="#60a5fa" />
        </View>
        <Text style={styles.emptyTitle}>
          {activeTab === 'all'
            ? 'Chưa có thông báo'
            : activeTab === 'order'
            ? 'Chưa có thông báo đơn hàng'
            : 'Chưa có thông báo khuyến mãi'}
        </Text>
        <Text style={styles.emptySubtitle}>
          {activeTab === 'all'
            ? 'Các thông báo của bạn sẽ xuất hiện ở đây'
            : `Các thông báo ${
                activeTab === 'order' ? 'đơn hàng' : 'khuyến mãi'
              } sẽ xuất hiện ở đây`}
        </Text>
        <TouchableOpacity
          style={styles.emptyButton}
          onPress={() => navigation.navigate('MainTabs', { screen: 'Home' })}
        >
          <Text style={styles.emptyButtonText}>Khám phá ngay</Text>
        </TouchableOpacity>
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor={Colors.primary} />

      {/* Header */}
      <AppHeader
        title="Thông báo"
        onBack={() => navigation.goBack()}
        showBack={true}
        backgroundColor={Colors.primary}
        titleColor="#FFF"
        height={60}
        rightNode={
          <View style={styles.headerRight}>
            <TouchableOpacity
              style={styles.settingsButton}
              onPress={() => setSettingsModalVisible(true)}
              activeOpacity={0.7}
            >
              <Icon name="settings-outline" size={24} color="#FFF" />
            </TouchableOpacity>
          </View>
        }
      />

      {/* TABS với animated background + border bottom */}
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
            const isActive = activeTab === tab.id;
            return (
              <TouchableOpacity
                key={tab.id}
                style={[styles.tabItem, { width: TAB_WIDTH }]}
                onPress={() => handleTabPress(tab.id, index)}
                activeOpacity={0.8}
              >
                <Text
                  style={[styles.tabText, isActive && styles.tabTextActive]}
                >
                  {tab.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </Animated.ScrollView>
      </View>

      {/* Content - Empty state hoặc Danh sách thông báo */}
      {filteredNotifications.length === 0 ? (
        <ScrollView
          contentContainerStyle={styles.contentContainer}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              colors={[Colors.primary]}
              tintColor={Colors.primary}
            />
          }
        >
          {renderEmptyState()}
        </ScrollView>
      ) : (
        <FlatList
          data={filteredNotifications}
          renderItem={renderNotificationItem}
          keyExtractor={item => item.id.toString()}
          contentContainerStyle={styles.notificationsList}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              colors={[Colors.primary]}
              tintColor={Colors.primary}
            />
          }
          onEndReached={() => {
            if (activeTab === 'all') {
              loadMore();
            }
          }}
          onEndReachedThreshold={0.3}
          ListFooterComponent={renderFooter}
        />
      )}

      {/* Modal Tùy chọn */}
      <Modal
        animationType="slide"
        transparent={true}
        visible={modalVisible}
        onRequestClose={() => setModalVisible(false)}
      >
        <Pressable
          style={styles.modalOverlay}
          onPress={() => setModalVisible(false)}
        >
          <Pressable
            style={styles.modalContent}
            onPress={e => e.stopPropagation()}
          >
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Tùy chọn</Text>
              <TouchableOpacity
                onPress={() => setModalVisible(false)}
                style={styles.closeButton}
              >
                <Icon name="close" size={24} color="#6B7280" />
              </TouchableOpacity>
            </View>

            <View style={styles.modalBody}>
              {/* Đánh dấu đã đọc */}
              <TouchableOpacity
                style={styles.modalOption}
                onPress={handleMarkAsRead}
                activeOpacity={0.7}
              >
                <Icon name="checkmark-outline" size={22} color="#111827" />
                <Text style={styles.modalOptionText}>Đánh dấu đã đọc</Text>
              </TouchableOpacity>

              {/* Xóa thông báo */}
              <TouchableOpacity
                style={styles.modalOption}
                onPress={handleDeleteNotification}
                activeOpacity={0.7}
              >
                <Icon name="trash-outline" size={22} color="#111827" />
                <Text
                  style={[styles.modalOptionText, styles.modalOptionTextDanger]}
                >
                  Xóa thông báo
                </Text>
              </TouchableOpacity>
            </View>
          </Pressable>
        </Pressable>
      </Modal>

      {/* Settings Modal */}
      <Modal
        animationType="slide"
        transparent={true}
        visible={settingsModalVisible}
        onRequestClose={() => setSettingsModalVisible(false)}
      >
        <Pressable
          style={styles.modalOverlay}
          onPress={() => setSettingsModalVisible(false)}
        >
          <Pressable
            style={styles.modalContent}
            onPress={e => e.stopPropagation()}
          >
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Cài đặt</Text>
              <TouchableOpacity
                onPress={() => setSettingsModalVisible(false)}
                style={styles.closeButton}
              >
                <Icon name="close" size={24} color="#6B7280" />
              </TouchableOpacity>
            </View>

            <View style={styles.modalBody}>
              {/* Đánh dấu tất cả đã đọc */}
              <TouchableOpacity
                style={styles.modalOption}
                onPress={handleMarkAllAsRead}
                activeOpacity={0.7}
              >
                <Icon name="checkmark-done-outline" size={22} color="#111827" />
                <Text style={styles.modalOptionText}>
                  Đánh dấu tất cả đã đọc
                </Text>
              </TouchableOpacity>

              {/* Xóa tất cả đã đọc */}
              <TouchableOpacity
                style={styles.modalOption}
                onPress={handleDeleteAllRead}
                activeOpacity={0.7}
              >
                <Icon name="trash-outline" size={22} color="#111827" />
                <Text
                  style={[styles.modalOptionText, styles.modalOptionTextDanger]}
                >
                  Xóa tất cả đã đọc
                </Text>
              </TouchableOpacity>
            </View>
          </Pressable>
        </Pressable>
      </Modal>

      {/* Custom Alert - Must be rendered last with high zIndex */}
      {alertConfig.visible && (
        <View style={styles.alertWrapper}>
          <CustomAlert
            visible={alertConfig.visible}
            title={alertConfig.title}
            message={alertConfig.message}
            buttons={alertConfig.buttons}
            onDismiss={hideAlert}
          />
        </View>
      )}
    </SafeAreaView>
  );
}
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F3F4F6',
  },

  // Header Right
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  settingsButton: {
    padding: 8,
    borderRadius: 20,
  },

  // Unread Badge
  unreadBadge: {
    backgroundColor: '#EF4444',
    minWidth: 24,
    height: 24,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 6,
  },
  unreadBadgeText: {
    color: '#FFF',
    fontSize: 12,
    fontWeight: '600',
  },

  // TABS
  tabWrapper: {
    position: 'relative',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
    backgroundColor: '#F3F4F6',
  },
  animatedBackground: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    height: 44,
    backgroundColor: '#FFF',
    borderBottomWidth: 2,
    borderBottomColor: Colors.primary,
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
    color: Colors.primary,
    fontWeight: '600',
  },

  // LOADING
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 60,
  },
  loadingText: {
    marginTop: 12,
    fontSize: 14,
    color: '#6B7280',
  },

  // EMPTY STATE
  contentContainer: {
    flexGrow: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 32,
  },
  emptyState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 0,
  },
  emptyIconContainer: {
    width: 140,
    height: 140,
    borderRadius: 70,
    backgroundColor: '#e0f2fe',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 24,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 6,
  },
  emptySubtitle: {
    fontSize: 14,
    color: '#6B7280',
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 20,
  },
  emptyButton: {
    backgroundColor: Colors.primary,
    paddingHorizontal: 28,
    paddingVertical: 12,
    borderRadius: 999,
  },
  emptyButtonText: {
    color: '#FFF',
    fontSize: 15,
    fontWeight: '600',
  },

  // NOTIFICATIONS LIST
  notificationsList: {
    padding: 16,
    paddingBottom: 24,
  },

  // Wrapper card
  notificationCard: {
    marginBottom: 12,
  },

  // Content container
  notificationContent: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFF',
    borderRadius: 12,
    padding: 12,

    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 3,
    elevation: 2,

    borderLeftWidth: 3,
    borderLeftColor: 'transparent',
  },

  notificationContentUnread: {
    backgroundColor: '#F0F9FF',
    borderLeftColor: Colors.primary,
  },

  // Notification Icon
  notificationIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },

  // Notification Text
  notificationText: {
    flex: 1,
  },
  notificationHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  notificationTitle: {
    flex: 1,
    fontSize: 14,
    fontWeight: '600',
    color: '#111827',
    lineHeight: 18,
    marginRight: 8,
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  unreadDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: Colors.primary,
  },
  notificationMessage: {
    fontSize: 13,
    color: '#6B7280',
    lineHeight: 18,
    marginBottom: 6,
  },
  notificationFooter: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  notificationTime: {
    fontSize: 11,
    color: '#9CA3AF',
    marginLeft: 4,
  },

  // Options Button (3 chấm)
  optionsButton: {
    width: 28,
    height: 28,
    justifyContent: 'center',
    alignItems: 'center',
  },

  // Footer Loader
  footerLoader: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 16,
  },
  footerText: {
    marginLeft: 8,
    fontSize: 13,
    color: '#6B7280',
  },

  // MODAL STYLES
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: '#FFF',
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    paddingBottom: 24,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  modalTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
    flex: 1,
    textAlign: 'center',
    marginLeft: 28,
  },
  closeButton: {
    width: 28,
    height: 28,
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalBody: {
    paddingTop: 4,
  },
  modalOption: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 14,
    gap: 10,
  },
  modalOptionText: {
    fontSize: 15,
    color: '#111827',
    fontWeight: '500',
  },
});
