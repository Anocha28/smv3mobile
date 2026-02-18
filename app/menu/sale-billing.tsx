import { useColorScheme } from '@/hooks/use-color-scheme';
import { SaleBillingSummary, useGetSaleBillingQuery } from '@/store/api/billingApi';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useMemo, useState } from 'react';
import {
    ActivityIndicator,
    FlatList,
    Modal,
    Platform,
    RefreshControl,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

export default function SaleBillingScreen() {
    const router = useRouter();
    const colorScheme = useColorScheme();
    const isDark = colorScheme === 'dark';
    const styles = useMemo(() => getStyles(isDark), [isDark]);

    const [showSummaryModal, setShowSummaryModal] = useState(false);

    const { data: sales = [], isLoading, isFetching, refetch } = useGetSaleBillingQuery();

    const { totalAccount, totalPending, totalToPay, totalBalance } = useMemo(() => {
        return sales.reduce(
            (acc, curr) => {
                const balance = curr.totalAgentBalance - curr.totalBalance;
                return {
                    totalAccount: acc.totalAccount + curr.totalAgentBalance,
                    totalPending: acc.totalPending + curr.totalPendingPayment,
                    totalToPay: acc.totalToPay + curr.totalBalance,
                    totalBalance: acc.totalBalance + balance,
                };
            },
            { totalAccount: 0, totalPending: 0, totalToPay: 0, totalBalance: 0 }
        );
    }, [sales]);

    const renderItem = ({ item }: { item: SaleBillingSummary }) => {
        const balance = item.totalAgentBalance - item.totalBalance;
        const isPositive = balance >= 0;

        return (
            <TouchableOpacity
                style={styles.card}
                onPress={() => router.push('/menu/sale-billing-detail')} // Keeping same detail screen as requested
            >
                <View style={styles.cardHeader}>
                    <Text style={styles.agentName}>{item.saleName}</Text>
                    <Text style={styles.agentCode}>{item.saleCode}</Text>
                </View>

                <View style={styles.row}>
                    <Text style={styles.label}>Account</Text>
                    <Text style={styles.value}>{item.totalAgentBalance?.toLocaleString()}</Text>
                </View>

                <View style={styles.row}>
                    <Text style={styles.label}>Pending</Text>
                    <Text style={styles.value}>{item.totalPendingPayment?.toLocaleString()}</Text>
                </View>

                <View style={styles.row}>
                    <Text style={styles.label}>To Pay</Text>
                    <Text style={styles.value}>{item.totalBalance?.toLocaleString()}</Text>
                </View>

                <View style={[styles.row, styles.totalRow]}>
                    <Text style={styles.totalLabel}>Balance</Text>
                    <Text style={[styles.totalValue, { color: isPositive ? '#34C759' : '#FF3B30' }]}>
                        {balance?.toLocaleString()}
                    </Text>
                </View>
            </TouchableOpacity>
        );
    };

    return (
        <SafeAreaView style={styles.container} edges={['bottom']}>


            {isLoading ? (
                <View style={styles.loadingContainer}>
                    <ActivityIndicator size="large" color="#007AFF" />
                </View>
            ) : (
                <FlatList
                    data={sales}
                    renderItem={renderItem}
                    keyExtractor={(item) => item._id}
                    contentContainerStyle={styles.listContent}
                    refreshControl={
                        <RefreshControl refreshing={isFetching} onRefresh={refetch} />
                    }
                    ListEmptyComponent={
                        <View style={styles.emptyContainer}>
                            <Text style={styles.emptyText}>No sales found</Text>
                        </View>
                    }
                />
            )}

            {/* Floating Action Button */}
            <TouchableOpacity
                style={styles.fab}
                onPress={() => setShowSummaryModal(true)}
            >
                <Ionicons name="stats-chart" size={24} color="#fff" />
            </TouchableOpacity>

            {/* Total Summary Modal */}
            <Modal
                visible={showSummaryModal}
                animationType="slide"
                transparent={true}
                onRequestClose={() => setShowSummaryModal(false)}
            >
                <View style={styles.modalOverlay}>
                    <TouchableOpacity
                        style={styles.modalBackdrop}
                        activeOpacity={1}
                        onPress={() => setShowSummaryModal(false)}
                    />
                    <View style={styles.modalContent}>
                        <View style={styles.modalHeader}>
                            <Text style={styles.modalTitle}>Total Summary</Text>
                            <TouchableOpacity onPress={() => setShowSummaryModal(false)}>
                                <Ionicons name="close" size={24} color={isDark ? '#fff' : '#000'} />
                            </TouchableOpacity>
                        </View>

                        <View style={styles.summaryRow}>
                            <Text style={styles.summaryLabel}>Total Account (THB)</Text>
                            <Text style={styles.summaryValue}>{totalAccount.toLocaleString()}</Text>
                        </View>

                        <View style={styles.summaryRow}>
                            <Text style={styles.summaryLabel}>Total Pending (THB)</Text>
                            <Text style={styles.summaryValue}>{totalPending.toLocaleString()}</Text>
                        </View>

                        <View style={styles.summaryRow}>
                            <Text style={styles.summaryLabel}>Total To Pay (THB)</Text>
                            <Text style={styles.summaryValue}>{totalToPay.toLocaleString()}</Text>
                        </View>

                        <View style={[styles.summaryRow, styles.totalSummaryRow]}>
                            <Text style={styles.totalSummaryLabel}>Total Balance (THB)</Text>
                            <Text
                                style={[
                                    styles.totalSummaryValue,
                                    { color: totalBalance >= 0 ? '#34C759' : '#FF3B30' },
                                ]}
                            >
                                {totalBalance.toLocaleString()}
                            </Text>
                        </View>
                    </View>
                </View>
            </Modal>
        </SafeAreaView>
    );
}

const getStyles = (isDark: boolean) => StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: isDark ? '#000' : '#f5f5f5',
    },
    header: {
        padding: 16,
        backgroundColor: isDark ? '#1c1c1e' : '#fff',
        borderBottomWidth: 1,
        borderBottomColor: isDark ? '#333' : '#e1e1e1',
    },
    title: {
        fontSize: 24,
        fontWeight: 'bold',
        color: isDark ? '#fff' : '#333',
    },
    listContent: {
        padding: 16,
        paddingBottom: 80, // Add padding for FAB
    },
    loadingContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
    emptyContainer: {
        padding: 20,
        alignItems: 'center',
    },
    emptyText: {
        fontSize: 16,
        color: isDark ? '#888' : '#666',
    },
    card: {
        backgroundColor: isDark ? '#1c1c1e' : '#fff',
        borderRadius: 12,
        padding: 16,
        marginBottom: 12,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
        elevation: 2,
    },
    cardHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 12,
        paddingBottom: 12,
        borderBottomWidth: 1,
        borderBottomColor: isDark ? '#333' : '#f0f0f0',
    },
    agentName: {
        fontSize: 18,
        fontWeight: 'bold',
        color: isDark ? '#fff' : '#000',
    },
    agentCode: {
        fontSize: 14,
        color: isDark ? '#888' : '#666',
        backgroundColor: isDark ? '#333' : '#e9ecef',
        paddingHorizontal: 8,
        paddingVertical: 2,
        borderRadius: 4,
        overflow: 'hidden',
    },
    row: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginBottom: 8,
    },
    label: {
        fontSize: 14,
        color: isDark ? '#aaa' : '#666',
    },
    value: {
        fontSize: 14,
        color: isDark ? '#fff' : '#333',
        fontWeight: '500',
    },
    totalRow: {
        marginTop: 4,
        marginBottom: 0,
        paddingTop: 8,
        borderTopWidth: 1,
        borderStyle: 'dashed',
        borderTopColor: isDark ? '#333' : '#e0e0e0',
    },
    totalLabel: {
        fontSize: 16,
        fontWeight: '600',
        color: isDark ? '#fff' : '#000',
    },
    totalValue: {
        fontSize: 16,
        fontWeight: 'bold',
    },
    fab: {
        position: 'absolute',
        bottom: 24,
        right: 24,
        width: 56,
        height: 56,
        borderRadius: 28,
        backgroundColor: '#007AFF',
        justifyContent: 'center',
        alignItems: 'center',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 4,
        elevation: 6,
    },
    modalOverlay: {
        flex: 1,
        justifyContent: 'flex-end',
        backgroundColor: 'rgba(0, 0, 0, 0.5)',
    },
    modalBackdrop: {
        ...StyleSheet.absoluteFillObject,
    },
    modalContent: {
        backgroundColor: isDark ? '#1c1c1e' : '#fff',
        borderTopLeftRadius: 20,
        borderTopRightRadius: 20,
        padding: 20,
        paddingBottom: Platform.OS === 'ios' ? 40 : 20,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: -2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
        elevation: 5,
    },
    modalHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 20,
    },
    modalTitle: {
        fontSize: 20,
        fontWeight: 'bold',
        color: isDark ? '#fff' : '#000',
    },
    summaryRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 16,
    },
    summaryLabel: {
        fontSize: 16,
        color: isDark ? '#aaa' : '#666',
    },
    summaryValue: {
        fontSize: 16,
        fontWeight: '600',
        color: isDark ? '#fff' : '#000',
    },
    totalSummaryRow: {
        marginTop: 8,
        paddingTop: 16,
        borderTopWidth: 1,
        borderColor: isDark ? '#333' : '#e0e0e0',
    },
    totalSummaryLabel: {
        fontSize: 18,
        fontWeight: 'bold',
        color: isDark ? '#fff' : '#000',
    },
    totalSummaryValue: {
        fontSize: 18,
        fontWeight: 'bold',
    },
});
