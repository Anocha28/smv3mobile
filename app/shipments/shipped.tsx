import { useColorScheme } from '@/hooks/use-color-scheme';
import { getCourierColor, ShipmentDetail, useGetShipmentListQuery } from '@/store/api/apiSlice';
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

export default function ShippedScreen() {
    const router = useRouter();
    const colorScheme = useColorScheme();
    const isDark = colorScheme === 'dark';
    const styles = useMemo(() => getStyles(isDark), [isDark]);

    const [page, setPage] = useState(1);
    const [searchKey, setSearchKey] = useState('');
    const [searchInput, setSearchInput] = useState('');
    const [showSearchModal, setShowSearchModal] = useState(false);

    const { data, isLoading, isFetching, refetch, error } = useGetShipmentListQuery({
        page,
        searchKey: searchKey || undefined
    });

    const handleShipmentPress = (shipment: ShipmentDetail) => {
        router.push({
            pathname: '/shipment-detail',
            params: { id: shipment._id, shipmentId: shipment.shipmentId },
        });
    };

    const handlePrevPage = () => {
        if (page > 1) {
            setPage(prev => prev - 1);
        }
    };

    const handleNextPage = () => {
        if (data && page < data.pageTotal) {
            setPage(prev => prev + 1);
        }
    };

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

    const formatDate = (dateString?: string) => {
        if (!dateString) return '-';
        return new Date(dateString).toLocaleDateString('en-US', {
            month: 'short',
            day: 'numeric',
            year: 'numeric',
        });
    };

    const formatCurrency = (amount: number) => {
        return new Intl.NumberFormat('en-US', {
            style: 'decimal',
            minimumFractionDigits: 0,
            maximumFractionDigits: 0,
        }).format(amount);
    };

    const getPaymentStatus = (flag: string): { label: string; color: string } => {
        if (flag === 'ok') {
            return { label: 'PAID', color: '#34C759' };
        } else if (flag === '') {
            return { label: 'UNPAID', color: '#8E8E93' };
        } else {
            return { label: flag.toUpperCase(), color: '#FF3B30' };
        }
    };


    const renderShipmentItem = ({ item }: { item: ShipmentDetail }) => (
        <TouchableOpacity
            style={styles.shipmentCard}
            onPress={() => handleShipmentPress(item)}
            activeOpacity={0.7}
        >
            <View style={styles.cardHeader}>
                <View style={styles.shipmentIdContainer}>
                    <Text style={styles.shipmentId}>{item.shipmentId}</Text>
                    <View style={[
                        styles.courierBadge,
                        { backgroundColor: getCourierColor(item.courier).background }
                    ]}>
                        <Text style={[
                            styles.courierText,
                            { color: getCourierColor(item.courier).text }
                        ]}>{item.courier}</Text>
                    </View>
                    {/* VB Badge - Fish Product BKK */}
                    {item.charges.some(c => c.name === 'Fish Product BKK') && (
                        <View style={[styles.courierBadge, { backgroundColor: '#4DFFBE' }]}>
                            <Text style={[styles.courierText, { color: '#1a1a1a' }]}>VB</Text>
                        </View>
                    )}
                    {/* VS Badge - Fish Product SXD */}
                    {item.charges.some(c => c.name === 'Fish Product SXD') && (
                        <View style={[styles.courierBadge, { backgroundColor: '#FF2DD1' }]}>
                            <Text style={[styles.courierText, { color: '#fff' }]}>VS</Text>
                        </View>
                    )}
                    {/* R Badge - Return data exists */}
                    {!item.returnDataIsEmpty && (
                        <View style={[styles.courierBadge, { backgroundColor: '#FF3B30' }]}>
                            <Text style={[styles.courierText, { color: '#fff' }]}>R</Text>
                        </View>
                    )}
                </View>
                <Text style={styles.tracking}>{item.tracking || 'No tracking'}</Text>
            </View>

            <View style={styles.cardBody}>
                <View style={styles.receiverInfo}>
                    <Text style={styles.receiverName} numberOfLines={1}>
                        {item.receiverDetail?.name}
                    </Text>
                    <Text style={styles.receiverLocation} numberOfLines={1}>
                        {item.receiverDetail?.city}, {item.receiverDetail?.stateProvince} - {item.receiverDetail?.countrycode}
                    </Text>
                </View>

                <View style={styles.cardFooter}>
                    <View style={styles.infoItem}>
                        <Text style={styles.infoLabel}>Boxes</Text>
                        <Text style={styles.infoValue}>{item.totalBoxQty}</Text>
                    </View>
                    <View style={styles.infoItem}>
                        <Text style={styles.infoLabel}>Weight</Text>
                        <Text style={styles.infoValue}>{item.weightData.boxTotalWeight} kg</Text>
                    </View>
                    <View style={styles.infoItem}>
                        <Text style={styles.infoLabel}>Amount</Text>
                        <Text style={styles.infoValueHighlight}>฿{formatCurrency(item.totalAmount)}</Text>
                    </View>
                    <View style={styles.infoItem}>
                        <Text style={styles.infoLabel}>Status</Text>
                        <Text style={[
                            styles.paymentStatus,
                            { color: getPaymentStatus(item.payment.flag).color }
                        ]}>
                            {getPaymentStatus(item.payment.flag).label}
                        </Text>
                    </View>
                </View>
            </View>

            <View style={styles.cardMeta}>
                <Text style={styles.agentText}>{item.agent?.code}</Text>
                <Text style={styles.dateText}>
                    {formatDate(item.shipmentTimeline.shipped?.date || item.shipmentTimeline.saved?.date)}
                </Text>
            </View>
        </TouchableOpacity>
    );

    const renderEmpty = () => (
        <View style={styles.emptyContainer}>
            <Text style={styles.emptyTitle}>No Shipments</Text>
            <Text style={styles.emptyText}>There are no shipments to display.</Text>
        </View>
    );

    if (isLoading) {
        return (
            <View style={styles.loadingContainer}>
                <ActivityIndicator size="large" color="#007AFF" />
                <Text style={styles.loadingText}>Loading shipments...</Text>
            </View>
        );
    }

    if (error) {
        return (
            <View style={styles.errorContainer}>
                <Text style={styles.errorTitle}>Error Loading Shipments</Text>
                <Text style={styles.errorText}>
                    {(error as any)?.data?.message || 'Something went wrong'}
                </Text>
                <TouchableOpacity style={styles.retryButton} onPress={() => refetch()}>
                    <Text style={styles.retryButtonText}>Try Again</Text>
                </TouchableOpacity>
            </View>
        );
    }

    const startItem = data?.shipmentList?.length ? (page - 1) * 50 + 1 : 0;
    const endItem = Math.min(page * 50, data?.shipmentTotal || 0);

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
                        <Text style={styles.modalTitle}>Search Shipments</Text>
                        <TextInput
                            style={styles.searchInput}
                            placeholder="Enter shipment ID, tracking, name..."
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

            {/* Header with stats and search */}
            <View style={styles.statsBar}>
                <Text style={styles.statsText}>
                    {startItem} - {endItem} of {data?.shipmentTotal?.toLocaleString() || 0}
                </Text>
                <TouchableOpacity
                    style={styles.searchButton}
                    onPress={handleOpenSearch}
                    activeOpacity={0.7}
                >
                    <Text style={styles.searchIcon}>🔍</Text>
                </TouchableOpacity>
            </View>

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

            {/* Loading overlay when changing pages */}
            {isFetching && (
                <View style={styles.fetchingOverlay}>
                    <ActivityIndicator size="small" color="#007AFF" />
                    <Text style={styles.fetchingText}>Loading...</Text>
                </View>
            )}

            <FlatList
                data={data?.shipmentList || []}
                renderItem={renderShipmentItem}
                keyExtractor={(item) => item._id}
                contentContainerStyle={styles.listContent}
                refreshControl={
                    <RefreshControl
                        refreshing={false}
                        onRefresh={() => refetch()}
                        colors={['#007AFF']}
                        tintColor="#007AFF"
                    />
                }
                ListEmptyComponent={renderEmpty}
                showsVerticalScrollIndicator={false}
            />

            {/* Pagination Controls */}
            <SafeAreaView edges={['bottom']} style={styles.paginationContainer}>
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
                    <Text style={styles.pageTotal}>of {data?.pageTotal || 1}</Text>
                </View>

                <TouchableOpacity
                    style={[styles.pageButton, page >= (data?.pageTotal || 1) && styles.pageButtonDisabled]}
                    onPress={handleNextPage}
                    disabled={page >= (data?.pageTotal || 1) || isFetching}
                    activeOpacity={0.7}
                >
                    <Text style={[styles.pageButtonText, page >= (data?.pageTotal || 1) && styles.pageButtonTextDisabled]}>
                        Next →
                    </Text>
                </TouchableOpacity>
            </SafeAreaView>
        </View>
    );
}

const getStyles = (isDark: boolean) => StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: isDark ? '#000' : '#f5f5f5',
    },
    loadingContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: isDark ? '#000' : '#f5f5f5',
    },
    loadingText: {
        marginTop: 12,
        fontSize: 16,
        color: isDark ? '#999' : '#666',
    },
    errorContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: isDark ? '#000' : '#f5f5f5',
        padding: 24,
    },
    errorTitle: {
        fontSize: 20,
        fontWeight: 'bold',
        color: isDark ? '#fff' : '#333',
        marginBottom: 8,
    },
    errorText: {
        fontSize: 16,
        color: isDark ? '#999' : '#666',
        textAlign: 'center',
        marginBottom: 24,
    },
    retryButton: {
        backgroundColor: '#007AFF',
        paddingHorizontal: 24,
        paddingVertical: 12,
        borderRadius: 8,
    },
    retryButtonText: {
        color: '#fff',
        fontSize: 16,
        fontWeight: '600',
    },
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
    listContent: {
        padding: 12,
        paddingBottom: 12,
    },
    shipmentCard: {
        backgroundColor: isDark ? '#1c1c1e' : '#fff',
        borderRadius: 12,
        marginBottom: 12,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: isDark ? 0.3 : 0.08,
        shadowRadius: 4,
        elevation: 2,
        overflow: 'hidden',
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
    shipmentIdContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
    },
    shipmentId: {
        fontSize: 16,
        fontWeight: '700',
        color: isDark ? '#fff' : '#1a1a1a',
    },
    courierBadge: {
        paddingHorizontal: 8,
        paddingVertical: 2,
        borderRadius: 4,
    },
    courierText: {
        fontSize: 11,
        fontWeight: '600',
    },
    tracking: {
        fontSize: 13,
        color: isDark ? '#999' : '#666',
        fontFamily: 'monospace',
    },
    cardBody: {
        padding: 12,
    },
    receiverInfo: {
        marginBottom: 12,
    },
    receiverName: {
        fontSize: 15,
        fontWeight: '600',
        color: isDark ? '#fff' : '#333',
        marginBottom: 2,
    },
    receiverLocation: {
        fontSize: 13,
        color: isDark ? '#999' : '#666',
    },
    cardFooter: {
        flexDirection: 'row',
        justifyContent: 'space-between',
    },
    infoItem: {
        alignItems: 'center',
    },
    infoLabel: {
        fontSize: 11,
        color: isDark ? '#666' : '#999',
        marginBottom: 2,
    },
    infoValue: {
        fontSize: 14,
        fontWeight: '600',
        color: isDark ? '#fff' : '#333',
    },
    infoValueHighlight: {
        fontSize: 14,
        fontWeight: '700',
        color: '#007AFF',
    },
    paymentStatus: {
        fontSize: 12,
        fontWeight: '700',
    },
    cardMeta: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        paddingHorizontal: 12,
        paddingVertical: 8,
        backgroundColor: isDark ? '#2c2c2e' : '#fafafa',
    },
    agentText: {
        fontSize: 12,
        color: isDark ? '#999' : '#888',
    },
    dateText: {
        fontSize: 12,
        color: isDark ? '#999' : '#888',
    },
    emptyContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        paddingVertical: 60,
    },
    emptyTitle: {
        fontSize: 18,
        fontWeight: '600',
        color: isDark ? '#fff' : '#333',
        marginBottom: 8,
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
    searchButton: {
        padding: 4,
    },
    searchIcon: {
        fontSize: 20,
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
    clearSearchText: {
        fontSize: 13,
        color: '#FF3B30',
        fontWeight: '600',
    },
});
