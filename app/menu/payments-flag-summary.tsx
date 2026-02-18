import { useColorScheme } from '@/hooks/use-color-scheme';
import { PaymentSummary, PaymentSummaryShipment, useGetPaymentSummaryQuery } from '@/store/api/billingApi';
import { Ionicons } from '@expo/vector-icons';
import React, { useMemo, useState } from 'react';
import {
    ActivityIndicator,
    FlatList,
    LayoutAnimation,
    Platform,
    RefreshControl,
    StyleSheet,
    Text,
    TouchableOpacity,
    UIManager,
    View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

if (Platform.OS === 'android') {
    if (UIManager.setLayoutAnimationEnabledExperimental) {
        UIManager.setLayoutAnimationEnabledExperimental(true);
    }
}

export default function PaymentsFlagSummaryScreen() {
    const colorScheme = useColorScheme();
    const isDark = colorScheme === 'dark';
    const styles = useMemo(() => getStyles(isDark), [isDark]);

    const [groupBy, setGroupBy] = useState<'agent' | 'sale'>('agent');
    const [expandedId, setExpandedId] = useState<string | null>(null);

    const { data: summaries, isLoading, refetch } = useGetPaymentSummaryQuery({ groupBy });

    const toggleExpand = (id: string) => {
        LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
        setExpandedId(expandedId === id ? null : id);
    };

    const formatCurrency = (amount: number) => {
        return amount.toLocaleString('en-US');
    };

    const renderShipmentItem = (shipment: PaymentSummaryShipment) => {
        const isOff = shipment.flag === 'off'.toLowerCase();
        // Assuming "flag" might be empty or specific values. 
        // User example had "flag": "off" and empty string.

        return (
            <View key={shipment.shipmentId} style={styles.shipmentRow}>
                <View style={styles.shipmentInfo}>
                    <Text style={styles.shipmentText}>{shipment.courier} #{shipment.shipmentId}</Text>
                    <Text style={styles.shipmentDate}>{new Date(shipment.shippedDate).toLocaleDateString()}</Text>
                </View>
                <View style={styles.shipmentAmounts}>
                    <Text style={styles.shipmentTotal}>Total: {formatCurrency(shipment.totalAmount)}</Text>
                    <Text style={[
                        styles.shipmentPaid,
                        isOff ? styles.textRed : styles.textGreen
                    ]}>
                        Paid: {formatCurrency(shipment.paidAmount)}
                    </Text>
                </View>
            </View>
        );
    };

    const totalStats = useMemo(() => {
        if (!summaries) return { count: 0, over: 0, off: 0, diff: 0 };
        return summaries.reduce((acc, curr) => {
            const diff = curr.totalOverAmount - curr.totalOffAmount;
            return {
                count: acc.count + curr.shipments.length,
                over: acc.over + curr.totalOverAmount,
                off: acc.off + curr.totalOffAmount,
                diff: acc.diff + diff
            };
        }, { count: 0, over: 0, off: 0, diff: 0 });
    }, [summaries]);

    const renderFooter = () => {
        if (!summaries || summaries.length === 0) return null;

        const diffColor = totalStats.diff > 0 ? styles.textGreen : (totalStats.diff < 0 ? styles.textRed : styles.textNeutral);

        return (
            <View style={styles.footerCard}>
                <Text style={styles.footerTitle}>Global Summary</Text>
                <View style={styles.footerStatsRow}>
                    <View style={styles.footerStatItem}>
                        <Text style={styles.footerStatLabel}>Total Shipments</Text>
                        <Text style={[styles.footerStatValue, styles.textNeutral]}>{totalStats.count}</Text>
                    </View>
                    <View style={styles.footerStatItem}>
                        <Text style={styles.footerStatLabel}>Total Over</Text>
                        <Text style={[styles.footerStatValue, styles.textGreen]}>{formatCurrency(totalStats.over)}</Text>
                    </View>
                </View>
                <View style={[styles.footerStatsRow, { marginTop: 12 }]}>
                    <View style={styles.footerStatItem}>
                        <Text style={styles.footerStatLabel}>Total Under</Text>
                        <Text style={[styles.footerStatValue, styles.textRed]}>{formatCurrency(totalStats.off)}</Text>
                    </View>
                    <View style={styles.footerStatItem}>
                        <Text style={styles.footerStatLabel}>Net Difference</Text>
                        <Text style={[styles.footerStatValue, diffColor]}>
                            {totalStats.diff > 0 ? '+' : ''}{formatCurrency(totalStats.diff)}
                        </Text>
                    </View>
                </View>
            </View>
        );
    };

    const renderItem = ({ item }: { item: PaymentSummary }) => {
        const isExpanded = expandedId === item.id;
        const diff = item.totalOverAmount - item.totalOffAmount;
        const diffColor = diff > 0 ? styles.textGreen : (diff < 0 ? styles.textRed : styles.textNeutral);

        return (
            <View style={styles.card}>
                <TouchableOpacity
                    style={styles.cardHeader}
                    onPress={() => toggleExpand(item.id)}
                    activeOpacity={0.7}
                >
                    <View style={styles.headerTop}>
                        <View>
                            <Text style={styles.cardTitle}>{item.name}</Text>
                            <Text style={styles.cardSubtitle}>{item.code}</Text>
                        </View>
                        <View style={styles.badgeContainer}>
                            <View style={styles.countBadge}>
                                <Text style={styles.countText}>{item.shipments.length} Shipments</Text>
                            </View>
                            <Ionicons
                                name={isExpanded ? "chevron-up" : "chevron-down"}
                                size={20}
                                color={isDark ? "#ccc" : "#666"}
                            />
                        </View>
                    </View>

                    <View style={styles.statsContainer}>
                        <View style={styles.statItem}>
                            <Text style={styles.statLabel}>Over Paid</Text>
                            <Text style={[styles.statValue, styles.textGreen]}>
                                {formatCurrency(item.totalOverAmount)}
                            </Text>
                        </View>
                        <View style={styles.statItem}>
                            <Text style={styles.statLabel}>Under Paid</Text>
                            <Text style={[styles.statValue, styles.textRed]}>
                                {formatCurrency(item.totalOffAmount)}
                            </Text>
                        </View>
                        <View style={styles.statItem}>
                            <Text style={styles.statLabel}>Difference</Text>
                            <Text style={[styles.statValue, diffColor]}>
                                {diff > 0 ? '+' : ''}{formatCurrency(diff)}
                            </Text>
                        </View>
                    </View>
                </TouchableOpacity>

                {isExpanded && (
                    <View style={styles.shipmentList}>
                        <View style={styles.separator} />
                        {item.shipments.map(renderShipmentItem)}
                    </View>
                )}
            </View>
        );
    };

    return (
        <SafeAreaView style={styles.container} edges={['bottom']}>
            {/* Filter Segment Control */}
            <View style={styles.filterContainer}>
                <View style={styles.segmentControl}>
                    <TouchableOpacity
                        style={[styles.segmentButton, groupBy === 'agent' && styles.segmentButtonActive]}
                        onPress={() => setGroupBy('agent')}
                    >
                        <Text style={[styles.segmentText, groupBy === 'agent' && styles.segmentTextActive]}>Agent</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                        style={[styles.segmentButton, groupBy === 'sale' && styles.segmentButtonActive]}
                        onPress={() => setGroupBy('sale')}
                    >
                        <Text style={[styles.segmentText, groupBy === 'sale' && styles.segmentTextActive]}>Sale</Text>
                    </TouchableOpacity>
                </View>
            </View>

            {isLoading ? (
                <View style={styles.loadingContainer}>
                    <ActivityIndicator size="large" color="#007AFF" />
                </View>
            ) : (
                <FlatList
                    data={summaries}
                    renderItem={renderItem}
                    keyExtractor={(item) => item.id}
                    contentContainerStyle={styles.listContent}
                    refreshControl={
                        <RefreshControl refreshing={isLoading} onRefresh={refetch} tintColor="#007AFF" />
                    }
                    ListEmptyComponent={
                        <View style={styles.emptyContainer}>
                            <Text style={styles.emptyText}>No payment flags found.</Text>
                        </View>
                    }
                    ListFooterComponent={renderFooter}
                />
            )}
        </SafeAreaView>
    );
}

const getStyles = (isDark: boolean) => StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: isDark ? '#000' : '#f5f5f5',
    },
    filterContainer: {
        paddingHorizontal: 16,
        paddingVertical: 12,
        backgroundColor: isDark ? '#1c1c1e' : '#fff',
        borderBottomWidth: 1,
        borderBottomColor: isDark ? '#333' : '#e0e0e0',
    },
    segmentControl: {
        flexDirection: 'row',
        backgroundColor: isDark ? '#2c2c2e' : '#f0f0f0',
        borderRadius: 8,
        padding: 4,
    },
    segmentButton: {
        flex: 1,
        paddingVertical: 8,
        alignItems: 'center',
        borderRadius: 6,
    },
    segmentButtonActive: {
        backgroundColor: isDark ? '#636366' : '#fff',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.1,
        shadowRadius: 1,
        elevation: 1,
    },
    segmentText: {
        fontSize: 14,
        fontWeight: '600',
        color: isDark ? '#999' : '#666',
    },
    segmentTextActive: {
        color: isDark ? '#fff' : '#000',
    },
    listContent: {
        padding: 16,
        paddingBottom: 100,
    },
    loadingContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
    emptyContainer: {
        alignItems: 'center',
        marginTop: 40,
    },
    emptyText: {
        fontSize: 16,
        color: isDark ? '#666' : '#999',
    },
    card: {
        backgroundColor: isDark ? '#1c1c1e' : '#fff',
        borderRadius: 12,
        marginBottom: 12,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
        elevation: 3,
        overflow: 'hidden',
    },
    cardHeader: {
        padding: 16,
    },
    headerTop: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
        marginBottom: 16,
    },
    cardTitle: {
        fontSize: 18,
        fontWeight: 'bold',
        color: isDark ? '#fff' : '#333',
    },
    cardSubtitle: {
        fontSize: 14,
        color: isDark ? '#999' : '#666',
        marginTop: 2,
    },
    badgeContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
    },
    countBadge: {
        backgroundColor: isDark ? '#2c2c2e' : '#f0f0f0',
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: 4,
    },
    countText: {
        fontSize: 12,
        fontWeight: '500',
        color: isDark ? '#ccc' : '#666',
    },
    statsContainer: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        backgroundColor: isDark ? '#2c2c2e' : '#f9f9f9',
        padding: 12,
        borderRadius: 8,
    },
    statItem: {
        alignItems: 'center',
        flex: 1,
    },
    statLabel: {
        fontSize: 12,
        color: isDark ? '#999' : '#666',
        marginBottom: 4,
    },
    statValue: {
        fontSize: 14,
        fontWeight: '600',
    },
    textGreen: {
        color: '#34C759',
    },
    textRed: {
        color: '#FF3B30',
    },
    textNeutral: {
        color: isDark ? '#fff' : '#333',
    },
    shipmentList: {
        paddingBottom: 16,
    },
    separator: {
        height: 1,
        backgroundColor: isDark ? '#333' : '#e0e0e0',
        marginHorizontal: 16,
        marginBottom: 8,
    },
    shipmentRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        paddingVertical: 8,
        paddingHorizontal: 16,
    },
    shipmentInfo: {
        flex: 1,
    },
    shipmentAmounts: {
        alignItems: 'flex-end',
    },
    shipmentText: {
        fontSize: 14,
        color: isDark ? '#fff' : '#333',
        fontWeight: '500',
    },
    shipmentDate: {
        fontSize: 12,
        color: isDark ? '#999' : '#888',
        marginTop: 2,
    },
    shipmentTotal: {
        fontSize: 12,
        color: isDark ? '#ccc' : '#666',
    },
    shipmentPaid: {
        fontSize: 12,
        fontWeight: '500',
        marginTop: 2,
    },
    footerCard: {
        backgroundColor: isDark ? '#1c1c1e' : '#fff',
        borderRadius: 12,
        padding: 16,
        marginTop: 16,
        marginBottom: 24,
        borderWidth: 1,
        borderColor: isDark ? '#333' : '#e0e0e0',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
        elevation: 3,
    },
    footerTitle: {
        fontSize: 18,
        fontWeight: 'bold',
        color: isDark ? '#fff' : '#333',
        marginBottom: 16,
        textAlign: 'center',
    },
    footerStatsRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        gap: 12,
    },
    footerStatItem: {
        flex: 1,
        alignItems: 'center',
        padding: 8,
        backgroundColor: isDark ? '#2c2c2e' : '#f9f9f9',
        borderRadius: 8,
    },
    footerStatLabel: {
        fontSize: 12,
        color: isDark ? '#999' : '#666',
        marginBottom: 4,
    },
    footerStatValue: {
        fontSize: 16,
        fontWeight: 'bold',
    },
});
