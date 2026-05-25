import React from 'react';
import {
	ScrollView,
	StatusBar,
	StyleSheet,
	Text,
	TouchableOpacity,
	View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Icon from 'react-native-vector-icons/Ionicons';
import AppHeader from '../../components/AppHeader';
import Colors from '../../style/Colors';

const DEFAULT_PROMOTION = {
	id: 'promotion-fallback',
	title: 'Chương trình khuyến mãi',
	startDate: null,
	endDate: null,
	html: '<p>Nội dung khuyến mãi đang được cập nhật.</p>',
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

const getPromotionHtml = promotion =>
	promotion?.html ||
	promotion?.content_html ||
	promotion?.html_content ||
	promotion?.content ||
	promotion?.description ||
	'<p>Nội dung khuyến mãi đang được cập nhật.</p>';

const decodeHtmlEntities = value =>
	String(value)
		.replace(/&nbsp;/gi, ' ')
		.replace(/&amp;/gi, '&')
		.replace(/&lt;/gi, '<')
		.replace(/&gt;/gi, '>')
		.replace(/&quot;/gi, '"')
		.replace(/&#39;|&apos;/gi, "'");

const formatHtmlToPlainText = value => {
	if (!value) {
		return 'Nội dung khuyến mãi đang được cập nhật.';
	}

	const normalizedText = String(value)
		.replace(/<\s*br\s*\/?>/gi, '\n')
		.replace(/<\/(p|div|section|article|h1|h2|h3|h4|h5|h6|li|blockquote)>/gi, '\n')
		.replace(/<li[^>]*>/gi, '• ')
		.replace(/<style[^>]*>[\s\S]*?<\/style>/gi, '')
		.replace(/<script[^>]*>[\s\S]*?<\/script>/gi, '')
		.replace(/<[^>]+>/g, '');

	const decodedText = decodeHtmlEntities(normalizedText)
		.replace(/\r/g, '')
		.replace(/\n{3,}/g, '\n\n')
		.trim();

	return decodedText || 'Nội dung khuyến mãi đang được cập nhật.';
};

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

export default function PromotionTextDetailScreen({ navigation, route }) {
	const promotion = route?.params?.promotion || DEFAULT_PROMOTION;
	const status = getPromotionStatus(promotion);
	const shouldShowStatusBadge = status.tone !== 'active';
	const promotionContent = formatHtmlToPlainText(getPromotionHtml(promotion));

	return (
		<SafeAreaView style={styles.container}>
			<StatusBar barStyle="light-content" backgroundColor={Colors.primary} />

			<AppHeader
				title="Chi tiết khuyến mãi"
				onBack={() => navigation?.goBack?.()}
				showBack={true}
				backgroundColor={Colors.primary}
				titleColor="#FFF"
				height={60}
			/>

			<ScrollView
				contentContainerStyle={styles.scrollContent}
				showsVerticalScrollIndicator={false}
			>
				<View style={styles.infoCard}>
					<Text style={styles.promotionTitle}>{getPromotionTitle(promotion)}</Text>
					{shouldShowStatusBadge && (
						<View
							style={[
								styles.statusBadge,
								status.tone === 'upcoming' && styles.statusBadgeUpcoming,
								status.tone === 'expired' && styles.statusBadgeExpired,
							]}
						>
							<Text
								style={[
									styles.statusText,
									status.tone === 'upcoming' && styles.statusTextUpcoming,
									status.tone === 'expired' && styles.statusTextExpired,
								]}
							>
								{status.label}
							</Text>
						</View>
					)}
				
					<View style={styles.metaGrid}>
						<View style={styles.metaItem}>
							<View style={styles.metaIconWrap}>
								<Icon name="calendar-outline" size={18} color={Colors.primary} />
							</View>
							<View style={styles.metaBody}>
								<Text style={styles.metaLabel}>Ngày bắt đầu</Text>
								<Text style={styles.metaValue}>
									{formatDate(getPromotionStartDate(promotion))}
								</Text>
							</View>
						</View>

						<View style={styles.metaItem}>
							<View style={styles.metaIconWrap}>
								<Icon name="time-outline" size={18} color={Colors.primary} />
							</View>
							<View style={styles.metaBody}>
								<Text style={styles.metaLabel}>Ngày kết thúc</Text>
								<Text style={styles.metaValue}>
									{formatDate(getPromotionEndDate(promotion))}
								</Text>
							</View>
						</View>
					</View>
				</View>

				<View style={styles.sectionCard}>
					<View style={styles.sectionHeader}>
						<View style={styles.sectionIconWrap}>
							<Icon
								name="document-text-outline"
								size={20}
								color={Colors.primary}
							/>
						</View>
						<View style={styles.sectionTextWrap}>
							<Text style={styles.sectionTitle}>Nội dung chương trình</Text>

						</View>
					</View>

					<Text style={styles.promotionContentText}>{promotionContent}</Text>
				</View>

				<TouchableOpacity
					style={styles.backButton}
					activeOpacity={0.85}
					onPress={() => navigation?.goBack?.()}
				>
					<Text style={styles.backButtonText}>Quay lại danh sách</Text>
				</TouchableOpacity>
			</ScrollView>
		</SafeAreaView>
	);
}

const styles = StyleSheet.create({
	container: {
		flex: 1,
		backgroundColor: '#F3F4F6',
	},
	scrollContent: {
		padding: 16,
		paddingBottom: 28,
	},
	statusBadge: {
		alignSelf: 'flex-start',
		borderRadius: 999,
		paddingHorizontal: 12,
		paddingVertical: 6,
		marginBottom: 14,
	},
	statusBadgeUpcoming: {
		backgroundColor: '#DBEAFE',
	},
	statusBadgeExpired: {
		backgroundColor: '#FEE2E2',
	},
	statusText: {
		fontSize: 11,
		fontWeight: '700',
	},
	statusTextUpcoming: {
		color: '#1D4ED8',
	},
	statusTextExpired: {
		color: '#B91C1C',
	},
	infoCard: {
		backgroundColor: '#FFFFFF',
		borderRadius: 20,
		padding: 18,
		marginBottom: 16,
		shadowColor: '#000',
		shadowOffset: { width: 0, height: 2 },
		shadowOpacity: 0.08,
		shadowRadius: 4,
		elevation: 2,
	},
	promotionTitle: {
		fontSize: 22,
		lineHeight: 30,
		fontWeight: '800',
		color: '#111827',
		marginBottom: 8,
	},
	metaGrid: {
		gap: 12,
	},
	metaItem: {
		flexDirection: 'row',
		alignItems: 'center',
		backgroundColor: '#F8FAFC',
		borderRadius: 16,
		padding: 12,
	},
	metaIconWrap: {
		width: 40,
		height: 40,
		borderRadius: 12,
		backgroundColor: '#DBEAFE',
		alignItems: 'center',
		justifyContent: 'center',
		marginRight: 12,
	},
	metaBody: {
		flex: 1,
	},
	metaLabel: {
		fontSize: 12,
		fontWeight: '600',
		color: '#6B7280',
		marginBottom: 2,
	},
	metaValue: {
		fontSize: 15,
		fontWeight: '700',
		color: '#111827',
	},
	sectionCard: {
		backgroundColor: '#FFFFFF',
		borderRadius: 20,
		padding: 18,
		marginBottom: 16,
		shadowColor: '#000',
		shadowOffset: { width: 0, height: 2 },
		shadowOpacity: 0.08,
		shadowRadius: 4,
		elevation: 2,
	},
	sectionHeader: {
		flexDirection: 'row',
		alignItems: 'center',
		marginBottom: 18,
	},
	sectionIconWrap: {
		width: 42,
		height: 42,
		borderRadius: 14,
		backgroundColor: '#EFF6FF',
		alignItems: 'center',
		justifyContent: 'center',
		marginRight: 12,
	},
	sectionTextWrap: {
		flex: 1,
	},
	sectionTitle: {
		fontSize: 17,
		fontWeight: '700',
		color: '#111827',
		marginBottom: 2,
	},
	promotionContentText: {
		fontSize: 15,
		lineHeight: 24,
		color: '#374151',
	},
	backButton: {
		backgroundColor: Colors.primary,
		borderRadius: 16,
		paddingVertical: 15,
		alignItems: 'center',
		justifyContent: 'center',
	},
	backButtonText: {
		fontSize: 15,
		fontWeight: '700',
		color: '#FFFFFF',
	},
});
