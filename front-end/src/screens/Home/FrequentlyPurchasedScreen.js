import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
  StatusBar,
  Image,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Icon from 'react-native-vector-icons/Ionicons';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import Colors from '../../style/Colors';
import { useNavigation } from '@react-navigation/native';
import { AuthService } from '../../services/authService';
import useCart from '../../hooks/useCart';
import { useCustomAlert } from '../../hooks/useCustomAlert';
import CustomAlert from '../../components/CustomAlert';
import ProductPurchaseModal from '../../components/ProductPurchaseModal';
import { API_CONFIG,X_API_KEY } from '../../constant/ApiConfig';
import { resolveProductImageSource } from '../../utils/productImage';

const FrequentlyPurchasedScreen = () => {
  const navigation = useNavigation();
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [customerInfo, setCustomerInfo] = useState(null);
  const [modalVisible, setModalVisible] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [quantity, setQuantity] = useState(1);
  const [addingToCart, setAddingToCart] = useState(false);

  const { addToCart, loading: cartLoading } = useCart();
  const { alertConfig, showAlert, hideAlert } = useCustomAlert();

  const LIMIT = 20;

  useEffect(() => {
    loadInitialData();
  }, []);

  const loadInitialData = async () => {
    setLoading(true);
    await loadCustomerInfo();
    await fetchProducts(1, true);
    setLoading(false);
  };

  const loadCustomerInfo = async () => {
    try {
      const info = await AuthService.getCustomerInfo();
      setCustomerInfo(info);
    } catch (error) {
      console.error('Error loading customer info:', error);
    }
  };

  const fetchProducts = async (pageNum = 1, reset = false) => {
    try {
      if (!customerInfo && !reset) return;

      const info = customerInfo || (await AuthService.getCustomerInfo());
      if (!info || !info.id) {
        console.error('Customer ID not found');
        return;
      }

      // Sử dụng API_CONFIG giống màn hình Home
      const apiUrl = `${API_CONFIG.HOME.TOP_PRODUCTS(info.id).split('&limit=')[0]}&limit=${LIMIT * pageNum}`;
      console.log('Fetching products from:', apiUrl);

      const response = await fetch(apiUrl, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          'X-API-KEY': X_API_KEY,
        },
      });

      const result = await response.json();

      if (result.status === 'success' && result.data) {
        if (reset) {
          setProducts(result.data);
        } else {
          setProducts(prev => [...prev, ...result.data]);
        }

        // Check if has more data
        setHasMore(result.data.length >= LIMIT * pageNum);
      } else {
        console.error('API returned error:', result);
        if (reset) setProducts([]);
      }
    } catch (error) {
      console.error('Error fetching products:', error);
      if (reset) setProducts([]);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    setPage(1);
    await fetchProducts(1, true);
    setRefreshing(false);
  };

  const loadMore = async () => {
    if (!loading && hasMore) {
      const nextPage = page + 1;
      setPage(nextPage);
      await fetchProducts(nextPage, false);
    }
  };

  const formatCurrency = (number) => {
    const price = parseFloat(number || 0);
    return price.toLocaleString('vi-VN') + 'đ';
  };

  const formatDate = (dateString) => {
    if (!dateString) return '';
    const date = new Date(dateString);
    return date.toLocaleDateString('vi-VN');
  };

  // Modal handlers
  const openModal = useCallback((product) => {
    setSelectedProduct(product);
    setQuantity(1);
    setModalVisible(true);
  }, []);

  const closeModal = useCallback(() => {
    setModalVisible(false);
    setSelectedProduct(null);
    setQuantity(1);
  }, []);

  const handleDecrease = useCallback(() => {
    setQuantity(q => (q > 1 ? q - 1 : 1));
  }, []);

  const handleIncrease = useCallback(() => {
    setQuantity(q => q + 1);
  }, []);

  const handleChangeQuantityInput = useCallback((text) => {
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

  const handleQuantityFocus = useCallback(() => {
    // Không làm gì cả
  }, []);

  const handleAddToCart = useCallback(async () => {
    if (!selectedProduct || addingToCart) return;

    const finalQuantity = parseInt(quantity) || 1;
    setAddingToCart(true);

    try {
      const productForCart = {
        id: selectedProduct.product_id,
        name: selectedProduct.name,
        price: parseFloat(selectedProduct.price || 0),
        code: selectedProduct.code,
        unitName: selectedProduct.unit?.name || selectedProduct.unit?.code,
        brandName: selectedProduct.brand?.name || selectedProduct.brand?.code,
      };

      console.log('🛒 Adding to cart:', { product: productForCart, quantity: finalQuantity });

      const result = await addToCart(productForCart, finalQuantity);

      if (result.success) {
        showAlert(
          'Thành công',
          `Đã thêm ${finalQuantity} ${productForCart.unitName || 'sản phẩm'} vào giỏ hàng`,
          [
            {
              text: 'Tiếp tục mua',
              style: 'cancel',
              onPress: closeModal,
            },
            {
              text: 'Xem giỏ hàng',
              onPress: () => {
                closeModal();
                navigation.navigate('BuyScreen');
              },
            },
          ]
        );
      } else {
        showAlert('Lỗi', 'Không thể thêm vào giỏ hàng', [
          { text: 'Đóng' }
        ]);
      }
    } catch (error) {
      console.error('Add to cart error:', error);
      showAlert('Lỗi', 'Đã có lỗi xảy ra khi thêm vào giỏ hàng', [
        { text: 'Đóng' }
      ]);
    } finally {
      setAddingToCart(false);
    }
  }, [selectedProduct, quantity, addToCart, addingToCart, closeModal, navigation, showAlert]);

  const handleBuyNow = useCallback(async () => {
    if (!selectedProduct || addingToCart) return;

    const finalQuantity = parseInt(quantity) || 1;
    setAddingToCart(true);

    try {
      const productForCart = {
        id: selectedProduct.product_id,
        name: selectedProduct.name,
        price: parseFloat(selectedProduct.price || 0),
        code: selectedProduct.code,
        unitName: selectedProduct.unit?.name || selectedProduct.unit?.code,
        brandName: selectedProduct.brand?.name || selectedProduct.brand?.code,
      };

      const result = await addToCart(productForCart, finalQuantity);

      if (result.success) {
        closeModal();
        navigation.navigate('BuyScreen');
      } else {
        showAlert('Lỗi', result.error || 'Không thể thêm vào giỏ hàng', [
          { text: 'Đóng' }
        ]);
      }
    } catch (error) {
      console.error('Buy now error:', error);
      showAlert('Lỗi', 'Đã có lỗi xảy ra', [
        { text: 'Đóng' }
      ]);
    } finally {
      setAddingToCart(false);
    }
  }, [selectedProduct, quantity, addToCart, addingToCart, closeModal, navigation, showAlert]);

  const subtotal = useMemo(() => {
    const finalQuantity = parseInt(quantity) || 1;
    return selectedProduct && finalQuantity 
      ? parseFloat(selectedProduct.price || 0) * finalQuantity 
      : 0;
  }, [selectedProduct, quantity]);

  const renderProductCard = ({ item, index }) => (
    <View 
      style={[
        styles.productCardWrapper,
        index % 2 === 1 && styles.productCardWrapperRight
      ]}
    >
      <View style={styles.productCard}>
        <View style={styles.productImageWrapper}>
          <Image
            source={resolveProductImageSource(item.image)}
            style={styles.productImage}
            resizeMode="cover"
          />
        </View>
        <View style={styles.productInfo}>
          <Text style={styles.productName} numberOfLines={2}>{item.name}</Text>
          {/* <View style={styles.productInfoRow}>
            <Text style={styles.productLabel}>Mã SP</Text>
            <Text style={styles.productValue} numberOfLines={1}>
              {item.code}
            </Text>
          </View> */}
          <View style={styles.productInfoRow}>
            <Text style={styles.productLabel}>NSX</Text>
            <Text style={styles.productValue} numberOfLines={1}>
              {item.brand?.name || item.brand?.code || 'N/A'}
            </Text>
          </View>
          <View style={styles.productInfoRow}>
            <Text style={styles.productLabel}>Đơn vị</Text>
            <Text style={styles.productValue}>
              {item.unit?.name || item.unit?.code || 'N/A'}
            </Text>
          </View>
          <View style={styles.productInfoRow}>
            <Text style={styles.productLabel}>Giá</Text>
            <Text style={styles.productPriceValue}>{formatCurrency(item.price)}</Text>
          </View>
          <TouchableOpacity 
            style={styles.buyButton} 
            activeOpacity={0.7}
            onPress={() => openModal(item)}
          >
            <Text style={styles.buyButtonText}>Chọn mua</Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );

  const renderEmpty = () => (
    <View style={styles.emptyContainer}>
      <Icon name="cube-outline" size={80} color={Colors.textLight} />
      <Text style={styles.emptyTitle}>Chưa có sản phẩm thường mua</Text>
      <Text style={styles.emptySubtitle}>
        Bạn chưa có lịch sử mua hàng nào
      </Text>
    </View>
  );

  const renderFooter = () => {
    if (!loading || !hasMore) return null;
    return (
      <View style={styles.footerLoader}>
        <ActivityIndicator size="small" color={Colors.primary} />
        <Text style={styles.footerText}>Đang tải thêm...</Text>
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor={Colors.primary} />

      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => navigation.goBack()}
          activeOpacity={0.7}
        >
          <Icon name="arrow-back" size={24} color={Colors.white} />
        </TouchableOpacity>
        <View style={styles.headerCenter}>
          <Text style={styles.headerTitle}>Sản phẩm thường mua</Text>
        </View>
        <View style={styles.headerRight} />
      </View>


      {/* Product List */}
      {loading && products.length === 0 ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={Colors.primary} />
          <Text style={styles.loadingText}>Đang tải dữ liệu...</Text>
        </View>
      ) : (
        <FlatList
          data={products}
          renderItem={renderProductCard}
          keyExtractor={(item, index) => `${item.product_id}-${index}`}
          numColumns={2}
          contentContainerStyle={styles.listContainer}
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={renderEmpty}
          ListFooterComponent={renderFooter}
          onEndReached={loadMore}
          onEndReachedThreshold={0.5}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              colors={[Colors.primary]}
              tintColor={Colors.primary}
            />
          }
        />
      )}

      {/* Modal */}
      <ProductPurchaseModal
        visible={modalVisible}
        product={selectedProduct}
        brandDisplay={selectedProduct?.brand?.name || selectedProduct?.brand?.code || 'N/A'}
        unitDisplay={selectedProduct?.unit?.name || selectedProduct?.unit?.code || 'N/A'}
        priceValue={selectedProduct?.price}
        subtotalValue={subtotal}
        quantity={quantity}
        onClose={closeModal}
        onDecrease={handleDecrease}
        onIncrease={handleIncrease}
        onChangeQuantity={handleChangeQuantityInput}
        onQuantityBlur={handleQuantityBlur}
        onQuantityFocus={handleQuantityFocus}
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
    backgroundColor: Colors.white,
  },
  header: {
    backgroundColor: Colors.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  backButton: {
    padding: 8,
  },
  headerCenter: {
    flex: 1,
    alignItems: 'center',
    paddingHorizontal: 8,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: Colors.white,
  },
  headerRight: {
    width: 40,
  },
  statsBar: {
    backgroundColor: Colors.white,
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingVertical: 12,
    marginBottom: 8,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  statItem: {
    alignItems: 'center',
  },
  statValue: {
    fontSize: 18,
    fontWeight: 'bold',
    color: Colors.text,
    marginTop: 4,
  },
  statLabel: {
    fontSize: 12,
    color: Colors.textLight,
    marginTop: 2,
  },
  listContainer: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    paddingBottom: 40,
  },
  productCardWrapper: {
    width: '48%',
    marginBottom: 12,
  },
  productCardWrapperRight: {
    marginLeft: '4%',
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
    color: '#FFF',
    fontSize: 13,
    fontWeight: '600',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 40,
  },
  loadingText: {
    marginTop: 12,
    fontSize: 14,
    color: Colors.textLight,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 60,
    paddingHorizontal: 32,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: Colors.text,
    marginTop: 16,
    marginBottom: 8,
  },
  emptySubtitle: {
    fontSize: 14,
    color: Colors.textLight,
    textAlign: 'center',
  },
  footerLoader: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 16,
    gap: 8,
  },
  footerText: {
    fontSize: 13,
    color: Colors.textLight,
  },
  modalOverlay: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(0,0,0,0.4)',
  },
  modalBackdrop: { flex: 1 },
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
  closeButton: { position: 'absolute', right: 0, padding: 4 },
  sheetProductSection: { paddingBottom: 0 },
  sheetProductInfo: { flex: 1 },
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
  sheetInfoLabel: { fontSize: 13, color: '#6B7280', fontWeight: '500' },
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
  sheetBlock: { marginBottom: 16 },
  sheetLabel: { fontSize: 13, color: '#6B7280', marginBottom: 8 },
  qtyRow: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  qtyButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#D1D5DB',
    justifyContent: 'center',
    alignItems: 'center',
  },
  qtyButtonText: { fontSize: 18, color: '#111827' },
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
  summaryColumn: { marginBottom: 16, gap: 6 },
  summaryRowItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  summaryLabel: { fontSize: 14, color: '#6B7280' },
  summaryPrice: { fontSize: 16, fontWeight: '700', color: '#111827' },
  actionRow: { flexDirection: 'row', gap: 12 },
  addToCartButton: {
    flex: 1,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: '#2563EB',
    paddingVertical: 12,
    alignItems: 'center',
  },
  addToCartText: { fontSize: 14, fontWeight: '600', color: '#2563EB' },
  buyNowButton: {
    flex: 1,
    borderRadius: 24,
    backgroundColor: '#2563EB',
    paddingVertical: 12,
    alignItems: 'center',
  },
  buyNowText: { fontSize: 14, fontWeight: '600', color: '#FFF' },
  buttonDisabled: { opacity: 0.5 },
  alertWrapper: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 9999,
  },
});

export default FrequentlyPurchasedScreen;