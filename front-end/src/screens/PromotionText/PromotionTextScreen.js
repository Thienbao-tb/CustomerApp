import React, { useCallback, useEffect, useState } from 'react';
import {
	ActivityIndicator,
	FlatList,
	RefreshControl,
	StatusBar,
	StyleSheet,
	Text,
	TouchableOpacity,
	View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Icon from 'react-native-vector-icons/Ionicons';
import AppHeader from '../../components/AppHeader';
import { API_CONFIG } from '../../constant/ApiConfig';
import { AuthService } from '../../services/authService';
import Colors from '../../style/Colors';

const parseDateValue = value => {
	if (!value) {
		return null;
	}

	if (value instanceof Date) {
		return Number.isNaN(value.getTime()) ? null : value;
	}

	const normalizedValue =
		typeof value === 'string' && !value.includes('T')
			? value.replace(' ', 'T')
			: value;

	const date = new Date(normalizedValue);
	return Number.isNaN(date.getTime()) ? null : date;
};

const formatDate = value => {
	if (!value) {
		return 'Đang cập nhật';
	}

	const date = parseDateValue(value);
	if (!date) {
		return value;
	}

	const day = String(date.getDate()).padStart(2, '0');
	const month = String(date.getMonth() + 1).padStart(2, '0');
	const year = date.getFullYear();
	const hours = String(date.getHours()).padStart(2, '0');
	const minutes = String(date.getMinutes()).padStart(2, '0');

	return `${day}/${month}/${year} ${hours}:${minutes}`;
};

const getPromotionTitle = promotion =>
	promotion?.title || promotion?.name || 'Chương trình khuyến mãi';

const getPromotionStartDate = promotion =>
	promotion?.startDate ||
	promotion?.start_date ||
	promotion?.start_at ||
	promotion?.start ||
	promotion?.date_range?.start ||
	null;

const getPromotionEndDate = promotion =>
	promotion?.endDate ||
	promotion?.end_date ||
	promotion?.end_at ||
	promotion?.end ||
	promotion?.date_range?.end ||
	null;

const getPromotionStatus = promotion => {
	if (promotion?.status !== undefined && Number(promotion.status) !== 1) {
		return { label: 'Đã kết thúc', tone: 'expired' };
	}

	const startDate = parseDateValue(getPromotionStartDate(promotion));
	const endDate = parseDateValue(getPromotionEndDate(promotion));
	const now = new Date();

	if (startDate && now < startDate) {
		return { label: 'Sắp diễn ra', tone: 'upcoming' };
	}

	if (endDate && now > endDate) {
		return { label: 'Đã kết thúc', tone: 'expired' };
	}

	return { label: 'Đang áp dụng', tone: 'active' };
};

export default function PromotionTextScreen({ navigation }) {
	const [promotions, setPromotions] = useState([]);
	const [loading, setLoading] = useState(true);
	const [refreshing, setRefreshing] = useState(false);
	const [error, setError] = useState('');

	const loadPromotions = useCallback(async (isRefresh = false) => {
		try {
			if (isRefresh) {
				setRefreshing(true);
			} else {
				setLoading(true);
			}

			setError('');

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
				throw new Error(result?.message || 'Không thể tải danh sách khuyến mãi');
			}

			setPromotions(Array.isArray(result?.data) ? result.data : []);
		} catch (loadError) {
			console.error('Error loading promotion text list:', loadError);
			setError(loadError.message || 'Không thể tải danh sách khuyến mãi');

			if (!isRefresh) {
				setPromotions([]);
			}
		} finally {
			setLoading(false);
			setRefreshing(false);
		}
	}, []);

	useEffect(() => {
		loadPromotions();
	}, [loadPromotions]);

	const handleOpenDetail = promotion => {
		navigation?.navigate?.('PromotionTextDetail', { promotion });
	};

	const renderPromotionItem = ({ item }) => {
		const status = getPromotionStatus(item);
		const shouldShowStatusBadge = status.tone === 'expired';

		return (
			<TouchableOpacity
				style={styles.promotionCard}
				activeOpacity={0.82}
				onPress={() => handleOpenDetail(item)}
			>
				<View style={styles.cardContent}>
					<View style={styles.cardHeader}>
						<Text style={styles.promotionTitle} numberOfLines={2}>
							{getPromotionTitle(item)}
						</Text>
						{shouldShowStatusBadge && (
							<View style={[styles.statusBadge, styles.statusBadgeExpired]}>
								<Text style={[styles.statusText, styles.statusTextExpired]}>
									{status.label}
								</Text>
							</View>
						)}
					</View>

					<View style={styles.dateBlock}>
						<View style={styles.dateRow}>
							<View style={styles.dateLabelGroup}>
								<Icon name="calendar-outline" size={14} color="#6B7280" />
								<Text style={styles.dateLabel}>Bắt đầu</Text>
							</View>
							<Text style={styles.dateValue}>
								{formatDate(getPromotionStartDate(item))}
							</Text>
						</View>

						<View style={styles.dateRow}>
							<View style={styles.dateLabelGroup}>
								<Icon name="time-outline" size={14} color="#6B7280" />
								<Text style={styles.dateLabel}>Kết thúc</Text>
							</View>
							<Text style={styles.dateValue}>
								{formatDate(getPromotionEndDate(item))}
							</Text>
						</View>
					</View>

					<View style={styles.cardFooter}>
						<Text style={styles.cardFooterText}>Xem chi tiết</Text>
						<Icon name="chevron-forward" size={16} color={Colors.primary} />
					</View>
				</View>
			</TouchableOpacity>
		);
	};

	const renderEmptyState = () => (
		<View style={styles.emptyState}>
			<View style={styles.emptyIconContainer}>
				<Icon name="pricetags-outline" size={64} color="#60A5FA" />
			</View>
			<Text style={styles.emptyTitle}>Chưa có chương trình khuyến mãi</Text>
			<Text style={styles.emptySubtitle}>
				Danh sách khuyến mãi sẽ được hiển thị tại đây khi có dữ liệu.
			</Text>
		</View>
	);

	if (loading && promotions.length === 0) {
		return (
			<SafeAreaView style={styles.container}>
				<StatusBar barStyle="light-content" backgroundColor={Colors.primary} />

				<AppHeader
					title="Chương trình khuyến mãi"
					onBack={() => navigation?.goBack?.()}
					showBack={true}
					backgroundColor={Colors.primary}
					titleColor="#FFF"
					height={60}
				/>

				<View style={styles.loadingContainer}>
					<ActivityIndicator size="large" color={Colors.primary} />
					<Text style={styles.loadingText}>Đang tải chương trình khuyến mãi...</Text>
				</View>
			</SafeAreaView>
		);
	}

	if (error && promotions.length === 0) {
		return (
			<SafeAreaView style={styles.container}>
				<StatusBar barStyle="light-content" backgroundColor={Colors.primary} />

				<AppHeader
					title="Chương trình khuyến mãi"
					onBack={() => navigation?.goBack?.()}
					showBack={true}
					backgroundColor={Colors.primary}
					titleColor="#FFF"
					height={60}
				/>

				<View style={styles.loadingContainer}>
					<Icon name="cloud-offline-outline" size={52} color="#9CA3AF" />
					<Text style={styles.errorText}>{error}</Text>
					<TouchableOpacity
						style={styles.retryButton}
						activeOpacity={0.82}
						onPress={() => loadPromotions()}
					>
						<Text style={styles.retryButtonText}>Thử lại</Text>
					</TouchableOpacity>
				</View>
			</SafeAreaView>
		);
	}

	return (
		<SafeAreaView style={styles.container}>
			<StatusBar barStyle="light-content" backgroundColor={Colors.primary} />

			<AppHeader
				title="Chương trình khuyến mãi"
				onBack={() => navigation?.goBack?.()}
				showBack={true}
				backgroundColor={Colors.primary}
				titleColor="#FFF"
				height={60}
			/>

			<FlatList
				data={promotions}
				keyExtractor={item => String(item.id)}
				renderItem={renderPromotionItem}
				showsVerticalScrollIndicator={false}
				refreshControl={
					<RefreshControl
						refreshing={refreshing}
						onRefresh={() => loadPromotions(true)}
						colors={[Colors.primary]}
						tintColor={Colors.primary}
					/>
				}
				contentContainerStyle={[
					styles.listContent,
					promotions.length === 0 && styles.listContentEmpty,
				]}
				ListEmptyComponent={renderEmptyState}
			/>
		</SafeAreaView>
	);
}

const styles = StyleSheet.create({
	container: {
		flex: 1,
		backgroundColor: '#F3F4F6',
	},
	listContent: {
		padding: 16,
		paddingBottom: 28,
	},
	listContentEmpty: {
		flexGrow: 1,
	},
	promotionCard: {
		backgroundColor: '#FFFFFF',
		borderRadius: 18,
		padding: 14,
		marginBottom: 14,
		shadowColor: '#000',
		shadowOffset: { width: 0, height: 2 },
		shadowOpacity: 0.08,
		shadowRadius: 4,
		elevation: 2,
	},
	cardContent: {
		width: '100%',
	},
	cardHeader: {
		marginBottom: 10,
	},
	promotionTitle: {
		fontSize: 15,
		lineHeight: 21,
		fontWeight: '700',
		color: '#111827',
		marginBottom: 8,
	},
	statusBadge: {
		alignSelf: 'flex-start',
		borderRadius: 999,
		paddingHorizontal: 10,
		paddingVertical: 5,
	},
	statusBadgeExpired: {
		backgroundColor: '#FEE2E2',
	},
	statusText: {
		fontSize: 11,
		fontWeight: '700',
	},
	statusTextExpired: {
		color: '#B91C1C',
	},
	dateBlock: {
		backgroundColor: '#F8FAFC',
		borderRadius: 12,
		paddingHorizontal: 10,
		paddingVertical: 8,
		marginBottom: 12,
	},
	dateRow: {
		flexDirection: 'row',
		alignItems: 'center',
		justifyContent: 'space-between',
		paddingVertical: 4,
		gap: 8,
	},
	dateLabelGroup: {
		flexDirection: 'row',
		alignItems: 'center',
		gap: 6,
		flex: 1,
	},
	dateLabel: {
		fontSize: 12,
		color: '#6B7280',
		fontWeight: '500',
	},
	dateValue: {
		fontSize: 12,
		color: '#111827',
		fontWeight: '600',
		textAlign: 'right',
	},
	cardFooter: {
		flexDirection: 'row',
		alignItems: 'center',
		justifyContent: 'flex-end',
	},
	cardFooterText: {
		fontSize: 13,
		fontWeight: '700',
		color: Colors.primary,
		marginRight: 2,
	},
	loadingContainer: {
		flex: 1,
		justifyContent: 'center',
		alignItems: 'center',
		paddingHorizontal: 24,
		paddingVertical: 48,
	},
	loadingText: {
		marginTop: 12,
		fontSize: 14,
		lineHeight: 20,
		color: '#6B7280',
		textAlign: 'center',
	},
	errorText: {
		marginTop: 12,
		fontSize: 14,
		lineHeight: 20,
		color: '#6B7280',
		textAlign: 'center',
	},
	retryButton: {
		marginTop: 16,
		backgroundColor: Colors.primary,
		paddingHorizontal: 24,
		paddingVertical: 12,
		borderRadius: 999,
	},
	retryButtonText: {
		fontSize: 14,
		fontWeight: '700',
		color: '#FFFFFF',
	},
	emptyState: {
		flex: 1,
		alignItems: 'center',
		justifyContent: 'center',
		paddingHorizontal: 32,
	},
	emptyIconContainer: {
		width: 132,
		height: 132,
		borderRadius: 66,
		alignItems: 'center',
		justifyContent: 'center',
		backgroundColor: '#E0F2FE',
		marginBottom: 24,
	},
	emptyTitle: {
		fontSize: 18,
		fontWeight: '700',
		color: '#111827',
		marginBottom: 8,
	},
	emptySubtitle: {
		fontSize: 14,
		lineHeight: 21,
		color: '#6B7280',
		textAlign: 'center',
	},
});
