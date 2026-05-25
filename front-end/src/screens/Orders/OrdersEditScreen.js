import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  StatusBar,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  TextInput,
  RefreshControl,
  Modal,
  FlatList,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Icon from 'react-native-vector-icons/Ionicons';
import { useNavigation, useRoute } from '@react-navigation/native';
import Colors from '../../style/Colors';
import { AuthService } from '../../services/authService';
import { API_CONFIG, X_API_KEY } from '../../constant/ApiConfig';
import AppHeader from '../../components/AppHeader';
import CustomAlert from '../../components/CustomAlert';
import { useCustomAlert } from '../../hooks/useCustomAlert';

const MyOrdersEditScreen = () => {
  const navigation = useNavigation();
  const route = useRoute();
  const { order } = route.params;
  const { alertConfig, showAlert, hideAlert } = useCustomAlert();

  const [authToken, setAuthToken] = useState(null);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [timeRemaining, setTimeRemaining] = useState(0);
  const [editedItems, setEditedItems] = useState([]);

  // Product picker states
  const [showProductPicker, setShowProductPicker] = useState(false);
  const [products, setProducts] = useState([]);
  const [loadingProducts, setLoadingProducts] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [filteredProducts, setFilteredProducts] = useState([]);

  useEffect(() => {
    loadAuthToken();
    initializeItems();
  }, []);

  useEffect(() => {
    if (order.scheduledSyncAt) {
      const updateTimer = () => {
        const now = new Date();
        const scheduledTime = new Date(order.scheduledSyncAt);
        const diffMs = scheduledTime - now;
        const diffMinutes = Math.floor(diffMs / 60000);
        setTimeRemaining(diffMinutes > 0 ? diffMinutes : 0);
      };

      updateTimer();
      const interval = setInterval(updateTimer, 60000);

      return () => clearInterval(interval);
    }
  }, [order]);

  useEffect(() => {
    if (searchQuery.trim() === '') {
      setFilteredProducts(products);
    } else {
      const filtered = products.filter(product => 
        product.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (product.code && product.code.toLowerCase().includes(searchQuery.toLowerCase()))
      );
      setFilteredProducts(filtered);
    }
  }, [searchQuery, products]);

  const loadAuthToken = async () => {
    try {
      const token = await AuthService.getAuthToken();
      if (!token) {
        showAlert('Chưa đăng nhập', 'Vui lòng đăng nhập để chỉnh sửa đơn hàng', [
          {
            text: 'OK',
            onPress: () => navigation.goBack(),
          },
        ]);
        return;
      }
      setAuthToken(token);
    } catch (error) {
      console.error('Error loading auth token:', error);
    }
  };

  const initializeItems = () => {
    const items = order.rawData?.items || order.items || [];
    console.log('order:', order);
    const formattedItems = items.map((item, index) => ({
      id: item.id || index,
      product_id: item.product_id,
      product_code: item.product_code || '',
      name: item.product_name || item.name,
      quantity: parseFloat(item.quantity).toString(),
      unit_price: parseFloat(item.unit_price || item.price),
      unit: item.product_unit_code || '',
      subtotal: parseFloat(item.unit_price || item.price) * parseFloat(item.quantity),
    }));
    setEditedItems(formattedItems);
  };

  const loadProducts = async () => {
    if (!authToken) {
      console.log('❌ No auth token available');
      return;
    }
    
    try {
      setLoadingProducts(true);
      
      // ✅ Sử dụng limit và offset thay vì per_page
      const url = API_CONFIG.PRODUCT.LIST({ 
        limit: 1000,  // Số lượng sản phẩm muốn lấy
        offset: 0     // Bắt đầu từ đầu
      });
      
      console.log('🔍 Loading products from URL:', url);
      console.log('🔑 Auth token:', authToken ? 'Available' : 'Missing');
      
      const response = await fetch(url, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${authToken}`,
          'Content-Type': 'application/json',
          'X-API-KEY': X_API_KEY,
        },
      });

      console.log('📡 Response status:', response.status);
      console.log('📡 Response ok:', response.ok);
      
      const result = await response.json();
      console.log('📦 Response data:', JSON.stringify(result, null, 2));
      
      // API trả về status: "success" thay vì success: true
      if ((result.success || result.status === 'success') && result.data) {
        console.log('✅ Products loaded successfully:', result.data.length, 'products');
        console.log('📊 Total records:', result.pagination?.total_records);
        console.log('📊 Current page:', result.pagination?.current_page);
        console.log('📊 Per page:', result.pagination?.per_page);
        setProducts(result.data);
        setFilteredProducts(result.data);
      } else {
        console.log('❌ Failed to load products:', result.message || 'Unknown error');
        showAlert(
          'Lỗi', 
          result.message || 'Không thể tải danh sách sản phẩm',
          [{ text: 'OK' }]
        );
      }
    } catch (error) {
      console.error('❌ Error loading products:', error);
      console.error('Error details:', error.message);
      showAlert(
        'Lỗi', 
        `Không thể kết nối đến server: ${error.message}`,
        [{ text: 'OK' }]
      );
    } finally {
      setLoadingProducts(false);
    }
  };

  const handleShowProductPicker = () => {
    setShowProductPicker(true);
    if (products.length === 0) {
      loadProducts();
    }
  };

  const handleAddProduct = (product) => {
    // Check if product already exists
    const existingItem = editedItems.find(item => item.product_id === product.id);
    
    if (existingItem) {
      // Increase quantity
      setEditedItems(prev =>
        prev.map(item => {
          if (item.product_id === product.id) {
            const newQty = parseFloat(item.quantity) + 1;
            return {
              ...item,
              quantity: newQty.toString(),
              subtotal: item.unit_price * newQty,
            };
          }
          return item;
        })
      );
      showAlert('Đã thêm', `Đã tăng số lượng "${product.name}" lên ${parseFloat(existingItem.quantity) + 1}`);
    } else {
      // Add new product
      const newItem = {
        id: Date.now(), // Temporary ID
        product_id: product.id,
        product_code: product.code || '',
        name: product.name,
        quantity: '1',
        unit_price: parseFloat(product.price || 0),
        unit: product.unit_name || '',
        subtotal: parseFloat(product.price || 0),
      };
      setEditedItems(prev => [...prev, newItem]);
      showAlert('Đã thêm', `Đã thêm "${product.name}" vào đơn hàng`);
    }
    
    setShowProductPicker(false);
    setSearchQuery('');
  };

  const handleQuantityChange = (itemId, delta) => {
    setEditedItems(prev =>
      prev.map(item => {
        if (item.id === itemId) {
          const currentQty = parseFloat(item.quantity) || 0;
          const newQty = Math.max(1, currentQty + delta);
          return {
            ...item,
            quantity: newQty.toString(),
            subtotal: item.unit_price * newQty,
          };
        }
        return item;
      })
    );
  };

  const handleQuantityInput = (itemId, value) => {
    const quantity = value.replace(/[^0-9.]/g, '');
    
    // Cập nhật trực tiếp state thay vì dùng setTimeout để tránh mất focus
    setEditedItems(prev =>
      prev.map(item => {
        if (item.id === itemId) {
          const qty = parseFloat(quantity) || 0;
          return {
            ...item,
            quantity: quantity,
            subtotal: item.unit_price * (qty || 0),
          };
        }
        return item;
      })
    );
  };

  const handleQuantityBlur = (itemId) => {
    // Khi blur, đảm bảo quantity ít nhất là 1
    setEditedItems(prev =>
      prev.map(item => {
        if (item.id === itemId) {
          const qty = parseFloat(item.quantity);
          if (!qty || qty < 1) {
            return {
              ...item,
              quantity: '1',
              subtotal: item.unit_price * 1,
            };
          }
        }
        return item;
      })
    );
  };

  const handleRemoveItem = (itemId) => {
    showAlert(
      'Xóa sản phẩm',
      'Bạn có chắc chắn muốn xóa sản phẩm này khỏi đơn hàng?',
      [
        { text: 'Hủy', style: 'cancel' },
        {
          text: 'Xóa',
          onPress: () => {
            setEditedItems(prev => prev.filter(item => item.id !== itemId));
          },
        },
      ]
    );
  };

  const calculateTotal = () => {
    return editedItems.reduce((sum, item) => {
      const qty = parseFloat(item.quantity) || 0;
      return sum + (item.unit_price * qty);
    }, 0);
  };

  const validateOrder = () => {
    if (editedItems.length === 0) {
      showAlert('Lỗi', 'Đơn hàng phải có ít nhất 1 sản phẩm');
      return false;
    }

    const hasInvalidQuantity = editedItems.some(item => {
      const qty = parseFloat(item.quantity);
      return isNaN(qty) || qty <= 0;
    });

    if (hasInvalidQuantity) {
      showAlert('Lỗi', 'Số lượng sản phẩm phải lớn hơn 0');
      return false;
    }

    return true;
  };

  const handleSaveOrder = async () => {
    // 1. Validate đơn hàng
    if (!validateOrder()) {
      return;
    }

    if (!authToken) {
      showAlert('Lỗi', 'Vui lòng đăng nhập lại');
      return;
    }

    // 2. Hiển thị confirm dialog
    showAlert(
      'Xác nhận cập nhật',
      'Bạn có chắc chắn muốn cập nhật đơn hàng này?',
      [
        { text: 'Hủy', style: 'cancel' },
        {
          text: 'Cập nhật',
          onPress: async () => {
            try {
              setLoading(true);

              // 3. Chuẩn bị data để gửi lên API
              const updateData = {
                products: editedItems.map(item => ({
                  product_id: item.product_id,
                  product_code: item.product_code || '',
                  product_name: item.name,
                  product_unit_code: item.unit || '',
                  quantity: parseFloat(item.quantity),
                  unit_price: item.unit_price,
                })),
              };

              // 4. Gọi API UPDATE
              const url = API_CONFIG.ORDER.UPDATE(order.rawData.id);
              console.log('🔄 Updating order:', url);
              console.log('📤 Request data:', JSON.stringify(updateData, null, 2));

              const response = await fetch(url, {
                method: 'POST', // ✅ Sử dụng POST method theo route Laravel
                headers: {
                  'Content-Type': 'application/json',
                  Authorization: `Bearer ${authToken}`,
                },
                body: JSON.stringify(updateData),
              });

              const result = await response.json();
              console.log('📥 Response status:', response.status);
              console.log('📥 Response data:', JSON.stringify(result, null, 2));

              // 5. Xử lý response
              if (response.status === 401) {
                // Token hết hạn
                showAlert('Phiên đăng nhập hết hạn', 'Vui lòng đăng nhập lại', [
                  {
                    text: 'Đăng nhập',
                    onPress: async () => {
                      await AuthService.logout();
                      navigation.navigate('Login');
                    },
                  },
                ]);
                return;
              }

              if (result.success) {
                // 6. Thành công - Quay về màn hình danh sách và refresh
                showAlert('Thành công', 'Đơn hàng đã được cập nhật', [
                  {
                    text: 'OK',
                    onPress: () => {
                      navigation.navigate('MainTabs', {
                        screen: 'Orders'
                      });
                    },
                  },
                ]);
              } else {
                // 7. Thất bại - Hiển thị lỗi
                showAlert('Lỗi', result.message || 'Không thể cập nhật đơn hàng');
              }
            } catch (error) {
              console.error('❌ Error updating order:', error);
              showAlert('Lỗi', 'Không thể kết nối đến server');
            } finally {
              setLoading(false);
            }
          },
        },
      ]
    );
  };

  const hasChanges = () => {
    const originalItems = order.rawData?.items || order.items || [];
    
    if (editedItems.length !== originalItems.length) {
      return true;
    }

    return editedItems.some((item, index) => {
      const original = originalItems[index];
      return parseFloat(item.quantity) !== parseFloat(original.quantity);
    });
  };

  const handleRefresh = () => {
    setRefreshing(true);
    setTimeout(() => {
      initializeItems();
      setRefreshing(false);
    }, 500);
  };

  const renderProductItem = ({ item }) => (
    <TouchableOpacity
      style={styles.productPickerItem}
      onPress={() => handleAddProduct(item)}
    >
      <View style={styles.productPickerInfo}>
        {item.code && (
          <Text style={styles.productPickerCode}>{item.code}</Text>
        )}
        <Text style={styles.productPickerName}>{item.name}</Text>
        <View style={styles.productPickerPriceRow}>
          <Text style={styles.productPickerPrice}>
            {parseFloat(item.price || 0).toLocaleString('vi-VN')}đ
          </Text>
          {item.unit_code && (
            <Text style={styles.productPickerUnit}>/{item.unit_code}</Text>
          )}
        </View>
      </View>
      <Icon name="add-circle" size={24} color={Colors.primary} />
    </TouchableOpacity>
  );

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor={Colors.primary} />

      {loading && (
        <View style={styles.loadingOverlay}>
          <View style={styles.loadingCard}>
            <ActivityIndicator size="large" color={Colors.primary} />
            <Text style={styles.loadingText}>Đang cập nhật...</Text>
          </View>
        </View>
      )}

      <AppHeader
        title="Chỉnh sửa đơn hàng"
        onBack={() => {
          if (hasChanges()) {
            showAlert(
              'Xác nhận thoát',
              'Bạn có thay đổi chưa được lưu. Bạn có chắc muốn thoát?',
              [
                { text: 'Ở lại', style: 'cancel' },
                { text: 'Thoát', onPress: () => navigation.goBack() },
              ]
            );
          } else {
            navigation.goBack();
          }
        }}
        showBack={true}
        backgroundColor={Colors.primary}
        titleColor="#FFF"
        height={60}
      />

      <ScrollView
        style={styles.content}
        contentContainerStyle={styles.contentInner}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />
        }
      >
        {/* Order Info */}
        <View style={styles.infoCard}>
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Mã đơn hàng:</Text>
            <Text style={styles.infoValue}>#{order.id}</Text>
          </View>
          <View style={styles.infoDivider} />
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Ngày tạo:</Text>
            <Text style={styles.infoValue}>{order.date}</Text>
          </View>
        </View>

        {/* Add Product Button */}
        <TouchableOpacity
          style={styles.addProductButton}
          onPress={handleShowProductPicker}
        >
          <View style={styles.addProductIconContainer}>
            <Icon name="add-circle" size={20} color={Colors.primary} />
          </View>
          <Text style={styles.addProductText}>Thêm sản phẩm</Text>
          <Icon name="chevron-forward" size={18} color="#9ca3af" />
        </TouchableOpacity>

        {/* Products List */}
        {editedItems.map((item, index) => {
          const itemId = item.id;
          const productName = item.name || 'Sản phẩm';
          const price = parseFloat(item.unit_price || 0);
          const quantity = parseFloat(item.quantity || 0);
          const unitName = item.unit || '';
          const subtotal = parseFloat(item.subtotal || 0);

          return (
            <View key={itemId} style={styles.productCard}>
              <View style={styles.productHeader}>
                <View style={styles.productInfo}>
                  {item.product_code && (
                    <Text style={styles.productCode}>{item.product_code}</Text>
                  )}
                  <Text style={styles.productName} numberOfLines={2}>
                    {productName}
                  </Text>
                </View>
                <TouchableOpacity
                  style={styles.deleteButton}
                  onPress={() => handleRemoveItem(itemId)}
                  hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                >
                  <Icon name="trash-outline" size={16} color="#9ca3af" />
                </TouchableOpacity>
              </View>

              <View style={styles.priceRow}>
                <View style={styles.priceWithUnit}>
                  <Text style={styles.price}>
                    {price.toLocaleString('vi-VN')}đ
                  </Text>
                  {unitName ? (
                    <>
                      <Text style={styles.unitDivider}>/</Text>
                      <Text style={styles.unitText}>{unitName}</Text>
                    </>
                  ) : null}
                </View>
              </View>

              <View style={styles.quantityRow}>
                <View style={styles.quantityControl}>
                  <TouchableOpacity
                    style={[
                      styles.quantityButton,
                      quantity <= 1 && styles.quantityButtonDisabled
                    ]}
                    onPress={() => handleQuantityChange(itemId, -1)}
                    disabled={quantity <= 1}
                  >
                    <Icon
                      name="remove"
                      size={18}
                      color={quantity <= 1 ? '#d1d5db' : '#4b5563'}
                    />
                  </TouchableOpacity>

                  <TextInput
                    style={styles.quantityInput}
                    value={item.quantity}
                    onChangeText={(text) => handleQuantityInput(itemId, text)}
                    onBlur={() => handleQuantityBlur(itemId)}
                    keyboardType="decimal-pad"
                    maxLength={5}
                  />

                  <TouchableOpacity
                    style={styles.quantityButton}
                    onPress={() => handleQuantityChange(itemId, 1)}
                  >
                    <Icon name="add" size={18} color="#4b5563" />
                  </TouchableOpacity>
                </View>

                <View style={styles.subtotalContainer}>
                  <Text style={styles.subtotalLabel}>Tổng: </Text>
                  <Text style={styles.subtotalValue}>
                    {subtotal.toLocaleString('vi-VN')}đ
                  </Text>
                </View>
              </View>
            </View>
          );
        })}

        {editedItems.length === 0 && (
          <View style={styles.emptyContainer}>
            <View style={styles.emptyIcon}>
              <Icon name="cube-outline" size={48} color="#9ca3af" />
            </View>
            <Text style={styles.emptyText}>
              Không có sản phẩm nào trong đơn hàng
            </Text>
            <TouchableOpacity
              style={styles.emptyAddButton}
              onPress={handleShowProductPicker}
            >
              <Icon name="add" size={20} color="#FFF" />
              <Text style={styles.emptyAddButtonText}>Thêm sản phẩm đầu tiên</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Notice */}
        <View style={styles.noticeCard}>
          <Icon name="information-circle-outline" size={16} color="#4b5563" />
          <Text style={styles.noticeText}>
            Sau khi cập nhật, đơn hàng sẽ được gửi về điều phối xử lý và bạn không thể chỉnh sửa nữa.
          </Text>
        </View>

        <View style={styles.bottomSpace} />
      </ScrollView>

      {/* Footer */}
      <View style={styles.footer}>
        <View style={styles.footerCard}>
          <View style={styles.footerRow}>
            <View style={styles.totalBlock}>
              <Text style={styles.totalLabel}>Tổng cộng</Text>
              <View style={styles.totalValueRow}>
                <Text style={styles.totalValue}>
                  {calculateTotal().toLocaleString('vi-VN')}đ
                </Text>
                <Text style={styles.itemCount}>
                  ({editedItems.length} sản phẩm)
                </Text>
              </View>
            </View>

            <TouchableOpacity
              style={[
                styles.saveButton,
                (!hasChanges() || editedItems.length === 0) && styles.saveButtonDisabled
              ]}
              onPress={handleSaveOrder}
              disabled={loading || !hasChanges() || editedItems.length === 0}
            >
              <Icon name="checkmark-circle" size={16} color="#FFF" />
              <Text style={styles.saveButtonText}>Cập nhật</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>

      {/* Product Picker Modal */}
      <Modal
        visible={showProductPicker}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setShowProductPicker(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Chọn sản phẩm</Text>
              <TouchableOpacity
                onPress={() => {
                  setShowProductPicker(false);
                  setSearchQuery('');
                }}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              >
                <Icon name="close" size={24} color="#111827" />
              </TouchableOpacity>
            </View>

            <View style={styles.searchContainer}>
              <Icon name="search" size={20} color="#9ca3af" style={styles.searchIcon} />
              <TextInput
                style={styles.searchInput}
                placeholder="Tìm kiếm sản phẩm..."
                value={searchQuery}
                onChangeText={setSearchQuery}
                placeholderTextColor="#9ca3af"
              />
              {searchQuery.length > 0 && (
                <TouchableOpacity
                  onPress={() => setSearchQuery('')}
                  style={styles.clearButton}
                >
                  <Icon name="close-circle" size={20} color="#9ca3af" />
                </TouchableOpacity>
              )}
            </View>

            {loadingProducts ? (
              <View style={styles.loadingContainer}>
                <ActivityIndicator size="large" color={Colors.primary} />
                <Text style={styles.loadingProductsText}>Đang tải sản phẩm...</Text>
              </View>
            ) : (
              <FlatList
                data={filteredProducts}
                renderItem={renderProductItem}
                keyExtractor={(item) => item.id.toString()}
                contentContainerStyle={styles.productList}
                ListEmptyComponent={
                  <View style={styles.emptyProductList}>
                    <Icon name="cube-outline" size={48} color="#9ca3af" />
                    <Text style={styles.emptyProductText}>
                      {searchQuery ? 'Không tìm thấy sản phẩm' : 'Không có sản phẩm'}
                    </Text>
                  </View>
                }
              />
            )}
          </View>
        </View>
      </Modal>

      {/* Custom Alert */}
      {alertConfig.visible && (
        <CustomAlert
          visible={alertConfig.visible}
          title={alertConfig.title}
          message={alertConfig.message}
          buttons={alertConfig.buttons}
          onDismiss={hideAlert}
        />
      )}
    </SafeAreaView>
  );
};

export default MyOrdersEditScreen;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: 'white',
  },
  content: {
    flex: 1,
  },
  contentInner: {
    paddingHorizontal: 12,
    paddingTop: 10,
  },

  // Loading Overlay
  loadingOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 9999,
  },
  loadingCard: {
    backgroundColor: '#FFF',
    borderRadius: 16,
    padding: 24,
    alignItems: 'center',
    minWidth: 140,
  },
  loadingText: {
    marginTop: 12,
    fontSize: 14,
    fontWeight: '600',
    color: '#111827',
  },

  // Info Card
  infoCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 14,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#e5e7eb',
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  infoLabel: {
    fontSize: 13,
    color: '#6B7280',
  },
  infoValue: {
    fontSize: 13,
    fontWeight: '600',
    color: '#111827',
  },
  infoDivider: {
    height: 1,
    backgroundColor: '#f3f4f6',
    marginVertical: 10,
  },

  // Add Product Button
  addProductButton: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 14,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: Colors.primary,
    borderStyle: 'dashed',
    flexDirection: 'row',
    alignItems: 'center',
  },
  addProductIconContainer: {
    marginRight: 10,
  },
  addProductText: {
    flex: 1,
    fontSize: 14,
    fontWeight: '600',
    color: Colors.primary,
  },

  // Product Card
  productCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 12,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#e5e7eb',
  },
  productHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  productInfo: {
    flex: 1,
    marginRight: 12,
  },
  productCode: {
    fontSize: 11,
    color: '#9ca3af',
    marginBottom: 4,
  },
  productName: {
    fontSize: 15,
    fontWeight: '500',
    color: '#111827',
    lineHeight: 20,
  },
  deleteButton: {
    padding: 4,
    opacity: 0.6,
  },

  priceRow: {
    marginBottom: 10,
  },
  priceWithUnit: {
    flexDirection: 'row',
    alignItems: 'baseline',
  },
  price: {
    fontSize: 17,
    fontWeight: '700',
    color: Colors.primary,
  },
  unitDivider: {
    fontSize: 14,
    color: '#9ca3af',
    marginHorizontal: 3,
  },
  unitText: {
    fontSize: 13,
    color: '#6b7280',
    fontWeight: '500',
  },

  quantityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  quantityControl: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#e5e7eb',
    backgroundColor: '#f9fafb',
  },
  quantityButton: {
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quantityButtonDisabled: {
    opacity: 0.5,
  },
  quantityInput: {
    minWidth: 40,
    textAlign: 'center',
    fontSize: 14,
    fontWeight: '600',
    color: '#111827',
    paddingHorizontal: 8,
  },
  subtotalContainer: {
    flexDirection: 'row',
    alignItems: 'baseline',
  },
  subtotalLabel: {
    fontSize: 13,
    color: '#6b7280',
  },
  subtotalValue: {
    fontSize: 15,
    fontWeight: '600',
    color: '#111827',
  },

  // Empty State
  emptyContainer: {
    alignItems: 'center',
    paddingVertical: 60,
  },
  emptyIcon: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: '#f3f4f6',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  emptyText: {
    fontSize: 14,
    color: '#6b7280',
    marginBottom: 20,
  },
  emptyAddButton: {
    backgroundColor: Colors.primary,
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 999,
    flexDirection: 'row',
    alignItems: 'center',
  },
  emptyAddButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#FFF',
    marginLeft: 6,
  },

  // Notice
  noticeCard: {
    backgroundColor: '#e5f2ff',
    borderRadius: 12,
    padding: 12,
    marginTop: 8,
    flexDirection: 'row',
    alignItems: 'flex-start',
    borderWidth: 1,
    borderColor: '#bfdbfe',
  },
  noticeText: {
    flex: 1,
    fontSize: 12,
    color: '#4b5563',
    lineHeight: 18,
    marginLeft: 8,
  },
  bottomSpace: {
    height: 120,
  },

  // Footer
  footer: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: '#f3f4f6',
    paddingHorizontal: 8,
    paddingBottom: 8,
  },
  footerCard: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#e5e7eb',
    padding: 12,
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  totalBlock: {
    flex: 1,
  },
  totalLabel: {
    fontSize: 12,
    color: '#6b7280',
    marginBottom: 4,
  },
  totalValueRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
  },
  totalValue: {
    fontSize: 18,
    fontWeight: '700',
    color: Colors.primary,
    marginRight: 6,
  },
  itemCount: {
    fontSize: 12,
    color: '#6b7280',
  },
  saveButton: {
    backgroundColor: Colors.primary,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 999,
    flexDirection: 'row',
    alignItems: 'center',
    marginLeft: 12,
  },
  saveButtonDisabled: {
    backgroundColor: '#9ca3af',
  },
  saveButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#FFF',
    marginLeft: 4,
  },

  // Modal Styles
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: '85%',
    paddingBottom: 20,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#111827',
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f3f4f6',
    borderRadius: 12,
    marginHorizontal: 16,
    marginTop: 16,
    marginBottom: 12,
    paddingHorizontal: 12,
    height: 44,
  },
  searchIcon: {
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    color: '#111827',
    padding: 0,
  },
  clearButton: {
    padding: 4,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 60,
  },
  loadingProductsText: {
    marginTop: 12,
    fontSize: 14,
    color: '#6b7280',
  },
  productList: {
    paddingHorizontal: 16,
  },
  productPickerItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    paddingHorizontal: 12,
    backgroundColor: '#fff',
    borderRadius: 12,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: '#e5e7eb',
  },
  productPickerInfo: {
    flex: 1,
    marginRight: 12,
  },
  productPickerCode: {
    fontSize: 11,
    color: '#9ca3af',
    marginBottom: 4,
  },
  productPickerName: {
    fontSize: 15,
    fontWeight: '500',
    color: '#111827',
    marginBottom: 6,
  },
  productPickerPriceRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
  },
  productPickerPrice: {
    fontSize: 16,
    fontWeight: '700',
    color: Colors.primary,
  },
  productPickerUnit: {
    fontSize: 13,
    color: '#6b7280',
    marginLeft: 2,
  },
  emptyProductList: {
    alignItems: 'center',
    paddingVertical: 60,
  },
  emptyProductText: {
    fontSize: 14,
    color: '#6b7280',
    marginTop: 12,
  },
});