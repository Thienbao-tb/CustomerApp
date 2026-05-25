import React, {
  useState,
  useRef,
  useEffect,
  useCallback,
  useMemo,
} from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  FlatList,
  TouchableOpacity,
  StatusBar,
  Modal,
  Animated,
  Dimensions,
  Easing,
  Image,
  BackHandler,
  ToastAndroid,
  Platform,
  Alert,
  Linking,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Icon from 'react-native-vector-icons/Ionicons';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import Colors from '../../style/Colors';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { useNotification } from '../../hooks/useNotification';
import { API_CONFIG,X_API_KEY } from '../../constant/ApiConfig';
import { AuthService } from '../../services/authService';
import { DeviceService } from '../../services/deviceService';
import useCart from '../../hooks/useCart';
import { useCustomAlert } from '../../hooks/useCustomAlert';
import CustomAlert from '../../components/CustomAlert';
import ProductPurchaseModal from '../../components/ProductPurchaseModal';
import Logo from '../../assets/images/logo/kimdo.png';
import { resolveProductImageSource } from '../../utils/productImage';

const { width } = Dimensions.get('window');
const PROMOTION_SLIDE_WIDTH = width - 80;
const PROMOTION_SINGLE_SLIDE_WIDTH = width - 32;
const PROMOTION_SLIDE_SPACING = 12;
const PROMOTION_AUTO_PLAY_INTERVAL = 6000;
const PROMOTION_AUTO_SCROLL_DURATION = 1400;
const HOME_PROMOTION_MEDIA_BASE_URL = API_CONFIG.BASE_URL.replace(/\/api\/?$/, '');

const getPromotionSlideWidth = totalSlides =>
  totalSlides === 1 ? PROMOTION_SINGLE_SLIDE_WIDTH : PROMOTION_SLIDE_WIDTH;

const getPromotionSlideStep = totalSlides =>
  getPromotionSlideWidth(totalSlides) + PROMOTION_SLIDE_SPACING;

const getPromotionSlideSidePadding = totalSlides =>
  (width - getPromotionSlideWidth(totalSlides)) / 2;

const getPromotionRenderedIndex = (actualIndex, totalSlides) =>
  totalSlides > 1 ? actualIndex + 1 : actualIndex;

const getPromotionActualIndex = (renderedIndex, totalSlides) => {
  if (totalSlides <= 1) {
    return 0;
  }

  if (renderedIndex <= 0) {
    return totalSlides - 1;
  }

  if (renderedIndex >= totalSlides + 1) {
    return 0;
  }

  return renderedIndex - 1;
};

const getNormalizedPromotionRenderedIndex = (renderedIndex, totalSlides) => {
  if (totalSlides <= 1) {
    return 0;
  }

  if (renderedIndex <= 0) {
    return totalSlides;
  }

  if (renderedIndex >= totalSlides + 1) {
    return 1;
  }

  return renderedIndex;
};

const resolveHomePromotionThumbnail = value => {
  if (!value) {
    return null;
  }

  const trimmedValue = String(value).trim();
  if (!trimmedValue) {
    return null;
  }

  if (/^https?:\/\//i.test(trimmedValue)) {
    return trimmedValue
      .replace(/^https?:\/\/127\.0\.0\.1:8000/i, HOME_PROMOTION_MEDIA_BASE_URL)
      .replace(/^https?:\/\/localhost:8000/i, HOME_PROMOTION_MEDIA_BASE_URL);
  }

  return `${HOME_PROMOTION_MEDIA_BASE_URL}/${trimmedValue.replace(/^\/+/, '')}`;
};

const HomeScreen = () => {
  const [drawerVisible, setDrawerVisible] = useState(false);
  const drawerAnimation = useRef(new Animated.Value(0)).current;
  const navigation = useNavigation();

  const [pharmacyName, setPharmacyName] = useState('');
  const [appVersion, setAppVersion] = useState('');
  const { unreadCount, fetchUnreadCount } = useNotification();

  // State cho sản phẩm thường mua
  const [frequentProducts, setFrequentProducts] = useState([]);
  const [loadingProducts, setLoadingProducts] = useState(false);
  const [customerId, setCustomerId] = useState(null);

  // State cho đơn hàng gần đây
  const [recentOrders, setRecentOrders] = useState([]);
  const [loadingOrders, setLoadingOrders] = useState(false);

  // State cho slider khuyến mãi ở home
  const [homePromotions, setHomePromotions] = useState([]);
  const [loadingHomePromotions, setLoadingHomePromotions] = useState(false);
  const [promotionSliderIndex, setPromotionSliderIndex] = useState(0);

  // State cho pull-to-refresh
  const [refreshing, setRefreshing] = useState(false);

  // State cho modal chọn mua
  const [productModalVisible, setProductModalVisible] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [quantity, setQuantity] = useState(1);
  const [addingToCart, setAddingToCart] = useState(false);

  const { addToCart } = useCart();
  const { alertConfig, showAlert, hideAlert } = useCustomAlert();
  const backPressCount = useRef(0);
  const backPressTimer = useRef(null);
  const [showExitMessage, setShowExitMessage] = useState(false);
  const exitMessageTimer = useRef(null);
  const promotionSliderRef = useRef(null);
  const promotionAutoPlayTimer = useRef(null);
  const promotionCurrentIndexRef = useRef(0);
  const promotionActiveIndexRef = useRef(0);
  const promotionScrollOffsetRef = useRef(0);
  const promotionScrollAnimation = useRef(new Animated.Value(0)).current;
  const promotionSlideWidth = getPromotionSlideWidth(homePromotions.length);
  const promotionSlideStep = getPromotionSlideStep(homePromotions.length);
  const promotionSlideSidePadding = getPromotionSlideSidePadding(
    homePromotions.length,
  );
  const promotionCarouselItems = useMemo(() => {
    if (homePromotions.length === 0) {
      return [];
    }

    const normalizedItems = homePromotions.map((promotion, index) => ({
      ...promotion,
      __carouselKey: `promotion-${promotion.id ?? index}-${index}`,
      __originalIndex: index,
    }));

    if (homePromotions.length === 1) {
      return normalizedItems;
    }

    const firstPromotion = normalizedItems[0];
    const lastPromotion = normalizedItems[normalizedItems.length - 1];

    return [
      {
        ...lastPromotion,
        __carouselKey: `promotion-clone-head-${lastPromotion.id ?? 'last'}`,
      },
      ...normalizedItems,
      {
        ...firstPromotion,
        __carouselKey: `promotion-clone-tail-${firstPromotion.id ?? 'first'}`,
      },
    ];
  }, [homePromotions]);

  useEffect(() => {
    loadCustomerInfo();
    loadAppVersion();
    loadHomePromotions(true);
  }, []);

  useEffect(() => {
    const listenerId = promotionScrollAnimation.addListener(({ value }) => {
      promotionScrollOffsetRef.current = value;
      if (promotionSliderRef.current?.scrollToOffset) {
        promotionSliderRef.current.scrollToOffset({
          offset: value,
          animated: false,
        });
        return;
      }

      promotionSliderRef.current?.scrollTo({
        x: value,
        animated: false,
      });
    });

    return () => {
      promotionScrollAnimation.removeListener(listenerId);
      promotionScrollAnimation.stopAnimation();
    };
  }, [promotionScrollAnimation]);

  useFocusEffect(
    React.useCallback(() => {
      fetchUnreadCount();
      loadCustomerInfo();
      loadFrequentlyPurchased();
      loadRecentOrders();
      loadHomePromotions(homePromotions.length === 0);
    }, [fetchUnreadCount, homePromotions.length]),
  );

  const clearPromotionAutoPlay = useCallback(() => {
    if (promotionAutoPlayTimer.current) {
      clearInterval(promotionAutoPlayTimer.current);
      promotionAutoPlayTimer.current = null;
    }
  }, []);

  const stopPromotionScrollAnimation = useCallback(() => {
    promotionScrollAnimation.stopAnimation(currentValue => {
      promotionScrollOffsetRef.current = currentValue;
      promotionScrollAnimation.setValue(currentValue);
    });
  }, [promotionScrollAnimation]);

  const setPromotionActiveIndex = useCallback(index => {
    promotionActiveIndexRef.current = index;
    setPromotionSliderIndex(index);
  }, []);

  const resetPromotionSliderPosition = useCallback(
    (renderedIndex, totalSlides, shouldDefer = false) => {
      const targetOffset = renderedIndex * getPromotionSlideStep(totalSlides);
      const applyScroll = () => {
        if (promotionSliderRef.current?.scrollToOffset) {
          promotionSliderRef.current.scrollToOffset({
            offset: targetOffset,
            animated: false,
          });
          return;
        }

        promotionSliderRef.current?.scrollTo({
          x: targetOffset,
          animated: false,
        });
      };

      promotionCurrentIndexRef.current = renderedIndex;
      promotionScrollOffsetRef.current = targetOffset;
      promotionScrollAnimation.setValue(targetOffset);

      if (shouldDefer) {
        requestAnimationFrame(applyScroll);
        return;
      }

      applyScroll();
    },
    [promotionScrollAnimation],
  );

  const startPromotionAutoPlay = useCallback(() => {
    clearPromotionAutoPlay();

    if (homePromotions.length <= 1) {
      return;
    }

    promotionAutoPlayTimer.current = setInterval(() => {
      const nextRenderedIndex = promotionCurrentIndexRef.current + 1;
      const nextActualIndex = getPromotionActualIndex(
        nextRenderedIndex,
        homePromotions.length,
      );
      const targetOffset = nextRenderedIndex * promotionSlideStep;

      promotionCurrentIndexRef.current = nextRenderedIndex;
      setPromotionActiveIndex(nextActualIndex);

      promotionScrollAnimation.stopAnimation(currentValue => {
        promotionScrollOffsetRef.current = currentValue;
        promotionScrollAnimation.setValue(currentValue);

        Animated.timing(promotionScrollAnimation, {
          toValue: targetOffset,
          duration: PROMOTION_AUTO_SCROLL_DURATION,
          easing: Easing.inOut(Easing.cubic),
          useNativeDriver: false,
        }).start(({ finished }) => {
          if (finished) {
            promotionScrollOffsetRef.current = targetOffset;

            const normalizedRenderedIndex =
              getNormalizedPromotionRenderedIndex(
                nextRenderedIndex,
                homePromotions.length,
              );

            if (normalizedRenderedIndex !== nextRenderedIndex) {
              resetPromotionSliderPosition(
                normalizedRenderedIndex,
                homePromotions.length,
              );
            }
          }
        });
      });
    }, PROMOTION_AUTO_PLAY_INTERVAL);
  }, [
    clearPromotionAutoPlay,
    homePromotions.length,
    promotionScrollAnimation,
    promotionSlideStep,
    resetPromotionSliderPosition,
    setPromotionActiveIndex,
  ]);

  useFocusEffect(
    React.useCallback(() => {
      startPromotionAutoPlay();

      return () => {
        clearPromotionAutoPlay();
      };
    }, [startPromotionAutoPlay, clearPromotionAutoPlay]),
  );

  // Status config cho đơn hàng
  const STATUS_CONFIGS = {
    draft: {
      label: 'Đơn tạm',
      color: '#8B5CF6',
      bgColor: '#F5F3FF',
      icon: 'document-text-outline',
    },
    new: {
      label: 'Đơn mới',
      color: '#3B82F6',
      bgColor: '#EFF6FF',
      icon: 'receipt-outline',
    },
    processing: {
      label: 'Đang xử lý',
      color: '#F59E0B',
      bgColor: '#FEF3C7',
      icon: 'time-outline',
    },
    shipping: {
      label: 'Đang giao',
      color: '#8B5CF6',
      bgColor: '#F3E8FF',
      icon: 'bicycle-outline',
    },
    delivered: {
      label: 'Thành công',
      color: '#10B981',
      bgColor: '#D1FAE5',
      icon: 'checkmark-circle-outline',
    },
    cancelled: {
      label: 'Thất bại',
      color: '#EF4444',
      bgColor: '#FEE2E2',
      icon: 'close-circle-outline',
    },
  };

  // Format datetime cho đơn hàng
  const formatDateTime = dateString => {
    const date = new Date(dateString);
    const dateStr = date.toLocaleDateString('vi-VN');
    const timeStr = date.toLocaleTimeString('vi-VN', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    });
    return `${dateStr} ${timeStr}`;
  };

  // Hàm lấy danh sách đơn hàng gần đây
  const loadRecentOrders = async () => {
    try {
      setLoadingOrders(true);
      const token = await AuthService.getAuthToken();
      if (!token) {
        console.log('No auth token, skip loading recent orders');
        return;
      }

      const url = `${API_CONFIG.HOME.NEW_ORDERS}`;
      console.log('Fetching recent orders from:', url);

      const response = await fetch(url, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
      });

      console.log('Debug: response value', response);

      if (response.status === 401) {
        console.log('Token expired');
        return;
      }

      const result = await response.json();
      console.log('Recent orders response:', result);

      if (result.success) {
        const fetchedOrders = result.data.orders || [];

        // Transform orders giống như OrdersScreen
        const transformedOrders = fetchedOrders
          .map(order => {
            if (order.order_type === 'customer') {
              const isCountdownExpired = order.scheduled_sync_at
                ? new Date(order.scheduled_sync_at) <= new Date()
                : false;

              return {
                id: order.id.toString(),
                rawId: order.id,
                orderType: 'customer',
                status: order.sync_status === 'pending' ? 'draft' : 'new',
                date: formatDateTime(order.created_at),
                total:
                  order.items?.reduce((sum, item) => {
                    return (
                      sum +
                      parseFloat(item.quantity) * parseFloat(item.unit_price)
                    );
                  }, 0) || 0,
                itemCount: order.items?.length || 0,
                reference_no:
                  order.erp_reference_no || order.reference_no || order.id,
              };
            }

            if (order.is_synced) {
              const statusMap = {
                pending: 'processing',
                delivering: 'shipping',
                completed: 'delivered',
                failed: 'cancelled',
                delivery_failed: 'cancelled',
              };

              return {
                id: order.reference_no || order.id.toString(),
                rawId: order.id,
                orderType: 'erp',
                reference_no: order.reference_no || order.id.toString(),
                status: statusMap[order.sale_status] || 'processing',
                date: formatDateTime(order.date || order.created_at),
                total: parseFloat(order.grand_total || 0),
                itemCount:
                  order.items?.filter(item => item.gift_id === 0).length || 0,
              };
            }

            return null;
          })
          .filter(Boolean);

        setRecentOrders(transformedOrders);
        
      }
    } catch (error) {
      console.error('Error loading recent orders:', error);
    } finally {
      setLoadingOrders(false);
    }
  };

  // Xử lý nút back
  useFocusEffect(
    React.useCallback(() => {
      const backAction = () => {
        if (backPressCount.current === 1) {
          if (Platform.OS === 'ios') {
            Alert.alert('Thoát ứng dụng', 'Bạn có chắc muốn thoát?', [
              { text: 'Hủy', style: 'cancel' },
              { text: 'Thoát', onPress: () => BackHandler.exitApp() },
            ]);
          } else {
            BackHandler.exitApp();
          }
          return true;
        } else {
          backPressCount.current = 1;

          if (Platform.OS === 'android') {
            ToastAndroid.show(
              'Nhấn back thêm 1 lần nữa để thoát',
              ToastAndroid.SHORT,
            );
          } else {
            setShowExitMessage(true);
            if (exitMessageTimer.current) {
              clearTimeout(exitMessageTimer.current);
            }
            exitMessageTimer.current = setTimeout(() => {
              setShowExitMessage(false);
            }, 2000);
          }

          if (backPressTimer.current) {
            clearTimeout(backPressTimer.current);
          }
          backPressTimer.current = setTimeout(() => {
            backPressCount.current = 0;
          }, 2000);

          return true;
        }
      };

      const backHandler = BackHandler.addEventListener(
        'hardwareBackPress',
        backAction,
      );

      return () => {
        backHandler.remove();
        if (backPressTimer.current) {
          clearTimeout(backPressTimer.current);
        }
        if (exitMessageTimer.current) {
          clearTimeout(exitMessageTimer.current);
        }
      };
    }, []),
  );

  const loadCustomerInfo = async () => {
    try {
      const customerInfo = await AuthService.getCustomerInfo();
      if (customerInfo) {
        const displayName =
          customerInfo.name || customerInfo.company || 'Nhà thuốc';
        setPharmacyName(displayName.trim());

        // Lưu customer_id để dùng cho API
        if (customerInfo.id) {
          setCustomerId(customerInfo.id);
        }
      }
    } catch (error) {
      console.error('Error loading customer info:', error);
      setPharmacyName('Nhà thuốc');
    }
  };

  const loadAppVersion = async () => {
    try {
      const deviceInfo = await DeviceService.getDeviceInfo();
      if (deviceInfo && deviceInfo.app_version) {
        setAppVersion(deviceInfo.app_version);
      } else {
        setAppVersion('1.0.0');
      }
    } catch (error) {
      console.error('Error loading app version:', error);
      setAppVersion('1.0.0');
    }
  };

  const loadHomePromotions = useCallback(async (showLoader = false) => {
    try {
      if (showLoader) {
        setLoadingHomePromotions(true);
      }

      const token = await AuthService.getAuthToken();
      const headers = {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      };

      const response = await fetch(API_CONFIG.PROMOTION_TEXT.LIST, {
        method: 'GET',
        headers,
      });

      const contentType = response.headers.get('content-type') || '';
      if (!contentType.includes('application/json')) {
        const responseText = await response.text();
        throw new Error(responseText || 'Server trả về dữ liệu không hợp lệ');
      }

      const result = await response.json();
      if (!response.ok || result?.success === false) {
        throw new Error(result?.message || 'Không thể tải khuyến mãi trang chủ');
      }

      const promotions = (Array.isArray(result?.data) ? result.data : [])
        .map(item => {
          const normalizedThumbnail = resolveHomePromotionThumbnail(
            item?.thumbnail_url ||
              item?.image_url ||
              item?.thumbnail ||
              item?.image ||
              item?.thumb ||
              null,
          );

          return {
            ...item,
            thumbnail_url: normalizedThumbnail,
          };
        })
        .filter(
          item => Number(item?.is_show_home) === 1 && Boolean(item?.thumbnail_url),
        );

      const nextActualIndex =
        promotions.length === 0
          ? 0
          : Math.min(promotionActiveIndexRef.current, promotions.length - 1);
      const nextRenderedIndex = getPromotionRenderedIndex(
        nextActualIndex,
        promotions.length,
      );

      setHomePromotions(promotions);
      setPromotionActiveIndex(nextActualIndex);
      resetPromotionSliderPosition(nextRenderedIndex, promotions.length, true);
    } catch (error) {
      console.error('Error loading home promotions:', error);

      if (showLoader) {
        setHomePromotions([]);
        promotionCurrentIndexRef.current = 0;
        promotionActiveIndexRef.current = 0;
        promotionScrollOffsetRef.current = 0;
        promotionScrollAnimation.setValue(0);
        setPromotionSliderIndex(0);
      }
    } finally {
      if (showLoader) {
        setLoadingHomePromotions(false);
      }
    }
  }, [promotionScrollAnimation, resetPromotionSliderPosition, setPromotionActiveIndex]);

  // ✅ Hàm lấy danh sách sản phẩm thường mua (với log debug)
  const loadFrequentlyPurchased = async () => {
    try {
      setLoadingProducts(true);
      console.log(
        '🔍 [FrequentlyPurchased] Bắt đầu load sản phẩm thường mua...',
      );

      // Lấy customer_id từ AuthService
      const customerInfo = await AuthService.getCustomerInfo();

      if (!customerInfo || !customerInfo.id) {
        setFrequentProducts([]);
        setLoadingProducts(false);
        return;
      }

      const customer_id = customerInfo.id;
      console.log('🆔 [FrequentlyPurchased] Customer ID:', customer_id);

      // Call API
      const apiUrl = API_CONFIG.HOME.TOP_PRODUCTS(customer_id);
      console.log('🌐 [FrequentlyPurchased] API URL:', apiUrl);

      const response = await fetch(apiUrl, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          'X-API-KEY': X_API_KEY,
        },
      });

      console.log('📡 [FrequentlyPurchased] Response status:', response.status);

      const result = await response.json();

      if (result.status === 'success' && result.data) {
        console.log(
          '✅ [FrequentlyPurchased] Tìm thấy',
          result.data.length,
          'sản phẩm',
        );
        setFrequentProducts(result.data);
      } else {
        console.warn(
          '⚠️ [FrequentlyPurchased] API không trả về dữ liệu hoặc lỗi:',
          result,
        );
        setFrequentProducts([]);
      }
    } catch (error) {
      console.error('❌ [FrequentlyPurchased] Error:', error.message);
      console.error('❌ [FrequentlyPurchased] Stack:', error.stack);
      setFrequentProducts([]);
    } finally {
      setLoadingProducts(false);
      console.log('🏁 [FrequentlyPurchased] Kết thúc load');
    }
  };

  // ✅ Hàm refresh tất cả dữ liệu
  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      // ✅ Refresh user info trước (giống SplashScreen)
      console.log('🔄 [HomeScreen] Refreshing user info...');
      const refreshResult = await AuthService.refreshUserInfo();

      console.log('[HomeScreen] Refresh result:', refreshResult);

      // Nếu cần đăng nhập lại (token hết hạn, account bị khóa...)
      if (refreshResult.needReLogin) {
        console.log('⚠️ [HomeScreen] Need re-login:', refreshResult.message);
        setRefreshing(false);

        // ✅ Dùng custom alert thay vì Alert.alert
        showAlert(
          'Phiên đăng nhập hết hạn',
          'Vui lòng đăng nhập lại',
          [
            {
              text: 'Đồng ý',
              onPress: () => navigation.replace('Login'),
            },
          ],
        );
        return;
      }

      // Reload tất cả APIs song song để tối ưu hiệu suất
      await Promise.all([
        fetchUnreadCount(),
        loadCustomerInfo(),
        loadFrequentlyPurchased(),
        loadRecentOrders(),
        loadHomePromotions(),
      ]);

      console.log('✅ [HomeScreen] Pull-to-refresh completed successfully');
    } catch (error) {
      console.error('❌ [HomeScreen] Error during pull-to-refresh:', error);
    } finally {
      setRefreshing(false);
    }
  }, [fetchUnreadCount, navigation]);

  // ✅ Format giá tiền
  const formatPrice = price => {
    if (!price) return '0đ';
    return new Intl.NumberFormat('vi-VN', {
      style: 'currency',
      currency: 'VND',
    }).format(price);
  };

  // ✅ Modal handlers cho sản phẩm thường mua
  const openProductModal = useCallback(product => {
    setSelectedProduct(product);
    setQuantity(1);
    setProductModalVisible(true);
  }, []);

  const closeProductModal = useCallback(() => {
    setProductModalVisible(false);
    setSelectedProduct(null);
    setQuantity(1);
  }, []);

  const handleDecrease = useCallback(() => {
    setQuantity(q => (q > 1 ? q - 1 : 1));
  }, []);

  const handleIncrease = useCallback(() => {
    setQuantity(q => q + 1);
  }, []);

  const handleChangeQuantityInput = useCallback(text => {
    const cleaned = text.replace(/[^0-9]/g, '');
    if (cleaned === '') {
      setQuantity('');
      return;
    }
    const num = parseInt(cleaned, 10);
    setQuantity(num > 0 ? num : 1);
  }, []);

  const handleQuantityBlur = useCallback(() => {
    if (quantity === '' || quantity === 0) {
      setQuantity(1);
    }
  }, [quantity]);

  const subtotal = useMemo(() => {
    const finalQuantity = parseInt(quantity) || 1;
    return selectedProduct && finalQuantity
      ? parseFloat(selectedProduct.price || 0) * finalQuantity
      : 0;
  }, [selectedProduct, quantity]);

  const handleAddToCart = useCallback(async () => {
    if (!selectedProduct || addingToCart) return;

    const finalQuantity = parseInt(quantity) || 1;
    setAddingToCart(true);

    try {
      const productForCart = {
        id: selectedProduct.product_id || selectedProduct.id,
        name: selectedProduct.name,
        price: parseFloat(selectedProduct.price || 0),
        code: selectedProduct.code,
        unitName: selectedProduct.unit?.name || 'N/A',
        brandName: selectedProduct.brand?.name || 'N/A',
      };

      console.log('🛒 Adding to cart:', {
        product: productForCart,
        quantity: finalQuantity,
      });

      const result = await addToCart(productForCart, finalQuantity);

      if (result.success) {
        showAlert(
          'Thành công',
          `Đã thêm ${finalQuantity} ${
            productForCart.unitName || 'sản phẩm'
          } vào giỏ hàng`,
          [
            {
              text: 'Tiếp tục mua',
              style: 'cancel',
              onPress: closeProductModal,
            },
            {
              text: 'Xem giỏ hàng',
              onPress: () => {
                closeProductModal();
                navigation.navigate('BuyScreen');
              },
            },
          ],
        );
      } else {
        showAlert('Lỗi', result.error || 'Không thể thêm vào giỏ hàng', [
          { text: 'Đóng' },
        ]);
      }
    } catch (error) {
      console.error('Add to cart error:', error);
      showAlert('Lỗi', 'Đã có lỗi xảy ra khi thêm vào giỏ hàng', [
        { text: 'Đóng' },
      ]);
    } finally {
      setAddingToCart(false);
    }
  }, [
    selectedProduct,
    quantity,
    addToCart,
    addingToCart,
    closeProductModal,
    navigation,
    showAlert,
  ]);

  const handleBuyNow = useCallback(async () => {
    if (!selectedProduct || addingToCart) return;

    const finalQuantity = parseInt(quantity) || 1;
    setAddingToCart(true);

    try {
      const productForCart = {
        id: selectedProduct.product_id || selectedProduct.id,
        name: selectedProduct.name,
        price: parseFloat(selectedProduct.price || 0),
        code: selectedProduct.code,
        unitName: selectedProduct.unit?.name || 'N/A',
        brandName: selectedProduct.brand?.name || 'N/A',
      };

      const result = await addToCart(productForCart, finalQuantity);

      if (result.success) {
        closeProductModal();
        navigation.navigate('BuyScreen');
      } else {
        showAlert('Lỗi', result.error || 'Không thể thêm vào giỏ hàng', [
          { text: 'Đóng' },
        ]);
      }
    } catch (error) {
      console.error('Buy now error:', error);
      showAlert('Lỗi', 'Đã có lỗi xảy ra', [{ text: 'Đóng' }]);
    } finally {
      setAddingToCart(false);
    }
  }, [
    selectedProduct,
    quantity,
    addToCart,
    addingToCart,
    closeProductModal,
    navigation,
    showAlert,
  ]);

  const openDrawer = () => {
    setDrawerVisible(true);
    Animated.timing(drawerAnimation, {
      toValue: 1,
      duration: 300,
      useNativeDriver: true,
      easing: Easing.out(Easing.cubic),
    }).start();
  };

  const closeDrawer = () => {
    Animated.timing(drawerAnimation, {
      toValue: 0,
      duration: 280,
      useNativeDriver: true,
      easing: Easing.in(Easing.cubic),
    }).start(() => setDrawerVisible(false));
  };

  const translateX = drawerAnimation.interpolate({
    inputRange: [0, 1],
    outputRange: [-width * 0.8, 0],
  });

  const handlePromotionPress = useCallback(
    promotion => {
      navigation.navigate('PromotionTextDetail', { promotion });
    },
    [navigation],
  );

  const handlePromotionSliderMomentumEnd = useCallback(
    event => {
      if (homePromotions.length <= 1) {
        return;
      }

      const nextRenderedIndex = Math.round(
        event.nativeEvent.contentOffset.x / promotionSlideStep,
      );
      const clampedRenderedIndex = Math.max(
        0,
        Math.min(nextRenderedIndex, promotionCarouselItems.length - 1),
      );
      const normalizedRenderedIndex = getNormalizedPromotionRenderedIndex(
        clampedRenderedIndex,
        homePromotions.length,
      );
      const nextActualIndex = getPromotionActualIndex(
        clampedRenderedIndex,
        homePromotions.length,
      );
      const nextOffset = clampedRenderedIndex * promotionSlideStep;

      setPromotionActiveIndex(nextActualIndex);

      if (normalizedRenderedIndex !== clampedRenderedIndex) {
        resetPromotionSliderPosition(
          normalizedRenderedIndex,
          homePromotions.length,
        );
      } else {
        promotionCurrentIndexRef.current = clampedRenderedIndex;
        promotionScrollOffsetRef.current = nextOffset;
        promotionScrollAnimation.setValue(nextOffset);
      }

      startPromotionAutoPlay();
    },
    [
      homePromotions.length,
      promotionCarouselItems.length,
      promotionScrollAnimation,
      promotionSlideStep,
      resetPromotionSliderPosition,
      setPromotionActiveIndex,
      startPromotionAutoPlay,
    ],
  );

  const handlePromotionSliderDragStart = useCallback(() => {
    clearPromotionAutoPlay();
    stopPromotionScrollAnimation();
  }, [clearPromotionAutoPlay, stopPromotionScrollAnimation]);

  const handlePromotionSliderDragEnd = useCallback(
    event => {
      const velocityX = event?.nativeEvent?.velocity?.x ?? 0;

      if (Math.abs(velocityX) < 0.05) {
        startPromotionAutoPlay();
      }
    },
    [startPromotionAutoPlay],
  );

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor={Colors.primary} />

      {/* Exit Message cho iOS */}
      {showExitMessage && Platform.OS === 'ios' && (
        <View style={styles.exitMessageContainer}>
          <View style={styles.exitMessageBox}>
            <Icon name="information-circle" size={20} color={Colors.white} />
            <Text style={styles.exitMessageText}>
              Nhấn back thêm 1 lần nữa để thoát
            </Text>
          </View>
        </View>
      )}

      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerTop}>
          <TouchableOpacity
            style={styles.menuButton}
            onPress={openDrawer}
            activeOpacity={0.7}
          >
            <Icon name="menu" size={30} color={Colors.white} />
          </TouchableOpacity>

          <View style={styles.logoWrapper}>
            <Image source={Logo} style={styles.logoImage} />
          </View>

          <TouchableOpacity
            style={styles.notificationButton}
            activeOpacity={0.7}
            onPress={() => navigation.navigate('Notification')}
          >
            <Icon name="notifications" size={30} color={Colors.white} />

            {unreadCount > 0 && (
              <View style={styles.badgeContainer}>
                <Text style={styles.badgeText}>
                  {unreadCount > 99 ? '99+' : unreadCount}
                </Text>
              </View>
            )}
          </TouchableOpacity>
        </View>

        <View style={styles.searchContainer}>
          <TouchableOpacity
            style={styles.searchBox}
            onPress={() => navigation.navigate('SearchScreen')}
            activeOpacity={0.7}
          >
            <Icon name="search-outline" size={20} color={Colors.textLight} />
            <Text style={styles.searchPlaceholder}>Tìm kiếm sản phẩm...</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Content */}
      <ScrollView
        style={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={[Colors.primary]} // Android
            tintColor={Colors.primary} // iOS
            title="Đang tải..." // iOS
            titleColor={Colors.primary} // iOS
          />
        }
      >
        {/* Quick Access */}
        <View style={styles.quickAccessSection}>
          <Text style={styles.sectionTitle}>Danh mục sản phẩm</Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={styles.quickAccessScrollView}
            contentContainerStyle={styles.quickAccessContainer}
          >
            <TouchableOpacity
              style={styles.quickAccessCard}
              activeOpacity={0.7}
              onPress={() =>
                navigation.navigate('ProductList', { tabKey: 'thuoc' })
              }
            >
              <View
                style={[styles.quickAccessIcon, { backgroundColor: '#E3F2FD' }]}
              >
                <MaterialCommunityIcons name="pill" size={28} color="#1976D2" />
              </View>
              <Text style={styles.quickAccessText}>Thuốc</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.quickAccessCard}
              activeOpacity={0.7}
              onPress={() =>
                navigation.navigate('ProductList', { tabKey: 'chuc-nang' })
              }
            >
              <View
                style={[styles.quickAccessIcon, { backgroundColor: '#E8F5E9' }]}
              >
                <MaterialCommunityIcons name="leaf" size={28} color="#388E3C" />
              </View>
              <Text style={styles.quickAccessText}>Thực phẩm chức năng</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.quickAccessCard}
              activeOpacity={0.7}
              onPress={() =>
                navigation.navigate('ProductList', { tabKey: 'my-pham' })
              }
            >
              <View
                style={[styles.quickAccessIcon, { backgroundColor: '#FFF3E0' }]}
              >
                <MaterialCommunityIcons
                  name="spray"
                  size={28}
                  color="#F57C00"
                />
              </View>
              <Text style={styles.quickAccessText}>Mỹ phẩm</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.quickAccessCard}
              activeOpacity={0.7}
              onPress={() =>
                navigation.navigate('ProductList', { tabKey: 'dung-cu-y-te' })
              }
            >
              <View
                style={[styles.quickAccessIcon, { backgroundColor: '#FCE4EC' }]}
              >
                <MaterialCommunityIcons
                  name="medical-bag"
                  size={28}
                  color="#C2185B"
                />
              </View>
              <Text style={styles.quickAccessText}>Vật tư y tế</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.quickAccessCard}
              activeOpacity={0.7}
              onPress={() =>
                navigation.navigate('ProductList', { tabKey: 'khuyen-mai' })
              }
            >
              <View
                style={[styles.quickAccessIcon, { backgroundColor: '#F3E5F5' }]}
              >
                <MaterialCommunityIcons
                  name="tag-outline"
                  size={28}
                  color="#7B1FA2"
                />
              </View>
              <Text style={styles.quickAccessText}>Sản phẩm khuyến mãi</Text>
            </TouchableOpacity>

            {/* <TouchableOpacity
              style={styles.quickAccessCard}
              activeOpacity={0.7}
              onPress={() => navigation.navigate('Promotion')}
            >
              <View
                style={[styles.quickAccessIcon, { backgroundColor: '#FFF9C4' }]}
              >
                <MaterialCommunityIcons
                  name="gift-outline"
                  size={28}
                  color="#F57F17"
                />
              </View>
              <Text style={styles.quickAccessText}>
                Chương trình khuyến mãi
              </Text>
            </TouchableOpacity> */}

            <TouchableOpacity
              style={styles.quickAccessCard}
              activeOpacity={0.7}
              onPress={() => navigation.navigate('PromotionText')}
            >
              <View
                style={[styles.quickAccessIcon, { backgroundColor: '#FEF3C7' }]}
              >
                <MaterialCommunityIcons
                  name="gift-outline"
                  size={28}
                  color="#D97706"
                />
              </View>
              <Text style={styles.quickAccessText}>Chương trình khuyến mãi</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.quickAccessCard}
              activeOpacity={0.7}
              onPress={() =>
                navigation.navigate('MainTabs', {
                  screen: 'Orders',
                })
              }
            >
              <View
                style={[styles.quickAccessIcon, { backgroundColor: '#FFEBEE' }]}
              >
                <MaterialCommunityIcons
                  name="file-document-outline"
                  size={28}
                  color="#C62828"
                />
              </View>
              <Text style={styles.quickAccessText}>Đơn của tôi</Text>
            </TouchableOpacity>
          </ScrollView>
        </View>

        {(loadingHomePromotions || homePromotions.length > 0) && (
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Khuyến mãi</Text>
              {homePromotions.length > 0 && (
                <TouchableOpacity
                  activeOpacity={0.7}
                  onPress={() => navigation.navigate('PromotionText')}
                >
                  <Text style={styles.seeAll}>Xem tất cả</Text>
                </TouchableOpacity>
              )}
            </View>

            {loadingHomePromotions ? (
              <View style={styles.loadingContainer}>
                <ActivityIndicator size="small" color={Colors.primary} />
                <Text style={styles.loadingText}>Đang tải khuyến mãi...</Text>
              </View>
            ) : (
              <>
                <FlatList
                  ref={promotionSliderRef}
                  data={promotionCarouselItems}
                  keyExtractor={(promotion, index) =>
                    promotion.__carouselKey || String(promotion.id || index)
                  }
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  nestedScrollEnabled
                  directionalLockEnabled
                  overScrollMode="never"
                  decelerationRate="fast"
                  snapToInterval={promotionSlideStep}
                  snapToAlignment="center"
                  bounces={false}
                  getItemLayout={(_, index) => ({
                    length: promotionSlideStep,
                    offset: promotionSlideStep * index,
                    index,
                  })}
                  contentContainerStyle={[
                    styles.promotionSliderContent,
                    { paddingHorizontal: promotionSlideSidePadding },
                  ]}
                  onScrollBeginDrag={handlePromotionSliderDragStart}
                  onScrollEndDrag={handlePromotionSliderDragEnd}
                  onMomentumScrollEnd={handlePromotionSliderMomentumEnd}
                  renderItem={({ item: promotion, index }) => (
                    <TouchableOpacity
                      style={[
                        styles.promotionSlideCard,
                        { width: promotionSlideWidth },
                        index === promotionCarouselItems.length - 1 &&
                          styles.promotionSlideCardLast,
                      ]}
                      activeOpacity={0.88}
                      onPress={() => handlePromotionPress(promotion)}
                    >
                      <Image
                        source={{ uri: promotion.thumbnail_url }}
                        style={styles.promotionSlideImage}
                        resizeMode="cover"
                      />
                    </TouchableOpacity>
                  )}
                />

                {homePromotions.length > 1 && (
                  <View style={styles.promotionSliderDots}>
                    {homePromotions.map((promotion, index) => (
                      <View
                        key={promotion.id || index}
                        style={[
                          styles.promotionSliderDot,
                          index === promotionSliderIndex &&
                            styles.promotionSliderDotActive,
                        ]}
                      />
                    ))}
                  </View>
                )}
              </>
            )}
          </View>
        )}

        {/* Recent Orders - CHỈ hiển thị khi có dữ liệu */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Đơn hàng gần đây</Text>
            {/* CHỈ hiển thị "Xem tất cả" khi có đơn hàng */}
            {recentOrders.length > 0 && (
              <TouchableOpacity
                onPress={() => {
                  console.log('🟨 [PaymentMethod] Navigate to OrderHistory');
                  navigation.getParent()?.goBack();

                  navigation.navigate('MainTabs', {
                    screen: 'Orders',
                  });
                }}
                activeOpacity={0.7}
              >
                <Text style={styles.seeAll}>Xem tất cả</Text>
              </TouchableOpacity>
            )}
          </View>

          {loadingOrders ? (
            <View style={styles.loadingContainer}>
              <ActivityIndicator size="small" color={Colors.primary} />
              <Text style={styles.loadingText}>Đang tải đơn hàng...</Text>
            </View>
          ) : recentOrders.length === 0 ? (
            <View style={styles.emptyOrdersContainer}>
              <Icon name="receipt-outline" size={40} color={Colors.textLight} />
              <Text style={styles.emptyOrdersText}>Chưa có đơn hàng nào</Text>
            </View>
          ) : (
            recentOrders.map(order => {
              const statusConfig =
                STATUS_CONFIGS[order.status] || STATUS_CONFIGS.new;
              return (
                <TouchableOpacity
                  key={order.id}
                  style={styles.orderCard}
                  activeOpacity={0.7}
                  onPress={() => {
                    console.log('🛒 [HomeScreen] Clicked order:', {
                      id: order.rawId,
                      orderType: order.orderType,
                      reference_no: order.reference_no,
                      status: order.status,
                    });
                    // Navigate to OrdersDetail with order_type and id
                    navigation.navigate('OrdersDetail', {
                      order_type: order.orderType,
                      id: order.rawId,
                    });
                  }}
                >
                  <View style={styles.orderHeader}>
                    <View style={styles.orderIdContainer}>
                      <Icon
                        name="receipt-outline"
                        size={20}
                        color={Colors.primary}
                      />
                      <Text style={styles.orderId}>{order.reference_no}</Text>
                    </View>
                    <View
                      style={[
                        styles.statusBadge,
                        { backgroundColor: statusConfig.bgColor },
                      ]}
                    >
                      <Icon
                        name={statusConfig.icon}
                        size={14}
                        color={statusConfig.color}
                      />
                      <Text
                        style={[
                          styles.statusBadgeText,
                          { color: statusConfig.color },
                        ]}
                      >
                        {statusConfig.label}
                      </Text>
                    </View>
                  </View>

                  <View style={styles.orderDivider} />

                  <View style={styles.orderDetails}>
                    <View style={styles.orderDetailRow}>
                      <Icon
                        name="calendar-outline"
                        size={16}
                        color={Colors.textLight}
                      />
                      <Text style={styles.orderDate}>{order.date}</Text>
                    </View>
                    <View style={styles.orderDetailRow}>
                      <Icon
                        name="cube-outline"
                        size={16}
                        color={Colors.textLight}
                      />
                      <Text style={styles.orderProducts}>
                        {order.itemCount} sản phẩm
                      </Text>
                    </View>
                  </View>

                  <View style={styles.orderFooter}>
                    <Text style={styles.orderPriceLabel}>Tổng tiền:</Text>
                    <Text style={styles.orderPrice}>
                      {order.total.toLocaleString('vi-VN')}đ
                    </Text>
                  </View>
                </TouchableOpacity>
              );
            })
          )}
        </View>

        {/* Sản phẩm thường mua - CHỈ hiển thị khi có dữ liệu */}
        {(loadingProducts || frequentProducts.length > 0) && (
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Sản phẩm thường mua</Text>
              {/* CHỈ hiển thị "Xem tất cả" khi có sản phẩm */}
              {frequentProducts.length > 0 && (
                <TouchableOpacity
                  activeOpacity={0.7}
                  onPress={() => navigation.navigate('FrequentlyPurchased')}
                >
                  <Text style={styles.seeAll}>Xem tất cả</Text>
                </TouchableOpacity>
              )}
            </View>

            {loadingProducts ? (
              <View style={styles.loadingContainer}>
                <ActivityIndicator size="large" color={Colors.primary} />
                <Text style={styles.loadingText}>Đang tải sản phẩm...</Text>
              </View>
            ) : (
              <View style={styles.productsGrid}>
                {frequentProducts.map((product, index) => (
                  <View
                    key={product.product_id || index}
                    style={styles.productCardWrapper}
                  >
                    <TouchableOpacity
                      style={styles.productCard}
                      activeOpacity={0.7}
                      onPress={() => {
                        console.log(
                          '🛒 [FrequentlyPurchased] Clicked product:',
                          product.name,
                        );
                        // Navigate to product detail if needed
                        // navigation.navigate('ProductDetail', { productId: product.product_id })
                      }}
                    >
                      <View style={styles.productImageWrapper}>
                        <Image
                          source={resolveProductImageSource(product.image)}
                          style={styles.productImage}
                          resizeMode="cover"
                        />
                      </View>
                      <View style={styles.productInfo}>
                        <Text style={styles.productName} numberOfLines={2}>
                          {product.name}
                        </Text>

                        {/* <View style={styles.productInfoRow}>
                          <Text style={styles.productLabel}>Mã SP</Text>
                          <Text style={styles.productValue} numberOfLines={1}>
                            {product.code}
                          </Text>
                        </View> */}

                        <View style={styles.productInfoRow}>
                          <Text style={styles.productLabel}>NSX</Text>
                          <Text style={styles.productValue} numberOfLines={1}>
                            {product.brand?.name || 'N/A'}
                          </Text>
                        </View>

                        <View style={styles.productInfoRow}>
                          <Text style={styles.productLabel}>Đơn vị</Text>
                          <Text style={styles.productValue}>
                            {product.unit?.name || 'N/A'}
                          </Text>
                        </View>

                        <View style={styles.productInfoRow}>
                          <Text style={styles.productLabel}>Giá</Text>
                          <Text style={styles.productPriceValue}>
                            {formatPrice(product.price)}
                          </Text>
                        </View>

                        <TouchableOpacity
                          style={styles.buyButton}
                          activeOpacity={0.7}
                          onPress={() => openProductModal(product)}
                        >
                          <Text style={styles.buyButtonText}>Chọn mua</Text>
                        </TouchableOpacity>
                      </View>
                    </TouchableOpacity>
                  </View>
                ))}
              </View>
            )}
          </View>
        )}
      </ScrollView>

      {/* Drawer Menu */}
      <Modal
        visible={drawerVisible}
        transparent
        animationType="fade"
        onRequestClose={closeDrawer}
      >
        <TouchableOpacity
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={closeDrawer}
        >
          <Animated.View
            style={[
              styles.drawer,
              {
                transform: [{ translateX }],
              },
            ]}
            onStartShouldSetResponder={() => true}
          >
            <View style={styles.drawerHeader}>
              <View style={styles.logoWrapper2}>
                <Image source={Logo} style={styles.logoImage2} />
              </View>
              <TouchableOpacity onPress={closeDrawer} activeOpacity={0.7}>
                <Icon name="close" size={28} color={Colors.text} />
              </TouchableOpacity>
            </View>
            <View style={styles.drawerHeaderUser}>
              <Icon
                name="person-circle-outline"
                size={40}
                color={Colors.white}
              />
              <View style={{ flex: 1 }}>
                <Text style={styles.drawerTitleUser} numberOfLines={2}>
                  {pharmacyName || 'Nhà thuốc'}
                </Text>
              </View>
            </View>
            <ScrollView style={styles.drawerContent}>
              <TouchableOpacity
                style={styles.drawerItem}
                activeOpacity={0.7}
                onPress={() => {
                  closeDrawer();
                  navigation.navigate('Notification');
                }}
              >
                <Text style={styles.drawerItemText}>Thông báo</Text>
                {unreadCount > 0 && (
                  <View style={styles.drawerBadge}>
                    <Text style={styles.drawerBadgeText}>
                      {unreadCount > 99 ? '99+' : unreadCount}
                    </Text>
                  </View>
                )}
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() => navigation.navigate('ProductList')}
                style={styles.drawerItem}
                activeOpacity={0.7}
              >
                <Text style={styles.drawerItemText}>Thuốc</Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() =>
                  navigation.navigate('ProductList', { tabKey: 'chuc-nang' })
                }
                style={styles.drawerItem}
                activeOpacity={0.7}
              >
                <Text style={styles.drawerItemText}>Thực phẩm chức năng</Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() =>
                  navigation.navigate('ProductList', { tabKey: 'my-pham' })
                }
                style={styles.drawerItem}
                activeOpacity={0.7}
              >
                <Text style={styles.drawerItemText}>Mỹ phẩm</Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() =>
                  navigation.navigate('ProductList', { tabKey: 'dung-cu-y-te' })
                }
                style={styles.drawerItem}
                activeOpacity={0.7}
              >
                <Text style={styles.drawerItemText}>Vật tư y tế</Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() =>
                  navigation.navigate('ProductList', { tabKey: 'khuyen-mai' })
                }
                style={styles.drawerItem}
                activeOpacity={0.7}
              >
                <Text style={styles.drawerItemText}>Sản phẩm khuyến mãi</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.drawerItem}
                activeOpacity={0.7}
                onPress={() => {
                  closeDrawer();
                  navigation.navigate('PromotionText');
                }}
              >
                <Text style={styles.drawerItemText}>Chương trình khuyến mãi</Text>
              </TouchableOpacity>

              {/* <TouchableOpacity
                style={styles.drawerItem}
                activeOpacity={0.7}
                onPress={() => navigation.navigate('Promotion')}
              >
                <Text style={styles.drawerItemText}>
                  Chương trình khuyến mãi
                </Text>
              </TouchableOpacity> */}

              <TouchableOpacity
                style={styles.drawerItem}
                activeOpacity={0.7}
                onPress={() => navigation.navigate('Feedback')}
              >
                <Text style={styles.drawerItemText}>Góp ý tới Kim Đô</Text>
              </TouchableOpacity>
            </ScrollView>

            <View style={styles.drawerFooter}>
              <TouchableOpacity
                style={styles.hotlineContainer}
                onPress={() => Linking.openURL('tel:02838151929')}
                activeOpacity={0.7}
              >
                <Icon
                  name="call"
                  size={18}
                  color={Colors.primary}
                  style={{ marginRight: 6 }}
                />
                <Text style={[styles.adviseSection, { color: Colors.primary }]}>
                  Hotline tư vấn: 02838151929
                </Text>
              </TouchableOpacity>

              <Text style={styles.adviseSection}>
                Phiên bản: {appVersion || '1.0.0'}
              </Text>
            </View>
          </Animated.View>
        </TouchableOpacity>
      </Modal>

      <ProductPurchaseModal
        visible={productModalVisible}
        product={selectedProduct}
        brandDisplay={selectedProduct?.brand?.name || 'N/A'}
        unitDisplay={selectedProduct?.unit?.name || 'N/A'}
        priceValue={selectedProduct?.price}
        subtotalValue={subtotal}
        quantity={quantity}
        onClose={closeProductModal}
        onDecrease={handleDecrease}
        onIncrease={handleIncrease}
        onChangeQuantity={handleChangeQuantityInput}
        onQuantityBlur={handleQuantityBlur}
        onAddToCart={handleAddToCart}
        onBuyNow={handleBuyNow}
        isLoading={addingToCart}
      />

      {/* Custom Alert */}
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
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: 'white',
    marginBottom: 86,
  },
  header: {
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 24,
    backgroundColor: Colors.primary,
    elevation: 8,
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    height: 160,
  },
  headerTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  menuButton: {
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
  },
  notificationButton: {
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
  },

  // ✅ Badge styles - hiển thị số lượng thông báo
  badgeContainer: {
    position: 'absolute',
    top: 6,
    right: 6,
    backgroundColor: '#EF4444',
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 4,
    borderWidth: 2,
    borderColor: Colors.primary,
  },
  badgeText: {
    color: '#FFF',
    fontSize: 10,
    fontWeight: '700',
  },

  // ✅ Drawer badge
  drawerBadge: {
    backgroundColor: '#EF4444',
    minWidth: 20,
    height: 20,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 6,
    marginLeft: 'auto',
  },
  drawerBadgeText: {
    color: '#FFF',
    fontSize: 11,
    fontWeight: '600',
  },

  logoWrapper: {
    alignItems: 'center',
  },
  logoImage: {
    width: 170,
    height: 36,
    resizeMode: 'contain',
    marginBottom: 8,
  },
  logoImage2: {
    width: 170,
    height: 40,
    resizeMode: 'contain',
    marginBottom: 8,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 12,
  },
  searchBox: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.white,
    borderRadius: 16,
    paddingHorizontal: 12,
    paddingVertical: 12,
    elevation: 3,
    shadowColor: Colors.shadow,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.12,
    shadowRadius: 4,
    borderWidth: 1,
    borderColor: '#EEEEEE',
  },
  searchPlaceholder: {
    marginLeft: 6,
    color: Colors.textLight,
    fontSize: 14,
  },
  content: {
    flex: 1,
    paddingHorizontal: 16,
    backgroundColor: Colors.white,
    transform: [{ translateY: -24 }],
    paddingTop: 24,
  },
  sectionTitle: {
    fontSize: 18,
    color: Colors.text,
    marginBottom: 12,
    paddingHorizontal: 4,
    fontWeight: '600',
  },
  quickAccessScrollView: {
    marginBottom: 20,
  },
  quickAccessContainer: {
    flexDirection: 'row',
    paddingVertical: 12,
  },
  quickAccessCard: {
    alignItems: 'center',
    width: 90,
    marginRight: 12,
    backgroundColor: '#F5F5F5',
    borderRadius: 12,
    paddingVertical: 16,
    paddingHorizontal: 8,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 3,
  },
  quickAccessIcon: {
    width: 56,
    height: 56,
    borderRadius: 28,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 10,
  },
  quickAccessText: {
    fontSize: 11,
    color: Colors.text,
    textAlign: 'center',
    fontWeight: '500',
    lineHeight: 14,
  },
  promotionSliderContent: {
    paddingBottom: 4,
  },
  promotionSlideCard: {
    height: 188,
    borderRadius: 22,
    overflow: 'hidden',
    marginRight: PROMOTION_SLIDE_SPACING,
    backgroundColor: '#DBEAFE',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.14,
    shadowRadius: 10,
    elevation: 4,
  },
  promotionSlideCardLast: {
    marginRight: 0,
  },
  promotionSlideImage: {
    ...StyleSheet.absoluteFillObject,
    width: '100%',
    height: '100%',
  },
  promotionSliderDots: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 12,
  },
  promotionSliderDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#CBD5E1',
    marginHorizontal: 4,
  },
  promotionSliderDotActive: {
    width: 20,
    backgroundColor: Colors.primary,
  },
  section: {
    marginBottom: 24,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  seeAll: {
    fontSize: 14,
    color: Colors.primary,
    fontWeight: '600',
  },
  orderCard: {
    backgroundColor: Colors.white,
    borderRadius: 16,
    padding: 18,
    marginBottom: 12,
    elevation: 4,
    shadowColor: Colors.shadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    borderWidth: 1,
    borderColor: '#F0F0F0',
  },
  orderHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  orderIdContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  orderId: {
    fontSize: 17,
    fontWeight: '700',
    color: Colors.text,
  },
  orderDivider: {
    height: 1,
    backgroundColor: '#EEEEEE',
    marginVertical: 12,
  },
  orderDetails: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  orderDetailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  deliveryButton: {
    backgroundColor: '#E3F2FD',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  deliveryButtonText: {
    fontSize: 12,
    color: Colors.primary,
    fontWeight: '600',
  },
  completedButton: {
    backgroundColor: '#E8F5E9',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  completedButtonText: {
    fontSize: 12,
    color: Colors.success,
    fontWeight: '600',
  },
  statusBadge: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  statusBadgeText: {
    fontSize: 12,
    fontWeight: '600',
  },
  emptyOrdersContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 32,
    backgroundColor: '#F9FAFB',
    borderRadius: 12,
    marginBottom: 12,
  },
  emptyOrdersText: {
    marginTop: 12,
    fontSize: 14,
    color: Colors.textLight,
    fontWeight: '500',
  },
  loadingContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 32,
  },
  loadingText: {
    marginTop: 12,
    fontSize: 14,
    color: Colors.textLight,
  },
  orderDate: {
    fontSize: 13,
    color: Colors.textLight,
    fontWeight: '500',
  },
  orderProducts: {
    fontSize: 13,
    color: Colors.textLight,
    fontWeight: '500',
  },
  orderFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#F8F9FA',
    padding: 12,
    borderRadius: 10,
    marginTop: 4,
  },
  orderPriceLabel: {
    fontSize: 14,
    color: Colors.textLight,
    fontWeight: '500',
  },
  orderPrice: {
    fontSize: 18,
    fontWeight: '700',
    color: Colors.primary,
  },
  productsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginHorizontal: -6,
  },
  productCardWrapper: {
    width: '50%',
    paddingHorizontal: 6,
    marginBottom: 12,
  },
  productCard: {
    width: '100%',
    backgroundColor: '#FFF',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#F5F5F5',
    overflow: 'hidden',
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.12,
    shadowRadius: 6,
  },
  productImageWrapper: {
    padding: 10,
    backgroundColor: '#FFF',
  },
  productImage: {
    width: '100%',
    height: 140,
    borderRadius: 6,
  },
  productInfo: {
    padding: 12,
    flex: 1,
    justifyContent: 'space-between',
  },
  productHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
    gap: 6,
  },
  productCode: {
    fontSize: 11,
    color: Colors.primary,
    fontWeight: '700',
    backgroundColor: '#E3F2FD',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    flex: 1,
    flexShrink: 1,
  },
  vatBadge: {
    backgroundColor: '#FFF3E0',
    paddingHorizontal: 6,
    paddingVertical: 3,
    borderRadius: 6,
    flexShrink: 0,
  },
  vatText: {
    fontSize: 10,
    color: '#F57C00',
    fontWeight: '600',
  },
  productName: {
    fontSize: 14,
    color: '#1F2937',
    fontWeight: '600',
    marginBottom: 8,
    minHeight: 36,
  },
  productInfoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
    paddingHorizontal: 4,
  },
  productLabel: {
    fontSize: 12,
    color: '#6B7280',
    fontWeight: '500',
  },
  productValue: {
    fontSize: 12,
    color: '#1F2937',
    fontWeight: '600',
    textAlign: 'right',
    flex: 1,
    marginLeft: 8,
  },
  productPriceValue: {
    fontSize: 14,
    color: '#2563EB',
    fontWeight: '700',
    textAlign: 'right',
  },
  productManufacturer: {
    fontSize: 12,
    color: Colors.textLight,
    marginBottom: 8,
    fontStyle: 'italic',
  },
  productBottom: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 4,
    borderTopWidth: 1,
    borderTopColor: '#F0F0F0',
    paddingTop: 8,
  },
  productUnit: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    flex: 1,
  },
  productUnitText: {
    fontSize: 11,
    color: Colors.textLight,
  },
  productPrice: {
    fontSize: 15,
    fontWeight: '700',
    color: Colors.primary,
  },
  buyButton: {
    backgroundColor: '#2563EB',
    paddingVertical: 10,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 10,
    elevation: 2,
    shadowColor: '#2563EB',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
  },
  buyButtonText: {
    color: Colors.white,
    fontSize: 13,
    fontWeight: '600',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-start',
    alignItems: 'flex-start',
  },
  drawer: {
    width: width * 0.8,
    backgroundColor: Colors.white,
    height: '100%',
    elevation: 16,
    shadowColor: '#000',
    shadowOffset: { width: 2, height: 0 },
    shadowOpacity: 0.3,
    shadowRadius: 10,
  },
  drawerHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderLight,
    backgroundColor: '#FAFAFA',
  },
  drawerHeaderUser: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    backgroundColor: Colors.primary,
  },
  drawerTitleUser: {
    fontSize: 16,
    fontWeight: 'bold',
    color: 'white',
  },
  drawerContent: {
    flex: 1,
    paddingTop: 12,
  },
  drawerItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
  },
  drawerItemText: {
    fontSize: 16,
    color: Colors.text,
    fontWeight: '600',
  },
  drawerDivider: {
    height: 1,
    backgroundColor: Colors.borderLight,
    marginHorizontal: 20,
  },
  hotlineContainer: {
    display: 'flex',
    gap: 0,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.primaryLight2,
    paddingHorizontal: 30,
    borderRadius: 25,
    marginBottom: 6,
  },
  drawerFooter: {
    paddingVertical: 16,
    borderTopWidth: 1,
    borderTopColor: Colors.borderLight,
    alignItems: 'center',
  },
  adviseSection: {
    paddingHorizontal: 0,
    paddingVertical: 8,
    borderTopColor: Colors.borderLight,
    textAlign: 'center',
    fontSize: 14,
    color: 'black',
    fontWeight: '600',
  },
  exitMessageContainer: {
    position: 'absolute',
    bottom: 100,
    left: 0,
    right: 0,
    zIndex: 9999,
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  exitMessageBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.8)',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 25,
    gap: 8,
  },
  exitMessageText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '500',
  },
  // Product Modal Styles
  productModalOverlay: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(0,0,0,0.4)',
  },
  productModalBackdrop: {
    flex: 1,
  },
  bottomSheet: {
    backgroundColor: '#FFF',
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 20,
    maxHeight: '80%',
  },
  sheetHeader: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
    marginTop: 8,
  },
  sheetTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
    textAlign: 'center',
  },
  closeButton: {
    position: 'absolute',
    right: 0,
    padding: 4,
  },
  sheetProductSection: {
    paddingBottom: 0,
  },
  sheetProductInfo: {
    flex: 1,
  },
  sheetProductName: {
    fontSize: 17,
    color: '#111827',
    fontWeight: '800',
    marginBottom: 8,
  },
  sheetInfoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
    paddingHorizontal: 4,
  },
  sheetInfoLabel: {
    fontSize: 13,
    color: '#6B7280',
    fontWeight: '500',
  },
  sheetInfoValue: {
    fontSize: 13,
    color: '#111827',
    fontWeight: '600',
    textAlign: 'right',
    flex: 1,
    marginLeft: 12,
  },
  sheetDivider: {
    height: 1,
    backgroundColor: '#E5E7EB',
    marginVertical: 16,
  },
  sheetBlock: {
    marginBottom: 16,
  },
  sheetLabel: {
    fontSize: 13,
    color: '#6B7280',
    marginBottom: 8,
  },
  qtyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  qtyButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#D1D5DB',
    justifyContent: 'center',
    alignItems: 'center',
  },
  qtyButtonText: {
    fontSize: 18,
    color: '#111827',
  },
  qtyInput: {
    minWidth: 50,
    height: 32,
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 6,
    textAlign: 'center',
    fontSize: 16,
    fontWeight: '600',
    paddingVertical: 0,
    paddingHorizontal: 8,
  },
  summaryColumn: {
    marginBottom: 16,
    gap: 6,
  },
  summaryRowItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  summaryLabel: {
    fontSize: 14,
    color: '#6B7280',
  },
  summaryPrice: {
    fontSize: 16,
    fontWeight: '700',
    color: '#111827',
  },
  actionRow: {
    flexDirection: 'row',
    gap: 12,
  },
  addToCartButton: {
    flex: 1,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: '#2563EB',
    paddingVertical: 12,
    alignItems: 'center',
  },
  addToCartText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#2563EB',
  },
  buyNowButton: {
    flex: 1,
    borderRadius: 24,
    backgroundColor: '#2563EB',
    paddingVertical: 12,
    alignItems: 'center',
  },
  buyNowText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#FFF',
  },
  buttonDisabled: {
    opacity: 0.5,
  },
  alertWrapper: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 9999,
  },
});

export default HomeScreen;
