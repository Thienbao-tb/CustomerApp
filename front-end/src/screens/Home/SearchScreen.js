import React, { useState, useCallback, useMemo } from 'react';
import { useWindowDimensions } from 'react-native';
import RenderHtml from 'react-native-render-html';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  StatusBar,
  ActivityIndicator,
  FlatList,
  Image,
  Modal,
} from 'react-native';


import { SafeAreaView } from 'react-native-safe-area-context';
import Icon from 'react-native-vector-icons/Ionicons';
import Colors from '../../style/Colors';
import { useNavigation } from '@react-navigation/native';
import { useProductSearch } from '../../hooks/useProductSearch';
import useCart from '../../hooks/useCart';
import { useCustomAlert } from '../../hooks/useCustomAlert';
import CustomAlert from '../../components/CustomAlert';
import ProductPurchaseModal from '../../components/ProductPurchaseModal';
import { resolveProductImageSource } from '../../utils/productImage';
import ProductService from '../../services/ProductService';

// Constants
const TOP_SEARCHES = ['Tadimax', 'Acetaphen', 'Urgotul SSD 10cm x 12cm', 'Poema New'];

const SearchScreen = () => {
  const navigation = useNavigation();
  const [modalVisible, setModalVisible] = useState(false);
  const [detailModalVisible, setDetailModalVisible] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [selectedDetailProduct, setSelectedDetailProduct] = useState(null);
  const [quantity, setQuantity] = useState(1);
  const [addingToCart, setAddingToCart] = useState(false);
  const [loadingDetail, setLoadingDetail] = useState(false);

  const { addToCart, loading: cartLoading } = useCart();
  const { alertConfig, showAlert, hideAlert } = useCustomAlert();

  
  const {
    searchText,
    debouncedSearch,
    searchHistory,
    showResults,
    products,
    pagination,
    isLoading,
    isFetching,
    isFetchingNextPage,
    isError,
    error,
    isEmpty,
    hasMore,
    handleSearchTextChange,
    handleSearchSubmit,
    searchFromHistory,
    clearSearch,
    removeFromHistory,
    clearAllHistory,
    loadMore,
  } = useProductSearch({
    debounceDelay: 500,
    perPage: 20,
  });

  // Modal handlers
  const openModal = useCallback((product) => {
    setSelectedProduct(product);
    setQuantity(1);
    setModalVisible(true);
  }, []);

  const openDetailModal = useCallback(async (product) => {
    setSelectedDetailProduct(product);
    setDetailModalVisible(true);
    // Fetch full detail to get product_detail HTML
    if (!product.product_detail) {
      setLoadingDetail(true);
      try {
        const fullProduct = await ProductService.getProductById(product.id);
        setSelectedDetailProduct(fullProduct);
      } catch (e) {
        console.warn('Could not fetch product detail:', e);
      } finally {
        setLoadingDetail(false);
      }
    }
  }, []);

  const closeDetailModal = useCallback(() => {
    setDetailModalVisible(false);
    setSelectedDetailProduct(null);
  }, []);

  const handleBuyFromDetail = useCallback(() => {
    if (!selectedDetailProduct) return;
    closeDetailModal();
    openModal(selectedDetailProduct);
  }, [selectedDetailProduct, closeDetailModal, openModal]);

  const closeModal = useCallback(() => {
    setModalVisible(false);
    setSelectedProduct(null);
    setQuantity(1);
  }, []);

  const formatCurrency = useCallback((number) => {
    const price = parseFloat(number || 0);
    return price.toLocaleString('vi-VN') + 'đ';
  }, []);

  const handleDecrease = useCallback(() => {
    setQuantity(q => (q > 1 ? q - 1 : 1));
  }, []);

  const handleIncrease = useCallback(() => {
    setQuantity(q => q + 1);
  }, []);

  // ✅ FIXED: Xử lý input số lượng đúng cách - cho phép để trống
  const handleChangeQuantityInput = useCallback((text) => {
    const cleaned = text.replace(/[^0-9]/g, '');
    if (cleaned === '') {
      setQuantity('');
      return;
    }
    const num = parseInt(cleaned, 10);
    setQuantity(num > 0 ? num : 1);
  }, []);

  // ✅ FIXED: Xử lý khi blur khỏi input
  const handleQuantityBlur = useCallback(() => {
    if (quantity === '' || quantity === 0) {
      setQuantity(1);
    }
  }, [quantity]);

  // ✅ FIXED: Xử lý focus
  const handleQuantityFocus = useCallback(() => {
    // Không làm gì cả - để tránh select all khi đang nhập
  }, []);

  const handleAddToCart = useCallback(async () => {
    if (!selectedProduct || addingToCart) return;

    const finalQuantity = parseInt(quantity) || 1;

    setAddingToCart(true);

    try {
      const productForCart = {
        id: selectedProduct.id,
        name: selectedProduct.name,
        price: parseFloat(selectedProduct.price || 0),
        code: selectedProduct.code,
        unitName: selectedProduct.unitName || selectedProduct.unitCode,
        brandName: selectedProduct.brandName || selectedProduct.brandCode,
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
        id: selectedProduct.id,
        name: selectedProduct.name,
        price: parseFloat(selectedProduct.price || 0),
        code: selectedProduct.code,
        unitName: selectedProduct.unitName || selectedProduct.unitCode,
        brandName: selectedProduct.brandName || selectedProduct.brandCode,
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

  const keyExtractor = useCallback((item, index) => `${item.id}-${index}`, []);

  const renderProductItem = useCallback(({ item, index }) => (
    <View 
      style={[
        styles.productCardWrapper,
        index % 2 === 1 && styles.productCardWrapperRight
      ]}
    >
      <ProductCard
        product={item}
        onPressCard={openDetailModal}
        onPressBuy={openModal}
        formatCurrency={formatCurrency}
      />
    </View>
  ), [openDetailModal, openModal, formatCurrency]);

  const renderFooter = useCallback(() => {
    if (!isFetchingNextPage) return null;
    return (
      <View style={styles.footerLoader}>
        <ActivityIndicator size="small" color={Colors.primary} />
        <Text style={styles.loadingMoreText}>Đang tải thêm...</Text>
      </View>
    );
  }, [isFetchingNextPage]);

  const renderEmptyComponent = useCallback(() => {
    if (isLoading && products.length === 0) {
      return (
        <View style={styles.emptyContainer}>
          <ActivityIndicator size="large" color={Colors.primary} />
          <Text style={styles.emptyText}>Đang tìm kiếm...</Text>
        </View>
      );
    }

    if (isFetching && products.length === 0) {
      return (
        <View style={styles.emptyContainer}>
          <ActivityIndicator size="large" color={Colors.primary} />
          <Text style={styles.emptyText}>Đang tìm kiếm...</Text>
        </View>
      );
    }

    if (isError) {
      return (
        <View style={styles.emptyContainer}>
          <Icon name="alert-circle-outline" size={48} color={Colors.textLight} />
          <Text style={styles.emptyText}>Có lỗi xảy ra</Text>
          <Text style={styles.emptySubText}>{error?.message || 'Vui lòng thử lại'}</Text>
        </View>
      );
    }

    if (!isLoading && !isFetching && products.length === 0 && debouncedSearch.trim().length >= 2) {
      return (
        <View style={styles.emptyContainer}>
          <Icon name="search-outline" size={48} color={Colors.textLight} />
          <Text style={styles.emptyText}>Không tìm thấy sản phẩm</Text>
          <Text style={styles.emptySubText}>
            Không có kết quả cho "{debouncedSearch}"
          </Text>
        </View>
      );
    }

    return null;
  }, [isLoading, isFetching, isError, products.length, debouncedSearch, error]);

  const handleEndReached = useCallback(() => {
    console.log('🔽 [END REACHED]', {
      hasMore,
      isFetchingNextPage,
      isFetching,
      productsCount: products.length
    });

    if (hasMore && !isFetchingNextPage && !isFetching) {
      console.log('✅ [END REACHED] Loading more...');
      loadMore();
    } else {
      console.log('⏹️ [END REACHED] Skipped');
    }
  }, [hasMore, isFetchingNextPage, isFetching, loadMore, products.length]);

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor={Colors.primary} />

      {/* AppBar */}
      <View style={styles.appBar}>
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          style={styles.backButton}
          activeOpacity={0.7}
        >
          <Icon name="chevron-back-outline" size={24} color={Colors.white} />
        </TouchableOpacity>

        <View style={styles.searchInputContainer}>
          <Icon name="search-outline" size={20} color={Colors.textLight} style={styles.searchIcon} />
          <TextInput
            style={styles.searchInput}
            placeholder="Tìm kiếm sản phẩm..."
            placeholderTextColor={Colors.textLight}
            value={searchText}
            onChangeText={handleSearchTextChange}
            onSubmitEditing={handleSearchSubmit}
            returnKeyType="search"
            autoFocus
          />
          {searchText.length > 0 && (
            <TouchableOpacity onPress={clearSearch} activeOpacity={0.7}>
              <Icon name="close-circle" size={20} color={Colors.textLight} />
            </TouchableOpacity>
          )}
        </View>
      </View>

      {/* Content */}
      {!showResults ? (
        <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
          {/* Lịch sử tìm kiếm */}
          {searchHistory.length > 0 && (
            <View style={styles.section}>
              <View style={styles.sectionHeader}>
                <Text style={styles.sectionTitle}>Lịch sử tìm kiếm</Text>
                <TouchableOpacity activeOpacity={0.7} onPress={clearAllHistory}>
                  <Text style={styles.clearText}>Xóa tất cả</Text>
                </TouchableOpacity>
              </View>
              {searchHistory.map((item, index) => (
                <TouchableOpacity
                  key={`history-${index}`}
                  style={styles.historyItem}
                  activeOpacity={0.7}
                  onPress={() => searchFromHistory(item)}
                >
                  <Icon name="time-outline" size={20} color={Colors.textLight} />
                  <Text style={styles.historyText}>{item}</Text>
                  <TouchableOpacity 
                    activeOpacity={0.7}
                    onPress={() => removeFromHistory(index)}
                  >
                    <Icon name="close" size={18} color={Colors.textLight} />
                  </TouchableOpacity>
                </TouchableOpacity>
              ))}
            </View>
          )}

          {/* Tra cứu hàng đầu */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Tra cứu hàng đầu</Text>
            <View style={styles.tagsContainer}>
              {TOP_SEARCHES.map((item, index) => (
                <TouchableOpacity
                  key={`tag-${index}`}
                  style={styles.tag}
                  activeOpacity={0.7}
                  onPress={() => searchFromHistory(item)}
                >
                  <Text style={styles.tagText}>{item}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        </ScrollView>
      ) : (
        <View style={styles.resultsContainer}>
          {/* Sort header */}
          <View style={styles.sortContainer}>
            <View style={styles.sortLabelContainer}>
              <Text style={styles.sortLabel}>
                {pagination?.total_records 
                  ? `${pagination.total_records} kết quả` 
                  : products.length > 0 
                  ? `${products.length} kết quả`
                  : 'Kết quả tìm kiếm'}
              </Text>
              {(isFetching || searchText !== debouncedSearch) && (
                <ActivityIndicator 
                  size="small" 
                  color={Colors.primary} 
                  style={{ marginLeft: 8 }}
                />
              )}
            </View>
            {pagination && pagination.total_records > products.length && (
              <Text style={styles.sortSubLabel}>
                Hiển thị {products.length}/{pagination.total_records}
              </Text>
            )}
          </View>

          {/* Products Grid */}
          <FlatList
            data={products}
            renderItem={renderProductItem}
            keyExtractor={keyExtractor}
            numColumns={2}
            contentContainerStyle={styles.productsGrid}
            showsVerticalScrollIndicator={false}
            ListEmptyComponent={renderEmptyComponent}
            ListFooterComponent={renderFooter}
            onEndReached={handleEndReached}
            onEndReachedThreshold={0.3}
            removeClippedSubviews={false}
            maxToRenderPerBatch={10}
            updateCellsBatchingPeriod={50}
            initialNumToRender={10}
            windowSize={10}
          />
        </View>
      )}

      {/* Modal */}
      <ProductDetailModal
        visible={detailModalVisible}
        product={selectedDetailProduct}
        onClose={closeDetailModal}
        onPressBuy={handleBuyFromDetail}
        formatCurrency={formatCurrency}
        loadingDetail={loadingDetail}
      />

      {/* Modal chọn số lượng */}
      <ProductPurchaseModal
        visible={modalVisible}
        product={selectedProduct}
        brandDisplay={selectedProduct?.brandName || selectedProduct?.brandCode || 'N/A'}
        unitDisplay={selectedProduct?.unitName || selectedProduct?.unitCode || 'N/A'}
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
};

const ProductDetailModal = React.memo(({ visible, product, onClose, onPressBuy, formatCurrency, loadingDetail }) => {
  const { width } = useWindowDimensions();
  if (!product) return null;

  const imageSource = resolveProductImageSource(product.image);
  const hasDetail = product.product_detail && product.product_detail.trim().length > 0;

  const tagsStyles = {
    body: { fontSize: 13, color: '#374151', lineHeight: 20 },
    p: { marginBottom: 8, marginTop: 0 },
    h2: { fontSize: 14, fontWeight: '700', color: '#111827', marginTop: 12, marginBottom: 6 },
  };

  return (
    <Modal
      transparent
      visible={visible}
      animationType="fade"
      onRequestClose={onClose}
    >
      <View style={styles.detailModalOverlay}>
        <TouchableOpacity style={styles.detailModalBackdrop} activeOpacity={1} onPress={onClose} />
        <View style={styles.detailModalCard}>
          <View style={styles.detailHeader}>
            <Text style={styles.detailTitle}>Chi tiết sản phẩm</Text>
            <TouchableOpacity onPress={onClose} style={styles.detailCloseButton} activeOpacity={0.7}>
              <Icon name="close" size={22} color="#6B7280" />
            </TouchableOpacity>
          </View>

          <ScrollView
            style={styles.detailBody}
            contentContainerStyle={styles.detailBodyContent}
            showsVerticalScrollIndicator={false}
          >
            <Image source={imageSource} style={styles.detailImage} resizeMode="contain" />

            <Text style={styles.detailProductName}>{product.name || 'N/A'}</Text>

            {loadingDetail ? (
              <View style={styles.detailLoadingContainer}>
                <ActivityIndicator size="small" color={Colors.primary} />
                <Text style={styles.detailLoadingText}>Đang tải mô tả...</Text>
              </View>
            ) : hasDetail ? (
              <RenderHtml
                contentWidth={width - 64}
                source={{ html: product.product_detail }}
                tagsStyles={tagsStyles}
              />
            ) : (
              <Text style={styles.detailNoContent}>Chưa có mô tả chi tiết.</Text>
            )}
          </ScrollView>

          <View style={styles.detailFooter}>
            <TouchableOpacity style={styles.detailBuyButton} onPress={onPressBuy} activeOpacity={0.8}>
              <Text style={styles.detailBuyText}>Chọn mua</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
});

// ProductCard
const ProductCard = React.memo(({ product, onPressCard, onPressBuy, formatCurrency }) => {
  const price = useMemo(() => parseFloat(product.price || 0), [product.price]);
  const imageSource = useMemo(
    () => resolveProductImageSource(product.image),
    [product.image],
  );

  const handlePressCard = useCallback(() => {
    onPressCard(product);
  }, [onPressCard, product]);

  const handlePressBuy = useCallback(() => {
    onPressBuy(product);
  }, [onPressBuy, product]);

  return (
    <View style={styles.productCard}>
      <TouchableOpacity onPress={handlePressCard} activeOpacity={0.85}>
        <View style={styles.productImageWrapper}>
          <Image
            source={imageSource}
            style={styles.productImage}
            resizeMode="cover"
          />
        </View>
        <View style={styles.productInfo}>
          <Text style={styles.productName} numberOfLines={2}>{product.name}</Text>
          {/* <View style={styles.productInfoRow}>
            <Text style={styles.productLabel}>Mã SP</Text>
            <Text style={styles.productValue} numberOfLines={1}>
              {product.code}
            </Text>
          </View> */}
          <View style={styles.productInfoRow}>
            <Text style={styles.productLabel}>NSX</Text>
            <Text style={styles.productValue} numberOfLines={1}>
              {product.brandName || product.brandCode || 'N/A'}
            </Text>
          </View>
          <View style={styles.productInfoRow}>
            <Text style={styles.productLabel}>Đơn vị</Text>
            <Text style={styles.productValue}>
              {product.unitName || product.unitCode || 'N/A'}
            </Text>
          </View>
          <View style={styles.productInfoRow}>
            <Text style={styles.productLabel}>Giá</Text>
            <Text style={styles.productPriceValue}>{formatCurrency(price)}</Text>
          </View>
        </View>
      </TouchableOpacity>
      <View style={styles.productActionContainer}>
        <TouchableOpacity
          style={styles.buyButton}
          onPress={handlePressBuy}
          activeOpacity={0.7}
        >
          <Text style={styles.buyButtonText}>Chọn mua</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}, (prevProps, nextProps) => {
  return prevProps.product.id === nextProps.product.id &&
         prevProps.product.price === nextProps.product.price;
});

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.white },
  appBar: {
    backgroundColor: Colors.primary,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 10,
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
  },
  backButton: { padding: 8, marginRight: 4 },
  searchInputContainer: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.white,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  searchIcon: { marginRight: 8 },
  searchInput: {
    flex: 1,
    fontSize: 14,
    color: Colors.text,
    paddingVertical: 0,
  },
  content: { flex: 1 },
  resultsContainer: { flex: 1 },
  section: {
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#E0E0E0',
  },
    productsGridContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginHorizontal: -6, // Để tạo khoảng cách đều
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: Colors.text,
  },
  clearText: { fontSize: 14, color: Colors.primary },
  historyItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    gap: 12,
  },
  historyText: { flex: 1, fontSize: 14, color: Colors.text },
  tagsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 12,
  },
  tag: {
    backgroundColor: Colors.backgroundLight,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#E0E0E0',
  },
  tagText: { fontSize: 13, color: Colors.text },
  sortContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#E0E0E0',
  },
  sortLabelContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  sortLabel: { fontSize: 13, color: Colors.text, fontWeight: '600' },
  sortSubLabel: { fontSize: 12, color: Colors.textLight },
  productsGrid: { 
    paddingHorizontal: 16, 
    paddingVertical: 12,
    // ✅ ADD: Padding bottom để trigger onEndReached dễ hơn
    paddingBottom: 40,
  },
  productCardWrapper: { width: '48%', marginBottom: 12 },
  productCardWrapperRight: { marginLeft: '4%' },
  productCard: {
    width: '100%',
    backgroundColor: '#fff',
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
  productActionContainer: {
    paddingHorizontal: 12,
    paddingBottom: 12,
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
  productLabel: { fontSize: 12, color: '#6B7280', fontWeight: '500' },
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
    elevation: 2,
    shadowColor: '#2563EB',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
  },
  buyButtonText: { color: '#FFF', fontSize: 13, fontWeight: '600' },
  detailModalOverlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.45)',
    paddingHorizontal: 16,
  },
  detailModalBackdrop: {
    ...StyleSheet.absoluteFillObject,
  },
  detailModalCard: {
    width: '100%',
    maxWidth: 430,
    maxHeight: '82%',
    backgroundColor: '#FFF',
    borderRadius: 16,
    overflow: 'hidden',
  },
  detailHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  detailTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#111827',
  },
  detailCloseButton: {
    position: 'absolute',
    right: 12,
    top: 12,
    padding: 6,
  },
  detailBody: {
    maxHeight: 420,
  },
  detailBodyContent: {
    padding: 16,
  },
  detailImage: {
    width: '100%',
    height: 220,
    borderRadius: 10,
    backgroundColor: '#F9FAFB',
    marginBottom: 14,
  },
  detailProductName: {
    fontSize: 17,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 12,
  },
  detailInfoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
    gap: 12,
  },
  detailLabel: {
    fontSize: 13,
    color: '#6B7280',
  },
  detailValue: {
    flex: 1,
    textAlign: 'right',
    fontSize: 13,
    fontWeight: '600',
    color: '#111827',
  },
  detailPrice: {
    fontSize: 16,
    fontWeight: '800',
    color: '#2563EB',
  },
  detailNoContent: {
    fontSize: 13,
    color: '#9CA3AF',
    fontStyle: 'italic',
    textAlign: 'center',
    paddingVertical: 16,
  },
  detailLoadingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 20,
    gap: 8,
  },
  detailLoadingText: {
    fontSize: 13,
    color: Colors.textLight,
  },
  detailFooter: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
    backgroundColor: '#FFF',
  },
  detailBuyButton: {
    backgroundColor: '#2563EB',
    borderRadius: 10,
    alignItems: 'center',
    paddingVertical: 12,
  },
  detailBuyText: {
    color: '#FFF',
    fontSize: 14,
    fontWeight: '700',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 60,
    paddingHorizontal: 32,
  },
  emptyText: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.text,
    marginTop: 16,
    textAlign: 'center',
  },
  emptySubText: {
    fontSize: 14,
    color: Colors.textLight,
    marginTop: 8,
    textAlign: 'center',
  },
  footerLoader: { paddingVertical: 20, alignItems: 'center' },
  loadingMoreText: { marginTop: 8, fontSize: 13, color: Colors.textLight },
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
  
});
export default SearchScreen;