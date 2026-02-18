import ImageViewer, { ImageItem } from '@/components/image-viewer';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { Draft, DraftImage, useDeleteDraftMutation, useGetDraftListQuery } from '@/store/api/apiSlice';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useMemo, useState } from 'react';
import {
    ActivityIndicator,
    Alert,
    FlatList,
    Image,
    Modal,
    RefreshControl,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import {
    DEFAULT_DRAFT_LIST_TYPE,
    DEFAULT_DRAFT_LOCATION,
    DRAFT_LIST_TYPE_OPTIONS,
    DraftListType
} from '@/constants/draft';
import { useRole } from '@/hooks/use-role';

export default function DraftScreen() {
    const router = useRouter();
    const colorScheme = useColorScheme();
    const isDark = colorScheme === 'dark';
    const styles = useMemo(() => getStyles(isDark), [isDark]);
    const { isAgent } = useRole();
    const [page, setPage] = useState(1);
    const [searchKey, setSearchKey] = useState('');
    const [searchInput, setSearchInput] = useState('');
    const [showSearchModal, setShowSearchModal] = useState(false);
    const [listType, setListType] = useState<DraftListType>(DEFAULT_DRAFT_LIST_TYPE);
    const [location, setLocation] = useState(DEFAULT_DRAFT_LOCATION);
    const [showLocationModal, setShowLocationModal] = useState(false);

    // Image Viewer State
    const [showImageViewer, setShowImageViewer] = useState(false);
    const [selectedImages, setSelectedImages] = useState<ImageItem[]>([]);

    const { data, isLoading, isFetching, refetch, error } = useGetDraftListQuery({
        page,
        searchKey: searchKey || undefined,
        listType,
        draftLocation: location,
    });

    const [deleteDraft] = useDeleteDraftMutation();

    const handleListTypeChange = (type: DraftListType) => {
        setListType(type);
        setPage(1);
    };

    const handleLocationSelect = (loc: string) => {
        setLocation(loc);
        setShowLocationModal(false);
        setPage(1);
    };

    const handleOpenImageViewer = (images: DraftImage[]) => {
        setSelectedImages(images);
        setShowImageViewer(true);
    };

    const handleDraftPress = (draft: Draft) => {
        // Deprecated: No detail page for drafts
    };

    const handleEditDraft = (draft: Draft) => {
        console.log('Edit option pressed for:', draft.code);
    };

    const handleDeleteDraft = (draft: Draft) => {
        Alert.alert(
            "Delete Draft",
            `Are you sure you want to delete draft ${draft.code}?`,
            [
                { text: "Cancel", style: "cancel" },
                {
                    text: "Delete",
                    style: "destructive",
                    onPress: async () => {
                        try {
                            await deleteDraft(draft.code).unwrap();
                        } catch (err) {
                            Alert.alert('Error', 'Failed to delete draft. Please try again.');
                            console.error('Delete draft error:', err);
                        }
                    }
                }
            ]
        );
    };

    const handleShipmentLink = (draft: Draft) => {
        if (draft.shipmentCode) {
            router.push({
                pathname: '/shipment-detail',
                params: {
                    id: draft.shipmentCode, // Draft might not have the shipment Mongo ID
                    shipmentId: draft.shipmentCode
                },
            });
        }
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

    const formatTime = (dateString?: string) => {
        if (!dateString) return '';
        return new Date(dateString).toLocaleTimeString('en-US', {
            hour: '2-digit',
            minute: '2-digit',
        });
    };

    const renderDraftItem = ({ item }: { item: Draft }) => (
        <View style={styles.draftCard}>
            <View style={styles.cardHeader}>
                <View style={styles.codeContainer}>
                    <Text style={styles.draftCode}>{item.code}</Text>
                    {item.shipmentCode && (
                        <TouchableOpacity
                            style={styles.shipmentBadge}
                            onPress={() => handleShipmentLink(item)}
                            activeOpacity={0.7}
                        >
                            <Text style={styles.shipmentBadgeText}>#{item.shipmentCode}</Text>
                            <Ionicons name="chevron-forward" size={12} color="#fff" />
                        </TouchableOpacity>
                    )}
                </View>
                <View style={styles.locationBadge}>
                    <Text style={styles.locationText}>{item.location}</Text>
                </View>
            </View>

            <View style={styles.cardBody}>
                {/* Image Preview */}
                {item.imageList && item.imageList.length > 0 ? (
                    <View style={styles.imagePreviewContainer}>
                        <View style={styles.imageGrid}>
                            {/* Album Thumbnail - Open Large View */}
                            <TouchableOpacity
                                style={styles.albumThumbnail}
                                onPress={() => handleOpenImageViewer(item.imageList)}
                                activeOpacity={0.7}
                            >
                                <Ionicons name="images-outline" size={24} color={isDark ? "#fff" : "#666"} />
                            </TouchableOpacity>

                            {/* Existing Thumbnails */}
                            {item.imageList.slice(0, 3).map((img, index) => (
                                <View key={img.id} style={styles.thumbnailContainer}>
                                    <Image
                                        source={{ uri: img.image }}
                                        style={styles.thumbnail}
                                        resizeMode="cover"
                                    />
                                </View>
                            ))}
                            {item.imageList.length > 3 && (
                                <View style={styles.moreImagesContainer}>
                                    <Text style={styles.moreImagesText}>
                                        +{item.imageList.length - 3}
                                    </Text>
                                </View>
                            )}
                        </View>
                        <Text style={styles.imageCount}>
                            {item.imageList.length} image{item.imageList.length !== 1 ? 's' : ''}
                        </Text>
                    </View>
                ) : (
                    <View style={styles.noImageContainer}>
                        <Text style={styles.noImageText}>No images</Text>
                    </View>
                )}

                {/* Note */}
                {item.note ? (
                    <View style={styles.noteContainer}>
                        <Text style={styles.noteLabel}>Note:</Text>
                        <Text style={styles.noteText} numberOfLines={2}>
                            {item.note}
                        </Text>
                    </View>
                ) : null}
            </View>

            <View style={styles.cardMeta}>
                <Text style={styles.createdByText}>
                    Created by {item.createdBy}
                </Text>
                <Text style={styles.dateText}>
                    {formatDate(item.createdAt)} {formatTime(item.createdAt)}
                </Text>
            </View>
            <View style={styles.cardFooter}>
                <TouchableOpacity
                    style={styles.actionButton}
                    onPress={() => handleEditDraft(item)}
                >
                    <Ionicons name="create-outline" size={20} color="#007AFF" />
                    <Text style={styles.actionText}>Edit</Text>
                </TouchableOpacity>
                <View style={styles.footerSeparator} />
                <TouchableOpacity
                    style={styles.actionButton}
                    onPress={() => handleDeleteDraft(item)}
                >
                    <Ionicons name="trash-outline" size={20} color="#FF3B30" />
                    <Text style={[styles.actionText, { color: '#FF3B30' }]}>Delete</Text>
                </TouchableOpacity>
            </View>
        </View>
    );

    const renderEmpty = () => (
        <View style={styles.emptyContainer}>
            <Text style={styles.emptyTitle}>No Drafts</Text>
            <Text style={styles.emptyText}>There are no draft shipments to display.</Text>
        </View>
    );

    if (isLoading) {
        return (
            <View style={styles.loadingContainer}>
                <ActivityIndicator size="large" color="#007AFF" />
                <Text style={styles.loadingText}>Loading drafts...</Text>
            </View>
        );
    }

    if (error) {
        return (
            <View style={styles.errorContainer}>
                <Text style={styles.errorTitle}>Error Loading Drafts</Text>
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
            {/* Image Viewer */}
            <ImageViewer
                visible={showImageViewer}
                images={selectedImages}
                onClose={() => setShowImageViewer(false)}
            />

            {/* Search Modal */}
            <Modal
                visible={showSearchModal}
                transparent
                animationType="fade"
                onRequestClose={() => setShowSearchModal(false)}
            >
                <View style={styles.modalOverlay}>
                    <View style={styles.modalContent}>
                        <Text style={styles.modalTitle}>Search Drafts</Text>
                        <TextInput
                            style={styles.searchInput}
                            placeholder="Enter draft code, note..."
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

            {/* Location Selection Modal */}
            <Modal
                visible={showLocationModal}
                transparent
                animationType="slide"
                onRequestClose={() => setShowLocationModal(false)}
            >
                <TouchableOpacity
                    style={styles.modalOverlay}
                    activeOpacity={1}
                    onPress={() => setShowLocationModal(false)}
                >
                    <TouchableOpacity
                        activeOpacity={1}
                        style={styles.bottomSheetContent}
                    >
                        <View style={styles.bottomSheetHeader}>
                            <Text style={styles.bottomSheetTitle}>Select Location</Text>
                            <TouchableOpacity onPress={() => setShowLocationModal(false)}>
                                <Text style={styles.closeButtonText}>Done</Text>
                            </TouchableOpacity>
                        </View>
                        <FlatList
                            data={data?.countsByLocation || []}
                            keyExtractor={(item) => item.location}
                            renderItem={({ item }) => (
                                <TouchableOpacity
                                    style={[
                                        styles.locationOption,
                                        location === item.location && styles.locationOptionSelected
                                    ]}
                                    onPress={() => handleLocationSelect(item.location)}
                                >
                                    <Text style={[
                                        styles.locationOptionText,
                                        location === item.location && styles.locationOptionTextSelected
                                    ]}>
                                        {item.location}
                                    </Text>
                                    <View style={styles.locationCountBadge}>
                                        <Text style={styles.locationCountText}>{item.totalDraft}</Text>
                                    </View>
                                </TouchableOpacity>
                            )}
                            ItemSeparatorComponent={() => <View style={styles.separator} />}
                        />
                    </TouchableOpacity>
                </TouchableOpacity>
            </Modal>

            {/* Filter Bar */}
            <View style={styles.filterBar}>
                {/* List Type Segmented Control */}
                <View style={styles.segmentedControl}>
                    {DRAFT_LIST_TYPE_OPTIONS.map((option) => (
                        <TouchableOpacity
                            key={option.value}
                            style={[
                                styles.segment,
                                listType === option.value && styles.segmentActive
                            ]}
                            onPress={() => handleListTypeChange(option.value)}
                        >
                            <Text style={[
                                styles.segmentText,
                                listType === option.value && styles.segmentTextActive
                            ]}>
                                {option.label}
                            </Text>
                        </TouchableOpacity>
                    ))}
                </View>

                {/* Location Filter */}
                {!isAgent && (
                    <TouchableOpacity
                        style={styles.locationFilterButton}
                        onPress={() => setShowLocationModal(true)}
                    >
                        <Text style={styles.locationFilterLabel}>Location</Text>
                        <View style={styles.locationFilterValueContainer}>
                            <Text style={styles.locationFilterValue} numberOfLines={1}>
                                {location}
                            </Text>
                            <Text style={styles.dropdownIcon}>▼</Text>
                        </View>
                    </TouchableOpacity>
                )}
            </View>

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
                renderItem={renderDraftItem}
                keyExtractor={(item) => item._id}
                contentContainerStyle={styles.listContent}
                refreshControl={
                    <RefreshControl
                        refreshing={isFetching}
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
    draftCard: {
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
    codeContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
    },
    draftCode: {
        fontSize: 16,
        fontWeight: '700',
        color: isDark ? '#fff' : '#1a1a1a',
    },
    shipmentBadge: {
        backgroundColor: '#34C759',
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: 4,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 2,
    },
    shipmentBadgeText: {
        fontSize: 11,
        fontWeight: '600',
        color: '#fff',
    },
    locationBadge: {
        backgroundColor: isDark ? '#38383a' : '#f0f0f0',
        paddingHorizontal: 10,
        paddingVertical: 4,
        borderRadius: 6,
    },
    locationText: {
        fontSize: 12,
        fontWeight: '500',
        color: isDark ? '#999' : '#666',
    },
    cardBody: {
        padding: 12,
    },
    imagePreviewContainer: {
        marginBottom: 8,
    },
    imageGrid: {
        flexDirection: 'row',
        gap: 8,
        marginBottom: 4,
    },
    albumThumbnail: {
        width: 60,
        height: 60,
        borderRadius: 8,
        backgroundColor: isDark ? '#38383a' : '#e0e0e0',
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 1,
        borderColor: isDark ? '#555' : '#ccc',
    },
    thumbnailContainer: {
        width: 60,
        height: 60,
        borderRadius: 8,
        overflow: 'hidden',
        backgroundColor: isDark ? '#2c2c2e' : '#f0f0f0',
    },
    thumbnail: {
        width: '100%',
        height: '100%',
    },
    moreImagesContainer: {
        width: 60,
        height: 60,
        borderRadius: 8,
        backgroundColor: isDark ? '#38383a' : '#e0e0e0',
        justifyContent: 'center',
        alignItems: 'center',
    },
    moreImagesText: {
        fontSize: 14,
        fontWeight: '600',
        color: isDark ? '#999' : '#666',
    },
    imageCount: {
        fontSize: 12,
        color: isDark ? '#666' : '#999',
    },
    noImageContainer: {
        paddingVertical: 16,
        alignItems: 'center',
        backgroundColor: isDark ? '#2c2c2e' : '#f8f8f8',
        borderRadius: 8,
    },
    noImageText: {
        fontSize: 14,
        color: isDark ? '#666' : '#999',
    },
    noteContainer: {
        marginTop: 8,
        padding: 8,
        backgroundColor: isDark ? '#2c2c2e' : '#f8f8f8',
        borderRadius: 6,
    },
    noteLabel: {
        fontSize: 11,
        fontWeight: '600',
        color: isDark ? '#666' : '#999',
        marginBottom: 2,
    },
    noteText: {
        fontSize: 13,
        color: isDark ? '#ccc' : '#555',
        lineHeight: 18,
    },
    cardMeta: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        paddingHorizontal: 12,
        paddingVertical: 8,
        backgroundColor: isDark ? '#2c2c2e' : '#fafafa',
    },
    createdByText: {
        fontSize: 12,
        color: isDark ? '#999' : '#888',
    },
    dateText: {
        fontSize: 12,
        color: isDark ? '#999' : '#888',
    },
    cardFooter: {
        flexDirection: 'row',
        borderTopWidth: 1,
        borderTopColor: isDark ? '#38383a' : '#f0f0f0',
        height: 48,
    },
    actionButton: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
    },
    actionText: {
        fontSize: 14,
        fontWeight: '600',
        color: '#007AFF',
    },
    footerSeparator: {
        width: 1,
        backgroundColor: isDark ? '#38383a' : '#f0f0f0',
        marginVertical: 8,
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
    // Filter Bar Styles
    filterBar: {
        padding: 12,
        backgroundColor: isDark ? '#1c1c1e' : '#fff',
        borderBottomWidth: 1,
        borderBottomColor: isDark ? '#38383a' : '#eaeaea',
        gap: 12,
    },
    segmentedControl: {
        flexDirection: 'row',
        backgroundColor: isDark ? '#2c2c2e' : '#f0f0f0',
        borderRadius: 8,
        padding: 2,
    },
    segment: {
        flex: 1,
        paddingVertical: 8,
        alignItems: 'center',
        justifyContent: 'center',
        borderRadius: 6,
    },
    segmentActive: {
        backgroundColor: isDark ? '#636366' : '#fff',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.1,
        shadowRadius: 1,
        elevation: 1,
    },
    segmentText: {
        fontSize: 13,
        fontWeight: '500',
        color: isDark ? '#999' : '#666',
    },
    segmentTextActive: {
        color: isDark ? '#fff' : '#000',
        fontWeight: '600',
    },
    locationFilterButton: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        backgroundColor: isDark ? '#2c2c2e' : '#f0f0f0',
        paddingHorizontal: 12,
        paddingVertical: 10,
        borderRadius: 8,
    },
    locationFilterLabel: {
        fontSize: 14,
        color: isDark ? '#999' : '#666',
        fontWeight: '500',
    },
    locationFilterValueContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
    },
    locationFilterValue: {
        fontSize: 14,
        color: isDark ? '#fff' : '#007AFF',
        fontWeight: '600',
        maxWidth: 150,
    },
    dropdownIcon: {
        fontSize: 10,
        color: isDark ? '#999' : '#666',
    },
    // Bottom Sheet Styles
    bottomSheetContent: {
        backgroundColor: isDark ? '#1c1c1e' : '#fff',
        width: '100%',
        maxHeight: '80%',
        borderTopLeftRadius: 16,
        borderTopRightRadius: 16,
        paddingBottom: 40,
        marginTop: 'auto', // Pushes to bottom
    },
    bottomSheetHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: 16,
        borderBottomWidth: 1,
        borderBottomColor: isDark ? '#38383a' : '#eaeaea',
    },
    bottomSheetTitle: {
        fontSize: 18,
        fontWeight: '700',
        color: isDark ? '#fff' : '#000',
    },
    closeButtonText: {
        fontSize: 16,
        color: '#007AFF',
        fontWeight: '600',
    },
    locationOption: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: 16,
    },
    locationOptionSelected: {
        backgroundColor: isDark ? '#2c2c2e' : '#f0f5ff',
    },
    locationOptionText: {
        fontSize: 16,
        color: isDark ? '#fff' : '#333',
    },
    locationOptionTextSelected: {
        color: '#007AFF',
        fontWeight: '600',
    },
    locationCountBadge: {
        backgroundColor: isDark ? '#38383a' : '#eaeaea',
        paddingHorizontal: 8,
        paddingVertical: 2,
        borderRadius: 12,
    },
    locationCountText: {
        fontSize: 12,
        color: isDark ? '#999' : '#666',
        fontWeight: '600',
    },
    separator: {
        height: 1,
        backgroundColor: isDark ? '#38383a' : '#f0f0f0',
        marginLeft: 16,
    },
});

