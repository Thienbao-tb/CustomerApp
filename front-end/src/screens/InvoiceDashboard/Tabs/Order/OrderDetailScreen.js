// import React from 'react';
// import { 
//   View, 
//   Text, 
//   StyleSheet, 
//   ScrollView, 
//   TouchableOpacity, 
//   SafeAreaView 
// } from 'react-native';
// import Icon from 'react-native-vector-icons/Ionicons';
// import Colors from '../../../../style/Colors';

// const OrderDetailScreen = ({ route, navigation }) => {
//   const { order } = route.params;

//   const formatCurrency = (amount) => {
//     return parseFloat(amount).toFixed(0).replace(/\B(?=(\d{3})+(?!\d))/g, ".");
//   };

//   const formatDate = (dateString) => {
//     const date = new Date(dateString);
//     const day = String(date.getDate()).padStart(2, '0');
//     const month = String(date.getMonth() + 1).padStart(2, '0');
//     const year = date.getFullYear();
//     const hours = String(date.getHours()).padStart(2, '0');
//     const minutes = String(date.getMinutes()).padStart(2, '0');
//     return `${day}/${month}/${year} ${hours}:${minutes}`;
//   };

//   const getPaymentStatus = (status) => {
//     switch (status) {
//       case 'dathanhtoan':
//         return { text: 'Đã thanh toán', color: '#10B981', icon: 'checkmark-circle' };
//       case 'chuathanhtoan':
//         return { text: 'Chưa thanh toán', color: '#F59E0B', icon: 'time' };
//       case 'thanhtoanmotphan':
//         return { text: 'Thanh toán một phần', color: '#3B82F6', icon: 'card' };
//       default:
//         return { text: 'Không xác định', color: '#6B7280', icon: 'help-circle' };
//     }
//   };

//   const getOrderStatus = (status) => {
//     if (!status) return { text: 'Chờ xử lý', color: '#F59E0B', icon: 'time' };
    
//     switch (status) {
//       case 'completed':
//         return { text: 'Hoàn thành', color: '#10B981', icon: 'checkmark-circle' };
//       case 'delivering':
//         return { text: 'Đang giao', color: '#3B82F6', icon: 'car' };
//       case 'pending':
//         return { text: 'Chờ xử lý', color: '#F59E0B', icon: 'time' };
//       case 'cancelled':
//         return { text: 'Đã hủy', color: '#EF4444', icon: 'close-circle' };
//       default:
//         return { text: 'Chờ xử lý', color: '#F59E0B', icon: 'time' };
//     }
//   };

//   const paymentStatus = getPaymentStatus(order.payment_status);
//   const orderStatus = getOrderStatus(order.order_status);
//   const remaining = parseFloat(order.grand_total) - parseFloat(order.paid);

//   return (
//     <SafeAreaView style={styles.container}>
//       {/* Header */}
//       <View style={styles.header}>
//         <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
//           <Icon name="arrow-back" size={24} color="#111827" />
//         </TouchableOpacity>
//         <Text style={styles.headerTitle}>Chi tiết đơn hàng</Text>
//         <View style={{ width: 40 }} />
//       </View>

//       <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
//         {/* Order Info Card */}
//         <View style={styles.card}>
//           <View style={styles.cardHeader}>
//             <Text style={styles.orderCode}>{order.reference_no}</Text>
//             <View style={[styles.statusBadge, { backgroundColor: orderStatus.color + '20' }]}>
//               <Icon name={orderStatus.icon} size={14} color={orderStatus.color} />
//               <Text style={[styles.statusText, { color: orderStatus.color }]}>
//                 {orderStatus.text}
//               </Text>
//             </View>
//           </View>

//           <View style={styles.infoSection}>
//             <View style={styles.infoRow}>
//               <Icon name="calendar-outline" size={16} color="#6B7280" />
//               <Text style={styles.infoLabel}>Ngày đặt:</Text>
//               <Text style={styles.infoValue}>{formatDate(order.date)}</Text>
//             </View>
//             <View style={styles.infoRow}>
//               <Icon name="location-outline" size={16} color="#6B7280" />
//               <Text style={styles.infoLabel}>Kho:</Text>
//               <Text style={styles.infoValue}>Kho {order.warehouse_id}</Text>
//             </View>
//             <View style={styles.infoRow}>
//               <Icon name="cube-outline" size={16} color="#6B7280" />
//               <Text style={styles.infoLabel}>Tổng sản phẩm:</Text>
//               <Text style={styles.infoValue}>{order.total_items}</Text>
//             </View>
//           </View>
//         </View>

//         {/* Products List */}
//         <View style={styles.card}>
//           <Text style={styles.sectionTitle}>Sản phẩm trong đơn</Text>
//           {order.items.map((item, index) => (
//             <View key={item.id} style={styles.productItem}>
//               <View style={styles.productHeader}>
//                 <Text style={styles.productName}>{item.product_name}</Text>
//                 {item.is_batch_gift === 1 && (
//                   <View style={styles.giftBadge}>
//                     <Icon name="gift-outline" size={12} color="#EC4899" />
//                     <Text style={styles.giftText}>Quà tặng</Text>
//                   </View>
//                 )}
//               </View>
//               <View style={styles.productDetails}>
//                 <View style={styles.productRow}>
//                   <Text style={styles.productLabel}>Mã sản phẩm:</Text>
//                   <Text style={styles.productValue}>{item.product_code}</Text>
//                 </View>
//                 <View style={styles.productRow}>
//                   <Text style={styles.productLabel}>Đơn vị:</Text>
//                   <Text style={styles.productValue}>{item.product_unit_code}</Text>
//                 </View>
//                 <View style={styles.productRow}>
//                   <Text style={styles.productLabel}>Số lượng:</Text>
//                   <Text style={styles.productValue}>{item.quantity}</Text>
//                 </View>
//                 <View style={styles.productRow}>
//                   <Text style={styles.productLabel}>Đơn giá:</Text>
//                   <Text style={styles.productValue}>{formatCurrency(item.net_unit_price)}</Text>
//                 </View>
//                 {parseFloat(item.item_discount) > 0 && (
//                   <View style={styles.productRow}>
//                     <Text style={styles.productLabel}>Giảm giá:</Text>
//                     <Text style={[styles.productValue, styles.discountText]}>
//                       -{formatCurrency(item.item_discount)}
//                     </Text>
//                   </View>
//                 )}
//                 <View style={styles.productRow}>
//                   <Text style={styles.productLabel}>Thuế ({item.tax}):</Text>
//                   <Text style={styles.productValue}>{formatCurrency(item.item_tax)}</Text>
//                 </View>
//                 <View style={[styles.productRow, styles.productTotal]}>
//                   <Text style={styles.productTotalLabel}>Thành tiền:</Text>
//                   <Text style={styles.productTotalValue}>
//                     {formatCurrency(item.subtotal)}
//                   </Text>
//                 </View>
//               </View>
//               {index < order.items.length - 1 && <View style={styles.productDivider} />}
//             </View>
//           ))}
//         </View>

//         {/* Note */}
//         {order.note && (
//           <View style={styles.card}>
//             <Text style={styles.sectionTitle}>Ghi chú</Text>
//             <Text style={styles.noteText}>{order.note.replace(/<[^>]*>/g, '')}</Text>
//           </View>
//         )}

//         {/* Payment Summary */}
//         <View style={styles.card}>
//           <Text style={styles.sectionTitle}>Thanh toán</Text>
//           <View style={styles.paymentSection}>
//             <View style={styles.paymentRow}>
//               <Text style={styles.paymentLabel}>Tổng tiền hàng:</Text>
//               <Text style={styles.paymentValue}>
//                 {formatCurrency(parseFloat(order.grand_total) - parseFloat(order.total_tax) - parseFloat(order.shipping))}
//               </Text>
//             </View>
//             <View style={styles.paymentRow}>
//               <Text style={styles.paymentLabel}>Thuế:</Text>
//               <Text style={styles.paymentValue}>{formatCurrency(order.total_tax)}</Text>
//             </View>
//             {parseFloat(order.total_discount) > 0 && (
//               <View style={styles.paymentRow}>
//                 <Text style={styles.paymentLabel}>Giảm giá:</Text>
//                 <Text style={[styles.paymentValue, styles.discountText]}>
//                   -{formatCurrency(order.total_discount)}
//                 </Text>
//               </View>
//             )}
//             {parseFloat(order.shipping) > 0 && (
//               <View style={styles.paymentRow}>
//                 <Text style={styles.paymentLabel}>Phí vận chuyển:</Text>
//                 <Text style={styles.paymentValue}>{formatCurrency(order.shipping)}</Text>
//               </View>
//             )}
//             <View style={styles.divider} />
//             <View style={styles.paymentRow}>
//               <Text style={styles.totalLabel}>Tổng cộng:</Text>
//               <Text style={styles.totalValue}>{formatCurrency(order.grand_total)}</Text>
//             </View>
//             <View style={styles.paymentRow}>
//               <Text style={styles.paidLabel}>Đã thanh toán:</Text>
//               <Text style={styles.paidValue}>{formatCurrency(order.paid)}</Text>
//             </View>
//             <View style={styles.paymentRow}>
//               <Text style={styles.remainingLabel}>Dư nợ:</Text>
//               <Text style={[styles.remainingValue, remaining === 0 ? styles.successValue : styles.debtValue]}>
//                 {formatCurrency(remaining)}
//               </Text>
//             </View>
//           </View>

//           {/* Payment Status Badge */}
//           <View style={[styles.paymentStatusBadge, { backgroundColor: paymentStatus.color + '15' }]}>
//             <Icon name={paymentStatus.icon} size={20} color={paymentStatus.color} />
//             <Text style={[styles.paymentStatusText, { color: paymentStatus.color }]}>
//               {paymentStatus.text}
//             </Text>
//           </View>
//         </View>

//         <View style={{ height: 20 }} />
//       </ScrollView>
//     </SafeAreaView>
//   );
// };

// const styles = StyleSheet.create({
//   container: {
//     flex: 1,
//     backgroundColor: '#F3F4F6',
//   },
//   header: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     justifyContent: 'space-between',
//     paddingHorizontal: 16,
//     paddingVertical: 12,
//     backgroundColor: '#FFF',
//     borderBottomWidth: 1,
//     borderBottomColor: '#E5E7EB',
//   },
//   backButton: {
//     width: 40,
//     height: 40,
//     justifyContent: 'center',
//     alignItems: 'center',
//   },
//   headerTitle: {
//     fontSize: 18,
//     fontWeight: '700',
//     color: '#111827',
//   },
//   scrollView: {
//     flex: 1,
//   },
//   card: {
//     backgroundColor: '#FFF',
//     marginHorizontal: 12,
//     marginTop: 12,
//     borderRadius: 12,
//     padding: 16,
//     shadowColor: '#000',
//     shadowOffset: { width: 0, height: 1 },
//     shadowOpacity: 0.08,
//     shadowRadius: 4,
//     elevation: 2,
//     borderWidth: 1,
//     borderColor: '#F0F0F0',
//   },
//   cardHeader: {
//     flexDirection: 'row',
//     justifyContent: 'space-between',
//     alignItems: 'center',
//     marginBottom: 16,
//   },
//   orderCode: {
//     fontSize: 18,
//     fontWeight: '700',
//     color: Colors.primary,
//   },
//   statusBadge: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     paddingHorizontal: 10,
//     paddingVertical: 6,
//     borderRadius: 6,
//     gap: 6,
//   },
//   statusText: {
//     fontSize: 12,
//     fontWeight: '600',
//   },
//   infoSection: {
//     gap: 12,
//   },
//   infoRow: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     gap: 8,
//   },
//   infoLabel: {
//     fontSize: 14,
//     color: '#6B7280',
//     fontWeight: '500',
//     minWidth: 100,
//   },
//   infoValue: {
//     flex: 1,
//     fontSize: 14,
//     color: '#111827',
//     fontWeight: '600',
//   },
//   sectionTitle: {
//     fontSize: 16,
//     fontWeight: '700',
//     color: '#111827',
//     marginBottom: 12,
//   },
//   productItem: {
//     marginBottom: 4,
//   },
//   productHeader: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     justifyContent: 'space-between',
//     marginBottom: 8,
//   },
//   productName: {
//     flex: 1,
//     fontSize: 15,
//     fontWeight: '700',
//     color: '#111827',
//   },
//   giftBadge: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     backgroundColor: '#FCE7F3',
//     paddingHorizontal: 8,
//     paddingVertical: 4,
//     borderRadius: 6,
//     gap: 4,
//   },
//   giftText: {
//     fontSize: 11,
//     fontWeight: '600',
//     color: '#EC4899',
//   },
//   productDetails: {
//     gap: 6,
//   },
//   productRow: {
//     flexDirection: 'row',
//     justifyContent: 'space-between',
//     alignItems: 'center',
//   },
//   productLabel: {
//     fontSize: 13,
//     color: '#6B7280',
//     fontWeight: '500',
//   },
//   productValue: {
//     fontSize: 13,
//     color: '#374151',
//     fontWeight: '600',
//   },
//   discountText: {
//     color: '#EF4444',
//   },
//   productTotal: {
//     marginTop: 6,
//     paddingTop: 6,
//     borderTopWidth: 1,
//     borderTopColor: '#F0F0F0',
//   },
//   productTotalLabel: {
//     fontSize: 14,
//     color: '#111827',
//     fontWeight: '700',
//   },
//   productTotalValue: {
//     fontSize: 15,
//     color: Colors.primary,
//     fontWeight: '700',
//   },
//   productDivider: {
//     height: 1,
//     backgroundColor: '#F0F0F0',
//     marginVertical: 12,
//   },
//   noteText: {
//     fontSize: 14,
//     color: '#374151',
//     lineHeight: 20,
//   },
//   paymentSection: {
//     gap: 8,
//   },
//   paymentRow: {
//     flexDirection: 'row',
//     justifyContent: 'space-between',
//     alignItems: 'center',
//   },
//   paymentLabel: {
//     fontSize: 13,
//     color: '#6B7280',
//     fontWeight: '500',
//   },
//   paymentValue: {
//     fontSize: 13,
//     color: '#374151',
//     fontWeight: '600',
//   },
//   divider: {
//     height: 1,
//     backgroundColor: '#E5E7EB',
//     marginVertical: 8,
//   },
//   totalLabel: {
//     fontSize: 15,
//     color: '#111827',
//     fontWeight: '700',
//   },
//   totalValue: {
//     fontSize: 16,
//     color: '#111827',
//     fontWeight: '700',
//   },
//   paidLabel: {
//     fontSize: 14,
//     color: '#6B7280',
//     fontWeight: '600',
//   },
//   paidValue: {
//     fontSize: 15,
//     color: '#10B981',
//     fontWeight: '700',
//   },
//   remainingLabel: {
//     fontSize: 14,
//     color: '#6B7280',
//     fontWeight: '600',
//   },
//   remainingValue: {
//     fontSize: 15,
//     fontWeight: '700',
//   },
//   successValue: {
//     color: '#10B981',
//   },
//   debtValue: {
//     color: '#EF4444',
//   },
//   paymentStatusBadge: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     justifyContent: 'center',
//     paddingVertical: 12,
//     marginTop: 16,
//     borderRadius: 8,
//     gap: 8,
//   },
//   paymentStatusText: {
//     fontSize: 15,
//     fontWeight: '700',
//   },
// });

// export default OrderDetailScreen;