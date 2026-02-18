import { useColorScheme } from '@/hooks/use-color-scheme';
import { Payment, useGetPaymentsQuery } from '@/store/api/paymentApi';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useMemo, useState } from 'react';
import {
    ActivityIndicator,
    FlatList,
    Modal,
    RefreshControl,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

// Constants
const PAGE_SIZE = 50;

export default function PaymentsScreen() {
    const router = useRouter();
    const colorScheme = useColorScheme();
    const isDark = colorScheme === 'dark';
    const styles = useMemo(() => getStyles(isDark), [isDark]);

    // State
    const [page, setPage] = useState(1);
    const [searchKey, setSearchKey] = useState('');
    const [searchInput, setSearchInput] = useState('');
    const [showSearchModal, setShowSearchModal] = useState(false);

    // Query
    const {
        data: paymentData,
        isLoading,
        isFetching,
        refetch,
        error
    } = useGetPaymentsQuery({
        page,
        limit: PAGE_SIZE,
        searchKey: searchKey || undefined
    });

    const payments = paymentData?.listPayment || [];
    const pageTotal = paymentData?.listPageTotal || 1;
    const paymentTotal = paymentData?.listPaymentTotal || 0;

    // Handlers
    const handleSearch = () => {
        setSearchKey(searchInput.trim());
        setPage(1);
        setShowSearchModal(false);
    };

    const handleClearSearch = () => {
        setSearchKey('');
        setSearchInput('');
        setPage(1);
    };

    const handleOpenSearch = () => {
        setSearchInput(searchKey);
        setShowSearchModal(true);
    };

    const handlePrevPage = () => {
        if (page > 1) {
            setPage(prev => prev - 1);
        }
    };

    const handleNextPage = () => {
        if (page < pageTotal) {
            setPage(prev => prev + 1);
        }
    };

    const formatDate = (dateString: string) => {
        const date = new Date(dateString);
        return date.toLocaleDateString('en-GB', {
            day: '2-digit',
            month: 'short',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });
    };

    const renderItem = ({ item }: { item: Payment }) => {
        const getStatusConfig = (status?: string) => {
            switch (status) {
                case 'approved':
                    return { icon: 'checkmark-circle' as const, color: '#34C759', bg: 'rgba(52, 199, 89, 0.1)', text: 'Approved' };
                case 'rejected':
                    return { icon: 'close-circle' as const, color: '#FF3B30', bg: 'rgba(255, 59, 48, 0.1)', text: 'Rejected' };
                default:
                    return { icon: 'time' as const, color: '#FF9500', bg: 'rgba(255, 149, 0, 0.1)', text: 'Pending' };
            }
        };

        const getPaymentForConfig = (type: string) => {
            if (type === 'Balance') return { bg: '#5856D6', color: '#fff' };
            if (type === 'Shipment') return { bg: '#FF9500', color: '#fff' };
            return { bg: isDark ? '#38383a' : '#e0e0e0', color: isDark ? '#ccc' : '#666' };
        };

        const statusConfig = getStatusConfig(item.approval?.status);
        const paymentForConfig = getPaymentForConfig(item.paymentFor);

        return (
            <TouchableOpacity
                style={styles.card}
                onPress={() => {
                    router.push({
                        pathname: '/menu/payment-detail',
                        params: { id: item._id, paymentId: item.paymentId }
                    });
                }}
            >
                <View style={styles.cardHeader}>
                    <Text style={styles.paymentId}>{item.paymentId}</Text>
                    <View style={[styles.statusBadge, { backgroundColor: statusConfig.bg }]}>
                        <Ionicons name={statusConfig.icon} size={14} color={statusConfig.color} />
                        <Text style={[styles.statusText, { color: statusConfig.color }]}>
                            {statusConfig.text}
                        </Text>
                    </View>
                </View>

                <View style={styles.row}>
                    <View style={styles.column}>
                        <Text style={styles.amount}>
                            {item.amountToPay.toLocaleString()} {item.currency}
                        </Text>
                        <View style={[styles.paymentForBadge, { backgroundColor: paymentForConfig.bg }]}>
                            <Text style={[styles.paymentForText, { color: paymentForConfig.color }]}>
                                {item.paymentFor}
                            </Text>
                        </View>
                    </View>
                    <View style={[styles.column, { alignItems: 'flex-end' }]}>
                        <Text style={styles.agent}>{item.agent.code}</Text>
                        <Text style={styles.subtext}>{item.sale.code}</Text>
                    </View>
                </View>

                <View style={styles.footer}>
                    <Text style={styles.method}>{item.method}</Text>
                    <Text style={styles.date}>{formatDate(item.creator.date)}</Text>
                </View>
            </TouchableOpacity>
        );
    };

    const renderEmpty = () => (
        <View style={styles.center}>
            <Text style={styles.emptyText}>No payments found</Text>
        </View>
    );

    if (isLoading) {
        return (
            <View style={styles.center}>
                <ActivityIndicator size="large" />
            </View>
        );
    }

    if (error) {
        return (
            <View style={styles.center}>
                <Text style={{ color: isDark ? '#fff' : '#000', marginBottom: 10 }}>Error loading payments</Text>
                <TouchableOpacity onPress={() => refetch()} style={{ padding: 10, backgroundColor: '#007AFF', borderRadius: 8 }}>
                    <Text style={{ color: '#fff' }}>Retry</Text>
                </TouchableOpacity>
            </View>
        );
    }

    const startItem = payments.length ? (page - 1) * PAGE_SIZE + 1 : 0;
    const endItem = Math.min(page * PAGE_SIZE, paymentTotal);

    return (
        <View style={styles.container}>
            {/* Search Modal */}
            <Modal
                visible={showSearchModal}
                transparent
                animationType="fade"
                onRequestClose={() => setShowSearchModal(false)}
            >
                <View style={styles.modalOverlay}>
                    <View style={styles.modalContent}>
                        <Text style={styles.modalTitle}>Search Payments</Text>
                        <TextInput
                            style={styles.searchInput}
                            placeholder="Enter payment ID, agent..."
                            placeholderTextColor="#999"
                            value={searchInput}
                            onChangeText={setSearchInput}
                            autoFocus
                            returnKeyType="search"
                            onSubmitEditing={handleSearch}
                        />
                        <View style={styles.modalButtons}>
                            <TouchableOpacity
                                style={styles.modalCancelButton}
                                onPress={() => setShowSearchModal(false)}
                            >
                                <Text style={styles.modalCancelText}>Cancel</Text>
                            </TouchableOpacity>
                            <TouchableOpacity
                                style={styles.modalSearchButton}
                                onPress={handleSearch}
                            >
                                <Text style={styles.modalSearchText}>Search</Text>
                            </TouchableOpacity>
                        </View>
                    </View>
                </View>
            </Modal>

            {/* Header Stats & Search */}
            <SafeAreaView edges={['top']} style={{ backgroundColor: isDark ? '#1c1c1e' : '#fff' }}>
                <View style={styles.statsBar}>
                    <Text style={styles.statsText}>
                        {startItem} - {endItem} of {paymentTotal.toLocaleString()}
                    </Text>
                    <TouchableOpacity
                        style={styles.searchButton}
                        onPress={handleOpenSearch}
                        activeOpacity={0.7}
                    >
                        <Ionicons name="search" size={20} color={isDark ? '#fff' : '#000'} />
                    </TouchableOpacity>
                </View>
            </SafeAreaView>

            {/* Active search indicator */}
            {searchKey && (
                <View style={styles.searchIndicator}>
                    <Text style={styles.searchIndicatorText}>
                        Search: "{searchKey}"
                    </Text>
                    <TouchableOpacity onPress={handleClearSearch}>
                        <Text style={styles.clearSearchText}>✕ Clear</Text>
                    </TouchableOpacity>
                </View>
            )}

            {/* Loading Overlay */}
            {isFetching && (
                <View style={styles.fetchingOverlay}>
                    <ActivityIndicator size="small" color="#007AFF" />
                    <Text style={styles.fetchingText}>Loading...</Text>
                </View>
            )}

            <FlatList
                data={payments}
                keyExtractor={(item) => item._id}
                renderItem={renderItem}
                contentContainerStyle={styles.listContent}
                refreshControl={
                    <RefreshControl refreshing={false} onRefresh={() => { setPage(1); refetch(); }} />
                }
                ListEmptyComponent={renderEmpty}
            />

            {/* Pagination Controls */}
            <View style={styles.paginationContainer}>
                <TouchableOpacity
                    style={[styles.pageButton, page === 1 && styles.pageButtonDisabled]}
                    onPress={handlePrevPage}
                    disabled={page === 1 || isFetching}
                    activeOpacity={0.7}
                >
                    <Text style={[styles.pageButtonText, page === 1 && styles.pageButtonTextDisabled]}>
                        ← Prev
                    </Text>
                </TouchableOpacity>

                <View style={styles.pageInfo}>
                    <Text style={styles.pageNumber}>Page {page}</Text>
                    <Text style={styles.pageTotal}>of {pageTotal}</Text>
                </View>

                <TouchableOpacity
                    style={[styles.pageButton, page >= pageTotal && styles.pageButtonDisabled]}
                    onPress={handleNextPage}
                    disabled={page >= pageTotal || isFetching}
                    activeOpacity={0.7}
                >
                    <Text style={[styles.pageButtonText, page >= pageTotal && styles.pageButtonTextDisabled]}>
                        Next →
                    </Text>
                </TouchableOpacity>
            </View>
        </View>
    );
}

const getStyles = (isDark: boolean) => StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: isDark ? '#000' : '#f8f9fa',
    },
    center: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        padding: 20,
    },
    listContent: {
        padding: 12,
        paddingBottom: 12,
    },
    // New Header Styles (replacing old header)
    statsBar: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: 16,
        paddingVertical: 10,
        backgroundColor: isDark ? '#1c1c1e' : '#fff',
        borderBottomWidth: 1,
        borderBottomColor: isDark ? '#38383a' : '#e0e0e0',
    },
    statsText: {
        fontSize: 13,
        color: isDark ? '#999' : '#666',
    },
    searchButton: {
        padding: 4,
    },
    searchIndicator: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: 16,
        paddingVertical: 8,
        backgroundColor: isDark ? '#1c3a5f' : '#e8f4fd',
    },
    searchIndicatorText: {
        fontSize: 13,
        color: '#007AFF',
        flex: 1,
    },
    fetchingOverlay: {
        flexDirection: 'row',
        justifyContent: 'center',
        alignItems: 'center',
        paddingVertical: 8,
        backgroundColor: isDark ? '#1c3a5f' : '#e8f4fd',
        gap: 8,
    },
    fetchingText: {
        fontSize: 13,
        color: '#007AFF',
    },
    clearSearchText: {
        fontSize: 13,
        color: '#FF3B30',
        fontWeight: '600',
    },
    // Card styles matched to shipped.tsx
    card: {
        backgroundColor: isDark ? '#1c1c1e' : '#fff',
        borderRadius: 12,
        marginBottom: 12,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: isDark ? 0.3 : 0.1,
        shadowRadius: 5,
        elevation: 3,
        overflow: 'hidden',
        borderWidth: 1,
        borderColor: isDark ? '#38383a' : '#f0f0f0',
    },
    cardHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: 12,
        paddingBottom: 8,
        borderBottomWidth: 1,
        borderBottomColor: isDark ? '#38383a' : '#f0f0f0',
    },
    paymentId: {
        fontSize: 16,
        fontWeight: '700',
        color: isDark ? '#fff' : '#1a1a1a',
    },
    statusBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: 12,
        gap: 4,
    },
    statusText: {
        fontSize: 12,
        fontWeight: '600',
    },
    paymentForBadge: {
        alignSelf: 'flex-start',
        paddingHorizontal: 6,
        paddingVertical: 2,
        borderRadius: 4,
        marginTop: 4,
    },
    paymentForText: {
        fontSize: 10,
        fontWeight: '600',
    },
    row: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        padding: 12,
        paddingBottom: 0,
    },
    column: {
        justifyContent: 'center',
    },
    amount: {
        fontSize: 19,
        fontWeight: '700',
        color: '#007AFF',
    },
    agent: {
        fontSize: 16,
        color: isDark ? '#999' : '#888',
    },
    subtext: {
        fontSize: 14,
        color: isDark ? '#666' : '#999',
        marginTop: 2,
    },
    footer: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: 12,
        paddingVertical: 8,
        backgroundColor: isDark ? '#2c2c2e' : '#daf9da55',
        marginTop: 12,
    },
    method: {
        fontSize: 14,
        color: isDark ? '#999' : '#888',
    },
    date: {
        fontSize: 12,
        color: isDark ? '#999' : '#888',
    },
    emptyText: {
        fontSize: 14,
        color: isDark ? '#999' : '#666',
    },
    paginationContainer: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: 16,
        paddingVertical: 12,
        backgroundColor: isDark ? '#1c1c1e' : '#fff',
        borderTopWidth: 1,
        borderTopColor: isDark ? '#38383a' : '#e0e0e0',
    },
    pageButton: {
        backgroundColor: '#007AFF',
        paddingHorizontal: 20,
        paddingVertical: 10,
        borderRadius: 8,
        minWidth: 90,
        alignItems: 'center',
    },
    pageButtonDisabled: {
        backgroundColor: isDark ? '#38383a' : '#e0e0e0',
    },
    pageButtonText: {
        color: '#fff',
        fontSize: 14,
        fontWeight: '600',
    },
    pageButtonTextDisabled: {
        color: isDark ? '#666' : '#999',
    },
    pageInfo: {
        alignItems: 'center',
    },
    pageNumber: {
        fontSize: 16,
        fontWeight: '700',
        color: isDark ? '#fff' : '#1a1a1a',
    },
    pageTotal: {
        fontSize: 12,
        color: isDark ? '#999' : '#666',
    },
    modalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0, 0, 0, 0.5)',
        justifyContent: 'center',
        alignItems: 'center',
        padding: 24,
    },
    modalContent: {
        backgroundColor: isDark ? '#2c2c2e' : '#fff',
        borderRadius: 16,
        padding: 24,
        width: '100%',
        maxWidth: 400,
    },
    modalTitle: {
        fontSize: 20,
        fontWeight: '700',
        color: isDark ? '#fff' : '#1a1a1a',
        marginBottom: 16,
        textAlign: 'center',
    },
    searchInput: {
        backgroundColor: isDark ? '#1c1c1e' : '#f5f5f5',
        borderWidth: 1,
        borderColor: isDark ? '#38383a' : '#e0e0e0',
        borderRadius: 10,
        padding: 14,
        fontSize: 16,
        color: isDark ? '#fff' : '#333',
        marginBottom: 20,
    },
    modalButtons: {
        flexDirection: 'row',
        gap: 12,
    },
    modalCancelButton: {
        flex: 1,
        backgroundColor: isDark ? '#38383a' : '#f0f0f0',
        paddingVertical: 14,
        borderRadius: 10,
        alignItems: 'center',
    },
    modalCancelText: {
        color: isDark ? '#999' : '#666',
        fontSize: 16,
        fontWeight: '600',
    },
    modalSearchButton: {
        flex: 1,
        backgroundColor: '#007AFF',
        paddingVertical: 14,
        borderRadius: 10,
        alignItems: 'center',
    },
    modalSearchText: {
        color: '#fff',
        fontSize: 16,
        fontWeight: '600',
    },
});
