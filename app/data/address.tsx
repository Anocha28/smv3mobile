import { useColorScheme } from '@/hooks/use-color-scheme';
import { Address, useDeleteAddressMutation, useGetAddressListQuery } from '@/store/api/apiSlice';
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
import Toast from 'react-native-toast-message';

export default function AddressScreen() {
    const router = useRouter();
    const colorScheme = useColorScheme();
    const isDark = colorScheme === 'dark';
    const styles = useMemo(() => getStyles(isDark), [isDark]);

    const [page, setPage] = useState(1);
    const [searchKey, setSearchKey] = useState('');
    const [searchInput, setSearchInput] = useState('');
    const [showSearchModal, setShowSearchModal] = useState(false);

    // Filters
    const [typeCode, setTypeCode] = useState<'Receiver' | 'Shipper' | ''>('');
    const [shipCode, setShipCode] = useState<'International' | 'Domestic' | ''>('');

    const { data, isLoading, isFetching, refetch, error } = useGetAddressListQuery({
        pageNum: page,
        pageLimit: 20,
        searchKey: searchKey || undefined,
        typeCode: typeCode || undefined,
        shipCode: shipCode || undefined,
    });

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

    const toggleTypeCode = () => {
        setPage(1);
        if (typeCode === '') setTypeCode('Receiver');
        else if (typeCode === 'Receiver') setTypeCode('Shipper');
        else setTypeCode('');
    };

    const toggleShipCode = () => {
        setPage(1);
        if (shipCode === '') setShipCode('International');
        else if (shipCode === 'International') setShipCode('Domestic');
        else setShipCode('');
    };

    // Delete Logic
    const [deleteAddress, { isLoading: isDeleting }] = useDeleteAddressMutation();
    const [selectedAddress, setSelectedAddress] = useState<Address | null>(null);
    const [showDeleteModal, setShowDeleteModal] = useState(false);

    const confirmDelete = (address: Address) => {
        setSelectedAddress(address);
        setShowDeleteModal(true);
    };

    const handleDelete = async () => {
        if (!selectedAddress) return;
        try {
            await deleteAddress(selectedAddress._id).unwrap();
            Toast.show({
                type: 'success',
                text1: 'Deleted',
                text2: 'Address has been deleted successfully.',
            });
            setShowDeleteModal(false);
            setSelectedAddress(null);
        } catch (error: any) {
            Toast.show({
                type: 'error',
                text1: 'Error',
                text2: error?.data?.message || 'Failed to delete address',
            });
        }
    };

    const renderAddressItem = ({ item }: { item: Address }) => (
        <View style={styles.card}>
            <View style={styles.cardHeader}>
                <View style={styles.nameContainer}>
                    <Text style={styles.name}>{item.name}</Text>
                    <Text style={styles.company}>{item.company}</Text>
                </View>
                <TouchableOpacity
                    style={styles.deleteButton}
                    onPress={() => confirmDelete(item)}
                >
                    <Ionicons name="trash-outline" size={20} color="#FF3B30" />
                </TouchableOpacity>
            </View>

            <View style={styles.cardBody}>
                <View style={styles.addressContainer}>
                    <Ionicons name="location-outline" size={16} color={isDark ? '#ccc' : '#666'} style={{ marginTop: 2, marginRight: 4 }} />
                    <View style={styles.addressLines}>
                        {item.address ? <Text style={styles.addressText}>{item.address}</Text> : null}
                        {item.address2 ? <Text style={styles.addressText}>{item.address2}</Text> : null}
                        {item.address3 ? <Text style={styles.addressText}>{item.address3}</Text> : null}
                        <Text style={styles.addressText}>{item.city}{item.stateProvince ? `, ${item.stateProvince}` : ''}</Text>
                        <Text style={styles.addressText}>{item.country} {item.postalcode}</Text>
                    </View>
                </View>

                {/* <View style={styles.locationContainer}>
                    <Text style={styles.cityText}>
                        {item.city}{item.stateProvince ? `, ${item.stateProvince}` : ''}
                    </Text>
                </View> */}

                {/* <View style={styles.countryContainer}>
                    <View style={styles.countryBadge}>
                        <Text style={styles.countryText}>{item.country}</Text>
                        <Text style={styles.countryCodeText}>{item.countrycode}</Text>
                    </View>
                    {item.postalcode && (
                        <Text style={styles.postalCode}>{item.postalcode}</Text>
                    )}
                </View> */}
            </View>

            <View style={styles.cardFooter}>
                <View style={styles.shipInfo}>
                    <View style={[
                        styles.shipBadge,
                        { backgroundColor: item.shipCode === 'International' ? '#5856D6' : '#007AFF' }
                    ]}>
                        <Text style={styles.shipText}>{item.shipCode === 'International' ? 'INT' : 'DOM'}</Text>
                    </View>
                    <Text style={styles.phoneText}>{item.phonecode} {item.phone}</Text>
                </View>
                <View style={[
                    styles.typeBadge,
                    { backgroundColor: item.typeCode === 'Shipper' ? '#FF9500' : '#34C759' }
                ]}>
                    <Text style={styles.typeText}>{item.typeCode}</Text>
                </View>
                {/* {item.shipCount > 0 && (
                    <View style={styles.countBadge}>
                        <Ionicons name="cube-outline" size={12} color="#007AFF" />
                        <Text style={styles.countText}>{item.shipCount}</Text>
                    </View>
                )} */}
            </View>
        </View>
    );

    const renderEmpty = () => (
        <View style={styles.emptyContainer}>
            <Ionicons name="book-outline" size={48} color={isDark ? '#555' : '#ccc'} />
            <Text style={styles.emptyTitle}>No Addresses</Text>
            <Text style={styles.emptyText}>There are no addresses to display.</Text>
        </View>
    );

    if (isLoading) {
        return (
            <View style={styles.loadingContainer}>
                <ActivityIndicator size="large" color="#007AFF" />
                <Text style={styles.loadingText}>Loading addresses...</Text>
            </View>
        );
    }

    if (error) {
        return (
            <View style={styles.errorContainer}>
                <Ionicons name="alert-circle-outline" size={48} color="#FF3B30" />
                <Text style={styles.errorTitle}>Error Loading Addresses</Text>
                <Text style={styles.errorText}>
                    {(error as any)?.data?.message || 'Something went wrong'}
                </Text>
                <TouchableOpacity style={styles.retryButton} onPress={() => refetch()}>
                    <Text style={styles.retryButtonText}>Try Again</Text>
                </TouchableOpacity>
            </View>
        );
    }

    const startItem = data?.addressList?.length ? (page - 1) * 20 + 1 : 0;
    const endItem = Math.min(page * 20, data?.addressTotal || 0);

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
                        <Text style={styles.modalTitle}>Search Addresses</Text>
                        <TextInput
                            style={styles.searchInput}
                            placeholder="Enter name, company, city..."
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

            {/* Delete Confirmation Modal */}
            <Modal
                visible={showDeleteModal}
                transparent
                animationType="fade"
                onRequestClose={() => setShowDeleteModal(false)}
            >
                <View style={styles.modalOverlay}>
                    <View style={styles.modalContent}>
                        <Text style={styles.modalTitle}>Delete Address</Text>
                        <Text style={styles.modalText}>
                            Are you sure you want to delete address for "{selectedAddress?.name}"?
                        </Text>
                        <View style={styles.modalButtons}>
                            <TouchableOpacity
                                style={styles.modalCancelButton}
                                onPress={() => setShowDeleteModal(false)}
                            >
                                <Text style={styles.modalCancelText}>Cancel</Text>
                            </TouchableOpacity>
                            <TouchableOpacity
                                style={styles.modalDeleteButton}
                                onPress={handleDelete}
                                disabled={isDeleting}
                            >
                                {isDeleting ? (
                                    <ActivityIndicator color="#fff" size="small" />
                                ) : (
                                    <Text style={styles.modalDeleteText}>Delete</Text>
                                )}
                            </TouchableOpacity>
                        </View>
                    </View>
                </View>
            </Modal>

            {/* Header with stats and search */}
            <View style={styles.statsBar}>
                <Text style={styles.statsText}>
                    {startItem} - {endItem} of {data?.addressTotal?.toLocaleString() || 0}
                </Text>
                <View style={styles.headerButtons}>
                    <TouchableOpacity
                        style={styles.actionButton}
                        onPress={() => router.push('/data/create-address')}
                        activeOpacity={0.7}
                    >
                        <Ionicons name="add-circle-outline" size={22} color="#007AFF" />
                    </TouchableOpacity>
                    <TouchableOpacity
                        style={styles.actionButton}
                        onPress={handleOpenSearch}
                        activeOpacity={0.7}
                    >
                        <Ionicons name="search" size={20} color="#007AFF" />
                    </TouchableOpacity>
                </View>
            </View>

            {/* Filters */}
            <View style={styles.filterContainer}>
                <TouchableOpacity
                    style={[
                        styles.filterButton,
                        typeCode === 'Receiver' && styles.filterButtonActiveReceiver,
                        typeCode === 'Shipper' && styles.filterButtonActiveShipper
                    ]}
                    onPress={toggleTypeCode}
                >
                    <Text style={[
                        styles.filterButtonText,
                        typeCode !== '' && styles.filterButtonTextActive
                    ]}>
                        {typeCode || 'All Types'}
                    </Text>
                </TouchableOpacity>

                <TouchableOpacity
                    style={[
                        styles.filterButton,
                        shipCode !== '' && styles.filterButtonActive
                    ]}
                    onPress={toggleShipCode}
                >
                    <Text style={[
                        styles.filterButtonText,
                        shipCode !== '' && styles.filterButtonTextActive
                    ]}>
                        {shipCode === '' ? 'All Codes' : shipCode}
                    </Text>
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
            {isFetching && !isLoading && (
                <View style={styles.fetchingOverlay}>
                    <ActivityIndicator size="small" color="#007AFF" />
                    <Text style={styles.fetchingText}>Loading...</Text>
                </View>
            )}

            <FlatList
                data={data?.addressList || []}
                renderItem={renderAddressItem}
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
        gap: 8,
    },
    errorTitle: {
        fontSize: 20,
        fontWeight: 'bold',
        color: isDark ? '#fff' : '#333',
        marginTop: 8,
    },
    errorText: {
        fontSize: 16,
        color: isDark ? '#999' : '#666',
        textAlign: 'center',
        marginBottom: 16,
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
        paddingBottom: 24,
    },

    // Filter Styles
    filterContainer: {
        flexDirection: 'row',
        padding: 12,
        gap: 8,
        backgroundColor: isDark ? '#1c1c1e' : '#fff',
        borderBottomWidth: 1,
        borderBottomColor: isDark ? '#2c2c2e' : '#f0f0f0',
    },
    filterButton: {
        flex: 1,
        paddingVertical: 8,
        paddingHorizontal: 12,
        borderRadius: 8,
        backgroundColor: isDark ? '#2c2c2e' : '#f0f0f0',
        alignItems: 'center',
    },
    filterButtonActive: {
        backgroundColor: '#007AFF',
    },
    filterButtonActiveReceiver: {
        backgroundColor: '#34C759',
    },
    filterButtonActiveShipper: {
        backgroundColor: '#FF9500',
    },
    filterButtonText: {
        fontSize: 13,
        fontWeight: '600',
        color: isDark ? '#ccc' : '#666',
    },
    filterButtonTextActive: {
        color: '#fff',
    },

    // Card Styles
    card: {
        backgroundColor: isDark ? '#1c1c1e' : '#fff',
        borderRadius: 12,
        marginBottom: 10,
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
        alignItems: 'flex-start',
        padding: 12,
        borderBottomWidth: 1,
        borderBottomColor: isDark ? '#2c2c2e' : '#f5f5f5',
    },
    nameContainer: {
        flex: 1,
        marginRight: 8,
    },
    name: {
        fontSize: 16,
        fontWeight: 'bold',
        color: isDark ? '#fff' : '#1a1a1a',
    },
    company: {
        fontSize: 13,
        color: isDark ? '#999' : '#666',
        marginTop: 2,
    },
    typeBadge: {
        paddingHorizontal: 8,
        paddingVertical: 2,
        borderRadius: 4,
    },
    typeText: {
        fontSize: 11,
        fontWeight: '700',
        color: '#fff',
        textTransform: 'uppercase',
    },
    cardBody: {
        padding: 12,
        gap: 8,
    },
    addressContainer: {
        flexDirection: 'row',
        gap: 0,
    },
    addressLines: {
        flex: 1,
        gap: 2,
    },
    addressText: {
        fontSize: 14,
        color: isDark ? '#ccc' : '#333',
        lineHeight: 20,
    },
    locationContainer: {
        marginTop: 8,
    },
    cityText: {
        fontSize: 14,
        color: isDark ? '#bbb' : '#444',
        fontWeight: '500',
        marginBottom: 4,
    },
    countryContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginTop: 4,
    },
    countryBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: isDark ? '#333' : '#e0e0e0',
        paddingHorizontal: 6,
        paddingVertical: 2,
        borderRadius: 4,
        gap: 4,
        alignSelf: 'flex-start',
    },
    countryText: {
        fontSize: 12,
        color: isDark ? '#fff' : '#333',
        fontWeight: '600',
    },
    countryCodeText: {
        fontSize: 11,
        color: isDark ? '#999' : '#666',
        fontWeight: '600',
    },
    postalCode: {
        fontSize: 13,
        color: isDark ? '#999' : '#888',
        fontFamily: 'monospace',
    },
    cardFooter: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: 12,
        paddingVertical: 10,
        backgroundColor: isDark ? '#2c2c2e' : '#fafafa',
    },
    shipInfo: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
    },
    shipBadge: {
        paddingHorizontal: 6,
        paddingVertical: 2,
        borderRadius: 4,
    },
    shipText: {
        fontSize: 10,
        fontWeight: '700',
        color: '#fff',
    },
    phoneText: {
        fontSize: 13,
        color: isDark ? '#999' : '#666',
    },
    countBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: isDark ? '#1c3a5f' : '#e8f4fd',
        paddingHorizontal: 8,
        paddingVertical: 2,
        borderRadius: 8,
        gap: 4,
    },
    countText: {
        fontSize: 12,
        fontWeight: '600',
        color: '#007AFF',
    },

    // Empty State
    emptyContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        paddingVertical: 60,
        gap: 8,
    },
    emptyTitle: {
        fontSize: 18,
        fontWeight: '600',
        color: isDark ? '#fff' : '#333',
    },
    emptyText: {
        fontSize: 14,
        color: isDark ? '#999' : '#666',
    },

    // Modal Styles
    modalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.5)',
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
        fontSize: 16,
        fontWeight: '600',
        color: isDark ? '#999' : '#666',
    },
    modalSearchButton: {
        flex: 1,
        backgroundColor: '#007AFF',
        paddingVertical: 14,
        borderRadius: 10,
        alignItems: 'center',
    },
    modalSearchText: {
        fontSize: 16,
        fontWeight: '600',
        color: '#fff',
    },
    headerButtons: {
        flexDirection: 'row',
        gap: 8,
    },
    actionButton: {
        padding: 8,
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

    // Pagination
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
    deleteButton: {
        padding: 4,
    },
    modalText: {
        fontSize: 16,
        color: isDark ? '#ccc' : '#666',
        textAlign: 'center',
        marginBottom: 24,
    },
    modalDeleteButton: {
        flex: 1,
        backgroundColor: '#FF3B30',
        paddingVertical: 14,
        borderRadius: 10,
        alignItems: 'center',
    },
    modalDeleteText: {
        fontSize: 16,
        fontWeight: '600',
        color: '#fff',
    },
});
