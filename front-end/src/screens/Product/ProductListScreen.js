

import React, { useState, useRef, useEffect, useMemo, useCallback } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  FlatList,
  StyleSheet,
  StatusBar,
  TextInput,
  Animated,
  Dimensions,
  ActivityIndicator,
  RefreshControl,
  ScrollView,
  Image,
  Modal,
  useWindowDimensions,
} from 'react-native';
import RenderHtml from 'react-native-render-html';
import Icon from 'react-native-vector-icons/Ionicons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useRoute } from '@react-navigation/native';
import { usePharmacyTabs } from '../../hooks/usePharmacyTabs';
import useCart from '../../hooks/useCart';
import Colors from '../../style/Colors';
import { useCustomAlert } from '../../hooks/useCustomAlert';
import CustomAlert from '../../components/CustomAlert';
import ProductPurchaseModal from '../../components/ProductPurchaseModal';
import { resolveProductImageSource } from '../../utils/productImage';
import ProductService from '../../services/ProductService';

const { width } = Dimensions.get('window');
const TAB_WIDTH = width / 4;

// ✅ Debounce hook
const useDebounce = (value, delay = 500) => {
  const [debouncedValue, setDebouncedValue] = useState(value);

  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedValue(value);
    }, delay);

    return () => {
      clearTimeout(handler);
    };
  }, [value, delay]);

  return debouncedValue;
};

// ✅ Header component
const PharmacyHeader = React.memo(({ 
  title, 
  cartItemCount, 
  onHomePress, 
  onSearchPress, 
  onCartPress 
}) => {
  const badgeText = useMemo(() => {
    const count = Number(cartItemCount) || 0;
    return count > 99 ? '99+' : count.toString();
  }, [cartItemCount]);

  return (
    <View style={styles.header}>
      <TouchableOpacity style={styles.headerLeft} onPress={onHomePress}>
        <Icon name="home" size={24} color={Colors.primary} />
      </TouchableOpacity>
      <Text style={styles.headerTitle}>{title}</Text>
      <View style={styles.headerRight}>
        <TouchableOpacity onPress={onSearchPress}>
          <Icon name="search-outline" size={24} color="#111827" />
        </TouchableOpacity>
        <TouchableOpacity style={styles.cartContainer} onPress={onCartPress}>
          <Icon name="cart-outline" size={24} color="#111827" />
          {cartItemCount > 0 && (
            <View style={styles.badge}>
              <Text style={styles.badgeText}>{badgeText}</Text>
            </View>
          )}
        </TouchableOpacity>
      </View>
    </View>
  );
});

// ✅ TabBar component
const TabBar = React.memo(({ 
  tabs, 
  activeTab, 
  scrollViewRef, 
  scrollX, 
  translateX,
  onTabPress 
}) => {
  return (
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
      <ScrollView
        ref={scrollViewRef}
        horizontal
        showsHorizontalScrollIndicator={false}
        scrollEventThrottle={16}
        onScroll={Animated.event(
          [{ nativeEvent: { contentOffset: { x: scrollX } } }],
          { useNativeDriver: false },
        )}
        style={styles.tabScrollContainer}
      >
        <View style={styles.tabContainer}>
          {tabs.map((tab, index) => (
            <TouchableOpacity
              key={tab.key}
              style={[styles.tab, { width: TAB_WIDTH }]}
              onPress={() => onTabPress(tab.key, index)}
            >
              <Text
                style={[
                  styles.tabText,
                  activeTab === tab.key && styles.activeTabText,
                ]}
              >
                {tab.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </ScrollView>
    </View>
  );
});

// ✅ Search Input Section
const SearchInputSection = React.memo(({ 
  searchQuery,
  onSearchChange,
  onSearchClear,
  onSearchFocus,
  onSearchBlur,
}) => {
  return (
    <View style={styles.searchContainer}>
      <View style={styles.searchInputWrapper}>
        <Icon name="search-outline" size={20} color="#9CA3AF" style={styles.searchIcon} />
        <TextInput
          style={styles.searchInput}
          placeholder="Tìm kiếm sản phẩm..."
          placeholderTextColor="#9CA3AF"
          value={searchQuery}
          onChangeText={onSearchChange}
          onFocus={onSearchFocus}
          onBlur={onSearchBlur}
          returnKeyType="search"
          autoCorrect={false}
        />
        {searchQuery.length > 0 && (
          <TouchableOpacity onPress={onSearchClear} style={styles.searchClearButton}>
            <Icon name="close-circle" size={20} color="#9CA3AF" />
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
});

export default function PharmacyApp() {
  const navigation = useNavigation();
  const route = useRoute();
  const { cartItemCount = 0, addToCart } = useCart();
  const { alertConfig, showAlert, hideAlert } = useCustomAlert();

  const scrollViewRef = useRef(null);
  const animatedValue = useRef(new Animated.Value(0)).current;
  const scrollX = useRef(new Animated.Value(0)).current;
  const [modalVisible, setModalVisible] = useState(false);
  const [detailModalVisible, setDetailModalVisible] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [selectedDetailProduct, setSelectedDetailProduct] = useState(null);
  const [quantity, setQuantity] = useState(1);
  const [addingToCart, setAddingToCart] = useState(false);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const detailRequestIdRef = useRef(0);

  // ✅ Search states
  const [searchQuery, setSearchQuery] = useState('');
  const [isSearching, setIsSearching] = useState(false);

  // ✅ Sort state
  const [sortBy, setSortBy] = useState(null);

  const tabs = useMemo(() => [
    { key: 'thuoc', label: 'Thuốc', categoryId: 2 },
    { key: 'chuc-nang', label: 'Thực phẩm\nchức năng', categoryId: 3 },
    { key: 'my-pham', label: 'Mỹ phẩm', categoryId: 5 },
    { key: 'dung-cu-y-te', label: 'Vật tư y tế', categoryId: 4 },
    { key: 'khuyen-mai', label: 'Khuyến mãi', categoryId: 1 },
  ], []);

  const tabTitles = useMemo(() => ({
    thuoc: 'Thuốc',
    'chuc-nang': 'Thực phẩm chức năng',
    'my-pham': 'Mỹ phẩm',
    'dung-cu-y-te': 'Vật tư y tế',
    'khuyen-mai': 'Khuyến mãi',
  }), []);

  const {
    activeTab,
    activeCategoryId,
    currentTabData,
    switchTab,
    refreshCurrentTab,
    loadMore,
    setSortBy: setTabSortBy,
  } = usePharmacyTabs(tabs);

  const { 
    products, 
    pagination, 
    loading, 
    fetching,
    fetchingMore,
    error, 
    loaded,
    isEmpty,
    hasMore,
  } = currentTabData;

  const scrollToTab = useCallback((index) => {
    if (scrollViewRef.current) {
      let scrollToX = 0;
      if (index === 0) {
        scrollToX = 0;
      } else if (index === tabs.length - 1) {
        scrollToX = (tabs.length - 4) * TAB_WIDTH;
      } else {
        scrollToX = (index - 1) * TAB_WIDTH;
      }
      scrollViewRef.current.scrollTo({
        x: Math.max(0, scrollToX),
        animated: true,
      });
    }
  }, [tabs.length]);

  const animateTabIndicator = useCallback((index) => {
    Animated.spring(animatedValue, {
      toValue: index * TAB_WIDTH,
      useNativeDriver: false,
      friction: 8,
      tension: 40,
    }).start();
  }, [animatedValue]);

  // ✅ FIX: Chỉ chạy 1 lần khi có tabKey từ navigation
  const hasProcessedTabKey = useRef(false);
  
  useEffect(() => {
    if (route.params?.tabKey && !hasProcessedTabKey.current) {
      const tabKey = route.params.tabKey;
      const tabIndex = tabs.findIndex(tab => tab.key === tabKey);

      if (tabIndex !== -1) {
        const selectedTab = tabs[tabIndex];
        console.log('🎯 [NAVIGATION] Switching to tab:', tabKey);
        animateTabIndicator(tabIndex);
        scrollToTab(tabIndex);
        switchTab(tabKey, selectedTab.categoryId);
        hasProcessedTabKey.current = true;
      }
      
      navigation.setParams({ tabKey: undefined });
    }
  }, [route.params?.tabKey]);

  useEffect(() => {
    return () => {
      hasProcessedTabKey.current = false;
    };
  }, []);

  const handleTabPress = useCallback((tabKey, index) => {
    const selectedTab = tabs[index];
    animateTabIndicator(index);
    scrollToTab(index);
    switchTab(tabKey, selectedTab.categoryId);
    setSearchQuery('');
    setIsSearching(false);
    setSortBy(null);
    hasProcessedTabKey.current = false;
  }, [tabs, animateTabIndicator, scrollToTab, switchTab]);

  const handleSortPress = useCallback((sortType) => {
    console.log('🔄 [SORT] Changing sort to:', sortType);
    const newSort = sortBy === sortType ? null : sortType;
    setSortBy(newSort);
    setTabSortBy(newSort);
  }, [sortBy, setTabSortBy]);

  const openModal = useCallback((product) => {
    setSelectedProduct(product);
    setQuantity(1);
    setModalVisible(true);
  }, []);

  const openDetailModal = useCallback(async (product) => {
    const requestId = detailRequestIdRef.current + 1;
    detailRequestIdRef.current = requestId;

    setSelectedDetailProduct(product);
    setDetailModalVisible(true);

    if (product.product_detail) {
      setLoadingDetail(false);
      return;
    }

    setLoadingDetail(true);
    try {
      const fullProduct = await ProductService.getProductById(product.id);
      if (detailRequestIdRef.current === requestId) {
        setSelectedDetailProduct(fullProduct);
      }
    } catch (error) {
      console.error('Product detail fetch error:', error);
    } finally {
      if (detailRequestIdRef.current === requestId) {
        setLoadingDetail(false);
      }
    }
  }, []);

  const closeDetailModal = useCallback(() => {
    detailRequestIdRef.current += 1;
    setLoadingDetail(false);
    setDetailModalVisible(false);
    setSelectedDetailProduct(null);
  }, []);

  const handleBuyFromDetail = useCallback(() => {
    if (!selectedDetailProduct) return;
    closeDetailModal();
    openModal(selectedDetailProduct);
  }, [closeDetailModal, openModal, selectedDetailProduct]);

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

  // ✅ FIXED: Xử lý input số lượng đúng cách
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

  const handleAddToCart = useCallback(async () => {
    if (!selectedProduct || addingToCart) return;

    const finalQuantity = parseInt(quantity) || 1;

    setAddingToCart(true);

    try {
      const productForCart = {
        id: selectedProduct.id,
        name: selectedProduct.name,
        price: parseFloat(selectedProduct.price || 0),
        promoPrice: selectedProduct.promoPrice ? parseFloat(selectedProduct.promoPrice) : null,
        code: selectedProduct.code,
        unitName: selectedProduct.unitName || selectedProduct.unit,
        brandName: selectedProduct.brandName || selectedProduct.brand,
      };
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
        promoPrice: selectedProduct.promoPrice ? parseFloat(selectedProduct.promoPrice) : null,
        code: selectedProduct.code,
        unitName: selectedProduct.unitName || selectedProduct.unit,
        brandName: selectedProduct.brandName || selectedProduct.brand,
      };

      const result = await addToCart(productForCart, finalQuantity);

      if (result.success) {
        closeModal();
        navigation.navigate('BuyScreen');
      } else {
        showAlert('Lỗi','Không thể thêm vào giỏ hàng', [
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
      ? parseFloat(selectedProduct.getActivePrice()) * finalQuantity 
      : 0;
  }, [selectedProduct, quantity]);
    
  const translateX = Animated.subtract(animatedValue, scrollX);

  const onRefresh = useCallback(() => {
    refreshCurrentTab();
  }, [refreshCurrentTab]);

  const handleLoadMore = useCallback(() => {
    if (hasMore && !fetchingMore) {
      loadMore();
    }
  }, [hasMore, fetchingMore, loadMore]);

  const handleSearchChange = useCallback((text) => {
    setSearchQuery(text);
  }, []);

  const handleSearchClear = useCallback(() => {
    setSearchQuery('');
    setIsSearching(false);
  }, []);

  const handleSearchFocus = useCallback(() => {
    setIsSearching(true);
  }, []);

  const handleSearchBlur = useCallback(() => {
    if (!searchQuery) {
      setIsSearching(false);
    }
  }, [searchQuery]);

  const handleHomePress = useCallback(() => {
    navigation.navigate('MainTabs');
  }, [navigation]);

  const handleSearchPress = useCallback(() => {
    navigation.navigate('SearchScreen');
  }, [navigation]);

  const handleCartPress = useCallback(() => {
    navigation.navigate('BuyScreen');
  }, [navigation]);

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFF" />

      <PharmacyHeader
        title={tabTitles[activeTab]}
        cartItemCount={cartItemCount}
        onHomePress={handleHomePress}
        onSearchPress={handleSearchPress}
        onCartPress={handleCartPress}
      />

      <TabBar
        tabs={tabs}
        activeTab={activeTab}
        scrollViewRef={scrollViewRef}
        scrollX={scrollX}
        translateX={translateX}
        onTabPress={handleTabPress}
      />

      <SearchInputSection
        searchQuery={searchQuery}
        onSearchChange={handleSearchChange}
        onSearchClear={handleSearchClear}
        onSearchFocus={handleSearchFocus}
        onSearchBlur={handleSearchBlur}
      />

      <ProductListFlatList
        loading={loading}
        loaded={loaded}
        fetching={fetching}
        fetchingMore={fetchingMore}
        error={error}
        products={products}
        pagination={pagination}
        isEmpty={isEmpty}
        hasMore={hasMore}
        searchQuery={searchQuery}
        isSearching={isSearching}
        activeCategoryId={activeCategoryId}
        sortBy={sortBy}
        onSortPress={handleSortPress}
        onRefresh={onRefresh}
        onLoadMore={handleLoadMore}
        onProductDetailPress={openDetailModal}
        onProductPress={openModal}
      />

      <ProductDetailModal
        visible={detailModalVisible}
        product={selectedDetailProduct}
        onClose={closeDetailModal}
        onPressBuy={handleBuyFromDetail}
        loadingDetail={loadingDetail}
      />

      <ProductPurchaseModal
        visible={modalVisible}
        product={selectedProduct}
        brandDisplay={selectedProduct?.getBrandDisplay?.() || 'N/A'}
        unitDisplay={selectedProduct?.getUnitDisplay?.() || 'N/A'}
        priceValue={selectedProduct?.getActivePrice?.() ?? selectedProduct?.price}
        subtotalValue={subtotal}
        quantity={quantity}
        onClose={closeModal}
        onDecrease={handleDecrease}
        onIncrease={handleIncrease}
        onChangeQuantity={handleChangeQuantityInput}
        onQuantityBlur={handleQuantityBlur}
        onAddToCart={handleAddToCart}
        onBuyNow={handleBuyNow}
        isLoading={addingToCart}
      />

      {/* Custom Alert */}
      <CustomAlert
        visible={alertConfig.visible}
        title={alertConfig.title}
        message={alertConfig.message}
        buttons={alertConfig.buttons}
        onDismiss={hideAlert}
      />
    </SafeAreaView>
  );
}

// ✅ FLATLIST WITH SORT
const ProductListFlatList = React.memo(({ 
  loading,
  loaded,
  fetching,
  fetchingMore,
  error, 
  products, 
  pagination,
  isEmpty,
  hasMore,
  searchQuery,
  isSearching,
  activeCategoryId,
  sortBy,
  onSortPress,
  onRefresh, 
  onLoadMore,
  onProductDetailPress,
  onProductPress,
}) => {
  const [searchResults, setSearchResults] = useState([]);
  const [searchLoading, setSearchLoading] = useState(false);
  const [searchError, setSearchError] = useState(null);
  
  const productService = useMemo(() => require('../../services/ProductService').default, []);
  
  const debouncedSearchQuery = useDebounce(searchQuery, 500);
  
  useEffect(() => {
    const performSearch = async () => {
      const query = debouncedSearchQuery.trim();
      
      if (query.length === 0) {
        setSearchResults([]);
        setSearchLoading(false);
        setSearchError(null);
        return;
      }
      
      if (query.length < 2) {
        return;
      }
      
      console.log('🔍 [TAB SEARCH] Searching in category:', activeCategoryId, 'Query:', query);
      
      setSearchLoading(true);
      setSearchError(null);
      
      try {
        const response = await productService.getProducts({
          search: query,
          categoryId: activeCategoryId,
          page: 1,
          perPage: 50,
        });
        
        console.log('✅ [TAB SEARCH] Results:', response.data?.length || 0);
        
        setSearchResults(response.data || []);
      } catch (err) {
        console.error('❌ [TAB SEARCH] Error:', err);
        setSearchError(err.message || 'Không thể tìm kiếm');
        setSearchResults([]);
      } finally {
        setSearchLoading(false);
      }
    };
    
    performSearch();
  }, [debouncedSearchQuery, activeCategoryId, productService]);
  
  const displayProducts = useMemo(() => {
    if (searchQuery.trim().length >= 2) {
      return searchResults;
    }
    return products;
  }, [searchQuery, searchResults, products]);
  
  const isShowingSearchResults = searchQuery.trim().length >= 2;

  const ListHeaderComponent = useCallback(() => (
    <View>
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>
          {isShowingSearchResults ? 'Kết quả tìm kiếm' : 'Danh sách sản phẩm'}
        </Text>
        {isShowingSearchResults ? (
          <Text style={styles.productCount}>
            {searchResults.length} kết quả
          </Text>
        ) : pagination && (
          <Text style={styles.productCount}>
            {products.length}/{pagination.total_records} sản phẩm
          </Text>
        )}
      </View>

      {!isShowingSearchResults && (
        <View style={styles.filterContainer}>
          <TouchableOpacity
            style={[
              styles.filterButton,
              sortBy === 'price_asc' && styles.filterButtonActive
            ]}
            onPress={() => onSortPress('price_asc')}
          >
            <Text style={[
              styles.filterButtonText,
              sortBy === 'price_asc' && styles.filterButtonTextActive
            ]}>
              Giá thấp
            </Text>
            {sortBy === 'price_asc' && (
              <Icon name="checkmark" size={16} color="#2563EB" />
            )}
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.filterButton,
              sortBy === 'price_desc' && styles.filterButtonActive
            ]}
            onPress={() => onSortPress('price_desc')}
          >
            <Text style={[
              styles.filterButtonText,
              sortBy === 'price_desc' && styles.filterButtonTextActive
            ]}>
              Giá cao
            </Text>
            {sortBy === 'price_desc' && (
              <Icon name="checkmark" size={16} color="#2563EB" />
            )}
          </TouchableOpacity>
        </View>
      )}
    </View>
  ), [
    isShowingSearchResults, 
    searchResults.length, 
    products.length, 
    pagination,
    sortBy,
    onSortPress,
  ]);

  const ListFooterComponent = useCallback(() => {
    if (fetchingMore && !isShowingSearchResults) {
      return (
        <View style={styles.loadMoreContainer}>
          <ActivityIndicator size="small" color={Colors.primary} />
          <Text style={styles.loadMoreText}>Đang tải thêm...</Text>
        </View>
      );
    }
    
    if (!hasMore && products.length > 0 && !isShowingSearchResults) {
      return (
        <View style={styles.endListContainer}>
          <Text style={styles.endListText}>
            Đã hiển thị tất cả {pagination?.total_records || products.length} sản phẩm
          </Text>
        </View>
      );
    }
    
    return null;
  }, [fetchingMore, hasMore, products.length, pagination, isShowingSearchResults]);

  const ListEmptyComponent = useCallback(() => {
    if (isShowingSearchResults && searchLoading) {
      return (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={Colors.primary} />
          <Text style={styles.loadingText}>Đang tìm kiếm...</Text>
        </View>
      );
    }
    
    if (isShowingSearchResults && searchResults.length === 0 && !searchLoading) {
      return (
        <View style={styles.emptyContainer}>
          <Icon name="search-outline" size={64} color="#9CA3AF" />
          <Text style={styles.emptyText}>
            Không tìm thấy sản phẩm "{searchQuery}"
          </Text>
          <Text style={styles.emptySubText}>
            Thử tìm kiếm với từ khóa khác
          </Text>
        </View>
      );
    }
    
    if (isShowingSearchResults && searchError) {
      return (
        <View style={styles.errorContainer}>
          <Icon name="alert-circle-outline" size={48} color="#EF4444" />
          <Text style={styles.errorText}>{searchError}</Text>
        </View>
      );
    }
    
    if (loading && !loaded) {
      return (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={Colors.primary} />
          <Text style={styles.loadingText}>Đang tải sản phẩm...</Text>
        </View>
      );
    }
    
    if (error) {
      return (
        <View style={styles.errorContainer}>
          <Icon name="alert-circle-outline" size={48} color="#EF4444" />
          <Text style={styles.errorText}>{error}</Text>
          <TouchableOpacity style={styles.retryButton} onPress={onRefresh}>
            <Text style={styles.retryButtonText}>Thử lại</Text>
          </TouchableOpacity>
        </View>
      );
    }
    
    if (isEmpty) {
      return (
        <View style={styles.emptyContainer}>
          <Icon name="cube-outline" size={64} color="#9CA3AF" />
          <Text style={styles.emptyText}>Không có sản phẩm nào</Text>
        </View>
      );
    }
    
    return null;
  }, [
    isShowingSearchResults,
    searchLoading, 
    searchResults.length,
    searchQuery,
    searchError,
    loading, 
    loaded, 
    error, 
    isEmpty, 
    onRefresh,
  ]);

  const renderItem = useCallback(({ item }) => (
    <ProductCard
      product={item}
      onPressCard={() => onProductDetailPress(item)}
      onPressBuy={() => onProductPress(item)}
    />
  ), [onProductDetailPress, onProductPress]);

  const keyExtractor = useCallback((item) => item.id.toString(), []);

  const onEndReached = useCallback(() => {
    if (hasMore && !fetchingMore && !loading && !isShowingSearchResults) {
      onLoadMore();
    }
  }, [hasMore, fetchingMore, loading, onLoadMore, isShowingSearchResults]);

  return (
    <FlatList
      data={displayProducts}
      renderItem={renderItem}
      keyExtractor={keyExtractor}
      numColumns={2}
      contentContainerStyle={styles.productListContent}
      columnWrapperStyle={styles.productRow}
      
      ListHeaderComponent={ListHeaderComponent}
      ListFooterComponent={ListFooterComponent}
      ListEmptyComponent={ListEmptyComponent}
      
      refreshControl={
        !isShowingSearchResults ? (
          <RefreshControl 
            refreshing={fetching && loaded && !fetchingMore} 
            onRefresh={onRefresh}
            colors={[Colors.primary]}
          />
        ) : undefined
      }
      
      onEndReached={onEndReached}
      onEndReachedThreshold={0.5}
      
      removeClippedSubviews={true}
      maxToRenderPerBatch={10}
      updateCellsBatchingPeriod={50}
      initialNumToRender={10}
      windowSize={5}
      
      showsVerticalScrollIndicator={false}
    />
  );
});

const ProductDetailModal = React.memo(({ visible, product, onClose, onPressBuy, loadingDetail }) => {
  const { width: windowWidth } = useWindowDimensions();

  if (!product) return null;

  const imageSource = resolveProductImageSource(product.image);
  const hasDetail = Boolean(product.product_detail && product.product_detail.trim().length > 0);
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
                contentWidth={windowWidth - 64}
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

// ✅ ProductCard
const ProductCard = React.memo(({ product, onPressCard, onPressBuy }) => {
  const formatCurrency = useCallback((number) => {
    return parseFloat(number).toLocaleString('vi-VN') + 'đ';
  }, []);

  const activePrice = useMemo(() => product.getActivePrice(), [product]);
  const hasPromotion = useMemo(() => product.hasPromotion(), [product]);
  const imageSource = useMemo(
    () => resolveProductImageSource(product.image),
    [product.image],
  );

  return (
    <View style={styles.productCard}>
      {hasPromotion && (
        <View style={styles.promotionLabel}>
          <Icon name="pricetag" size={12} color="#FFF" />
          <Text style={styles.promotionLabelText}>Giảm giá</Text>
        </View>
      )}

      <TouchableOpacity onPress={onPressCard} activeOpacity={0.85}>
        <View style={styles.productImageWrapper}>
          <Image
            source={imageSource}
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
              {product.getBrandDisplay()}
            </Text>
          </View>
          
          <View style={styles.productInfoRow}>
            <Text style={styles.productLabel}>Đơn vị</Text>
            <Text style={styles.productValue}>
              {product.getUnitDisplay()}
            </Text>
          </View>
          
          <View style={styles.priceSection}>
            {hasPromotion && (
              <Text style={styles.oldPriceCard}>
                {formatCurrency(product.price)}
              </Text>
            )}
            <View style={styles.priceRowCard}>
              <Text style={styles.productLabel}>Giá</Text>
              <Text style={styles.productPriceValue}>
                {formatCurrency(activePrice)}
              </Text>
            </View>
          </View>
        </View>
      </TouchableOpacity>

      <View style={styles.productActionContainer}>
        <TouchableOpacity 
          style={styles.buyButton} 
          onPress={onPressBuy}
          activeOpacity={0.7}
        >
          <Text style={styles.buyButtonText}>
            Chọn mua
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFF',
  },
  header: {
    backgroundColor: '#FFF',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  headerLeft: {
    width: 60,
    alignItems: 'flex-start',
  },
  headerTitle: {
    color: '#111827',
    fontSize: 18,
    fontWeight: '600',
    flex: 1,
    textAlign: 'center',
  },
  headerRight: {
    width: 60,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 12,
  },
  cartContainer: {
    position: 'relative',
  },
  badge: {
    position: 'absolute',
    top: -6,
    right: -6,
    backgroundColor: '#F97316',
    borderRadius: 10,
    minWidth: 18,
    height: 18,
    paddingHorizontal: 4,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#FFF',
  },
  badgeText: {
    color: '#FFF',
    fontSize: 10,
    fontWeight: '700', 
  },
  tabWrapper: {
    position: 'relative',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
    backgroundColor: '#F3F4F6',
  },
  animatedBackground: {
    position: 'absolute',
    top: 0,
    left: 0,
    height: 70,
    backgroundColor: '#FFF',
    borderTopWidth: 2,
    borderTopColor: '#2563EB',
    zIndex: 0,
  },
  tabScrollContainer: {
    maxHeight: 70,
  },
  tabContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  tab: {
    alignItems: 'center',
    justifyContent: 'center',
    height: 70,
    zIndex: 1,
  },
  tabText: {
    fontSize: 14,
    color: '#6B7280',
    textAlign: 'center',
    fontWeight: '500',
  },
  activeTabText: {
    color: '#2563EB',
  },
  searchContainer: {
    paddingHorizontal: 16,
    paddingVertical: 16,
    backgroundColor: '#FFF',
  },
  searchInputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F3F4F6',
    borderRadius: 12,
    paddingHorizontal: 12,
    height: 44,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  searchIcon: {
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 15,
    color: '#111827',
    padding: 0,
  },
  searchClearButton: {
    padding: 4,
    marginLeft: 4,
  },
  productListContent: {
    paddingBottom: 16,
    paddingLeft: 16,
    paddingRight: 16,
  },
  productRow: {
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1F2937',
  },
  productCount: {
    fontSize: 13,
    color: '#6B7280',
    fontWeight: '500',
  },
  filterContainer: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 12,
  },
  filterButton: {
    backgroundColor: '#FFF',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  filterButtonActive: {
    backgroundColor: '#EFF6FF',
    borderColor: '#2563EB',
  },
  filterButtonText: {
    color: '#374151',
    fontSize: 13,
    fontWeight: '500',
  },
  filterButtonTextActive: {
    color: '#2563EB',
    fontWeight: '600',
  },
  productCard: {
    width: '48%',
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
    position: 'relative',
  },
  productActionContainer: {
    paddingHorizontal: 12,
    paddingBottom: 12,
  },
  promotionLabel: {
    position: 'absolute',
    top: 8,
    right: 8,
    backgroundColor: '#F97316',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    zIndex: 1,
  },
  promotionLabelText: {
    color: '#FFF',
    fontSize: 10,
    fontWeight: '600',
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
  priceSection: {
    marginTop: 4,
    marginBottom: 4,
    paddingHorizontal: 4,
  },
  priceRowCard: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  oldPriceCard: {
    fontSize: 11,
    color: '#9CA3AF',
    textDecorationLine: 'line-through',
    marginBottom: 2,
    textAlign: 'right',
  },
  productPriceValue: {
    fontSize: 15,
    color: '#2563EB',
    fontWeight: '700',
    textAlign: 'right',
    flexShrink: 1,
    marginLeft: 8,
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
  loadingContainer: {
    paddingVertical: 60,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingText: {
    marginTop: 12,
    fontSize: 14,
    color: '#6B7280',
  },
  loadMoreContainer: {
    paddingVertical: 20,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 8,
  },
  loadMoreText: {
    fontSize: 13,
    color: '#6B7280',
  },
  endListContainer: {
    paddingVertical: 20,
    alignItems: 'center',
  },
  endListText: {
    fontSize: 13,
    color: '#9CA3AF',
  },
  errorContainer: {
    paddingVertical: 60,
    alignItems: 'center',
    justifyContent: 'center',
  },
  errorText: {
    marginTop: 12,
    fontSize: 14,
    color: '#EF4444',
    textAlign: 'center',
    paddingHorizontal: 32,
  },
  retryButton: {
    marginTop: 16,
    backgroundColor: '#2563EB',
    paddingHorizontal: 24,
    paddingVertical: 10,
    borderRadius: 8,
  },
  retryButtonText: {
    color: '#FFF',
    fontSize: 14,
    fontWeight: '600',
  },
  emptyContainer: {
    paddingVertical: 60,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyText: {
    marginTop: 12,
    fontSize: 14,
    color: '#9CA3AF',
  },
  emptySubText: {
    marginTop: 4,
    fontSize: 13,
    color: '#D1D5DB',
  },
  modalOverlay: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(0,0,0,0.4)',
  },
  modalBackdrop: {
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
    marginBottom: 12,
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
  promotionBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#FFF7ED',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
    alignSelf: 'flex-start',
    marginTop: 8,
  },
  promotionText: {
    fontSize: 12,
    color: '#F97316',
    fontWeight: '600',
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
    fontWeight: '500',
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
    gap: 8,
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
  priceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  oldPrice: {
    fontSize: 13,
    color: '#9CA3AF',
    textDecorationLine: 'line-through',
  },
  summaryPrice: {
    fontSize: 16,
    fontWeight: '700',
    color: '#111827',
  },
  savedValue: {
    fontSize: 16,
    fontWeight: '700',
    color: '#10B981',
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
});