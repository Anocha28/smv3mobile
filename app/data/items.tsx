import { useColorScheme } from '@/hooks/use-color-scheme';
import { showErrorToast, showSuccessToast } from '@/lib/toast';
import { CreateItemRequest, Item, useCreateItemMutation, useDeleteItemMutation, useGetItemListQuery, useUpdateItemMutation } from '@/store/api/apiSlice';
import { Ionicons } from '@expo/vector-icons';
import React, { useMemo, useState } from 'react';
import {
    ActivityIndicator,
    Alert,
    FlatList,
    KeyboardAvoidingView,
    Modal,
    Platform,
    RefreshControl,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

const PAGE_LIMIT = 25;

export default function ItemsScreen() {
    const colorScheme = useColorScheme();
    const isDark = colorScheme === 'dark';
    const styles = useMemo(() => getStyles(isDark), [isDark]);

    const [page, setPage] = useState(1);
    const [searchKey, setSearchKey] = useState('');
    const [searchInput, setSearchInput] = useState('');
    const [showSearchModal, setShowSearchModal] = useState(false);
    const [selectedItem, setSelectedItem] = useState<Item | null>(null);
    const [showCreateModal, setShowCreateModal] = useState(false);
    const [createForm, setCreateForm] = useState<CreateItemRequest>({
        brandName: '',
        name: '',
        description: '',
        thaiName: '',
        mmName: '',
        ingredients: '',
        hsCode: '',
        manuName: '',
        manuAddress: '',
        manuCountry: '',
    });
    const [editingId, setEditingId] = useState<string | null>(null);

    const { data, isLoading, isFetching, refetch, error } = useGetItemListQuery({
        page,
        pageLimit: PAGE_LIMIT,
        searchKey: searchKey || '',
    });
    const [createItem, { isLoading: isCreating }] = useCreateItemMutation();
    const [updateItem, { isLoading: isUpdating }] = useUpdateItemMutation();
    const [deleteItem, { isLoading: isDeleting }] = useDeleteItemMutation();

    // Pagination handlers
    const handlePrevPage = () => {
        if (page > 1) setPage(prev => prev - 1);
    };

    const handleNextPage = () => {
        if (data && page < data.pageTotal) setPage(prev => prev + 1);
    };

    // Search handlers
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

    // Format date
    const formatDate = (dateString?: string) => {
        if (!dateString) return '-';
        return new Date(dateString).toLocaleDateString('en-US', {
            month: 'short',
            day: 'numeric',
            year: 'numeric',
        });
    };

    // Create / Edit item handlers
    const updateField = (field: keyof CreateItemRequest, value: string) => {
        setCreateForm(prev => ({ ...prev, [field]: value }));
    };

    const resetCreateForm = () => {
        setCreateForm({
            brandName: '',
            name: '',
            description: '',
            thaiName: '',
            mmName: '',
            ingredients: '',
            hsCode: '',
            manuName: '',
            manuAddress: '',
            manuCountry: '',
        });
        setEditingId(null);
    };

    const handleSaveItem = async () => {
        if (!createForm.name.trim()) {
            showErrorToast('Validation Error', 'Item name is required');
            return;
        }

        try {
            if (editingId) {
                // Update
                await updateItem({ ...createForm, _id: editingId }).unwrap();
                showSuccessToast('Item Updated', `"${createForm.name}" has been updated`);
            } else {
                // Create
                await createItem(createForm).unwrap();
                showSuccessToast('Item Created', `"${createForm.name}" has been added`);
            }
            setShowCreateModal(false);
            resetCreateForm();
            if (!editingId) setPage(1); // Reset page only on create
            refetch();
        } catch (err: any) {
            showErrorToast(editingId ? 'Update Failed' : 'Create Failed', err?.data?.message || 'Something went wrong');
        }
    };

    const handleEditPress = (item: Item) => {
        setCreateForm({
            brandName: item.brandName || '',
            name: item.name || '',
            description: item.description || '',
            thaiName: item.thaiName || '',
            mmName: item.mmName || '',
            ingredients: item.ingredients || '',
            hsCode: item.hsCode || '',
            manuName: item.manuName || '',
            manuAddress: item.manuAddress || '',
            manuCountry: item.manuCountry || '',
        });
        setEditingId(item._id);
        setSelectedItem(null); // Close detail view
        setShowCreateModal(true); // Open edit form
    };

    const handleDeletePress = (item: Item) => {
        Alert.alert(
            'Delete Item',
            `Are you sure you want to delete "${item.name}"? This action cannot be undone.`,
            [
                { text: 'Cancel', style: 'cancel' },
                {
                    text: 'Delete',
                    style: 'destructive',
                    onPress: async () => {
                        try {
                            await deleteItem(item._id).unwrap();
                            showSuccessToast('Item Deleted', `"${item.name}" has been removed`);
                            setSelectedItem(null);
                            refetch();
                        } catch (err: any) {
                            showErrorToast('Delete Failed', err?.data?.message || 'Something went wrong');
                        }
                    },
                },
            ]
        );
    };

    // Render item card
    const renderItem = ({ item }: { item: Item }) => (
        <TouchableOpacity
            style={styles.itemCard}
            onPress={() => setSelectedItem(item)}
            activeOpacity={0.7}
        >
            <View style={styles.cardTop}>
                <View style={styles.cardTitleRow}>
                    <Text style={styles.itemName} numberOfLines={1}>{item.name}</Text>
                    {item.shipCount > 0 && (
                        <View style={styles.shipCountBadge}>
                            <Ionicons name="cube-outline" size={12} color="#007AFF" />
                            <Text style={styles.shipCountText}>{item.shipCount}</Text>
                        </View>
                    )}
                </View>
                {item.brandName ? (
                    <Text style={styles.brandName} numberOfLines={1}>
                        {item.brandName}
                    </Text>
                ) : null}
            </View>

            <View style={styles.cardBody}>
                {item.description ? (
                    <Text style={styles.description} numberOfLines={2}>
                        {item.description}
                    </Text>
                ) : null}
            </View>

            <View style={styles.cardFooter}>
                <View style={styles.manuInfo}>
                    <Ionicons name="business-outline" size={13} color={isDark ? '#888' : '#999'} />
                    <Text style={styles.manuName} numberOfLines={1}>{item.manuName || 'N/A'}</Text>
                </View>
                <Ionicons name="chevron-forward" size={16} color={isDark ? '#555' : '#ccc'} />
            </View>
        </TouchableOpacity>
    );

    // Render empty component
    const renderEmpty = () => (
        <View style={styles.emptyContainer}>
            <Ionicons name="cube-outline" size={48} color={isDark ? '#555' : '#ccc'} />
            <Text style={styles.emptyTitle}>No Items</Text>
            <Text style={styles.emptyText}>There are no items to display.</Text>
        </View>
    );

    // Loading state
    if (isLoading) {
        return (
            <View style={styles.loadingContainer}>
                <ActivityIndicator size="large" color="#007AFF" />
                <Text style={styles.loadingText}>Loading items...</Text>
            </View>
        );
    }

    // Error state
    if (error) {
        return (
            <View style={styles.errorContainer}>
                <Ionicons name="alert-circle-outline" size={48} color="#FF3B30" />
                <Text style={styles.errorTitle}>Error Loading Items</Text>
                <Text style={styles.errorText}>
                    {(error as any)?.data?.message || 'Something went wrong'}
                </Text>
                <TouchableOpacity style={styles.retryButton} onPress={() => refetch()}>
                    <Text style={styles.retryButtonText}>Try Again</Text>
                </TouchableOpacity>
            </View>
        );
    }

    const startItem = data?.itemList?.length ? (page - 1) * PAGE_LIMIT + 1 : 0;
    const endItem = Math.min(page * PAGE_LIMIT, data?.itemTotal || 0);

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
                        <Text style={styles.modalTitle}>Search Items</Text>
                        <TextInput
                            style={styles.searchInput}
                            placeholder="Enter item name, brand, description..."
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

            {/* Item Detail Bottom Sheet Modal */}
            <Modal
                visible={!!selectedItem}
                transparent
                animationType="slide"
                onRequestClose={() => setSelectedItem(null)}
            >
                <View style={styles.bottomSheetOverlay}>
                    <TouchableOpacity
                        style={styles.bottomSheetBackdrop}
                        activeOpacity={1}
                        onPress={() => setSelectedItem(null)}
                    />
                    <View style={styles.bottomSheet}>
                        <View style={styles.bottomSheetHandle} />

                        {/* Header */}
                        <View style={styles.bottomSheetHeader}>
                            <Text style={styles.bottomSheetTitle} numberOfLines={2}>
                                {selectedItem?.name}
                            </Text>
                            <TouchableOpacity onPress={() => setSelectedItem(null)}>
                                <Ionicons name="close-circle" size={28} color={isDark ? '#666' : '#ccc'} />
                            </TouchableOpacity>
                        </View>

                        <ScrollView
                            style={styles.bottomSheetScroll}
                            showsVerticalScrollIndicator={false}
                            bounces={false}
                        >
                            {/* Brand */}
                            {selectedItem?.brandName ? (
                                <View style={styles.detailSection}>
                                    <Text style={styles.detailLabel}>Brand Name</Text>
                                    <Text style={styles.detailValue}>{selectedItem.brandName}</Text>
                                </View>
                            ) : null}

                            {/* Description */}
                            {selectedItem?.description ? (
                                <View style={styles.detailSection}>
                                    <Text style={styles.detailLabel}>Description</Text>
                                    <Text style={styles.detailValue}>{selectedItem.description}</Text>
                                </View>
                            ) : null}

                            {/* Names Row */}
                            <View style={styles.detailRow}>
                                {selectedItem?.thaiName ? (
                                    <View style={styles.detailRowItem}>
                                        <Text style={styles.detailLabel}>Thai Name</Text>
                                        <Text style={styles.detailValue}>{selectedItem.thaiName}</Text>
                                    </View>
                                ) : null}
                                {selectedItem?.mmName ? (
                                    <View style={styles.detailRowItem}>
                                        <Text style={styles.detailLabel}>Myanmar Name</Text>
                                        <Text style={styles.detailValue}>{selectedItem.mmName}</Text>
                                    </View>
                                ) : null}
                            </View>

                            {/* HS Code & Ingredients */}
                            {(selectedItem?.hsCode || selectedItem?.ingredients) ? (
                                <View style={styles.detailRow}>
                                    {selectedItem?.hsCode ? (
                                        <View style={styles.detailRowItem}>
                                            <Text style={styles.detailLabel}>HS Code</Text>
                                            <Text style={styles.detailValueMono}>{selectedItem.hsCode}</Text>
                                        </View>
                                    ) : null}
                                    {selectedItem?.ingredients ? (
                                        <View style={styles.detailRowItem}>
                                            <Text style={styles.detailLabel}>Ingredients</Text>
                                            <Text style={styles.detailValue}>{selectedItem.ingredients}</Text>
                                        </View>
                                    ) : null}
                                </View>
                            ) : null}

                            {/* Metrics */}
                            <View style={styles.metricsRow}>
                                <View style={styles.metricCard}>
                                    <Ionicons name="pricetag-outline" size={18} color="#007AFF" />
                                    <Text style={styles.metricValue}>
                                        {selectedItem?.price?.toFixed(2) || '0.00'}
                                    </Text>
                                    <Text style={styles.metricLabel}>Price</Text>
                                </View>
                                <View style={styles.metricCard}>
                                    <Ionicons name="scale-outline" size={18} color="#34C759" />
                                    <Text style={styles.metricValue}>
                                        {selectedItem?.weight?.toFixed(2) || '0.00'}
                                    </Text>
                                    <Text style={styles.metricLabel}>Weight (kg)</Text>
                                </View>
                                <View style={styles.metricCard}>
                                    <Ionicons name="cube-outline" size={18} color="#FF9500" />
                                    <Text style={styles.metricValue}>
                                        {selectedItem?.shipCount || 0}
                                    </Text>
                                    <Text style={styles.metricLabel}>Shipments</Text>
                                </View>
                            </View>

                            {/* Manufacturer Section */}
                            <View style={styles.manuSection}>
                                <Text style={styles.manuSectionTitle}>Manufacturer</Text>
                                <View style={styles.manuDetailCard}>
                                    {selectedItem?.manuName ? (
                                        <View style={styles.manuDetailRow}>
                                            <Ionicons name="business-outline" size={16} color={isDark ? '#888' : '#666'} />
                                            <Text style={styles.manuDetailText}>{selectedItem.manuName}</Text>
                                        </View>
                                    ) : null}
                                    {selectedItem?.manuAddress ? (
                                        <View style={styles.manuDetailRow}>
                                            <Ionicons name="location-outline" size={16} color={isDark ? '#888' : '#666'} />
                                            <Text style={styles.manuDetailText}>{selectedItem.manuAddress}</Text>
                                        </View>
                                    ) : null}
                                    {selectedItem?.manuCountry ? (
                                        <View style={styles.manuDetailRow}>
                                            <Ionicons name="flag-outline" size={16} color={isDark ? '#888' : '#666'} />
                                            <Text style={styles.manuDetailText}>
                                                {selectedItem.manuCountry}
                                            </Text>
                                        </View>
                                    ) : null}
                                </View>
                            </View>

                            {/* Created At */}
                            <View style={styles.detailSection}>
                                <Text style={styles.detailLabel}>Created</Text>
                                <Text style={styles.detailValueMuted}>
                                    {formatDate(selectedItem?.createdAt)}
                                </Text>
                            </View>

                            <View style={{ height: 24 }} />

                            {/* Action Buttons */}
                            <View style={styles.actionButtonsRow}>
                                <TouchableOpacity
                                    style={styles.editButton}
                                    onPress={() => selectedItem && handleEditPress(selectedItem)}
                                >
                                    <Ionicons name="pencil" size={18} color="#fff" />
                                    <Text style={styles.editButtonText}>Edit</Text>
                                </TouchableOpacity>
                                <TouchableOpacity
                                    style={styles.deleteButton}
                                    onPress={() => selectedItem && handleDeletePress(selectedItem)}
                                >
                                    {isDeleting ? (
                                        <ActivityIndicator size="small" color="#fff" />
                                    ) : (
                                        <>
                                            <Ionicons name="trash" size={18} color="#fff" />
                                            <Text style={styles.deleteButtonText}>Delete</Text>
                                        </>
                                    )}
                                </TouchableOpacity>
                            </View>

                            <View style={{ height: 40 }} />
                        </ScrollView>
                    </View>
                </View>
            </Modal>

            {/* Create Item Modal */}
            <Modal
                visible={showCreateModal}
                animationType="slide"
                presentationStyle="pageSheet"
                onRequestClose={() => setShowCreateModal(false)}
            >
                <SafeAreaView style={styles.createModalContainer}>
                    <KeyboardAvoidingView
                        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
                        style={{ flex: 1 }}
                    >
                        {/* Create Modal Header */}
                        <View style={styles.createModalHeader}>
                            <TouchableOpacity onPress={() => setShowCreateModal(false)}>
                                <Text style={styles.createModalCancelText}>Cancel</Text>
                            </TouchableOpacity>
                            <Text style={styles.createModalTitle}>
                                {editingId ? 'Edit Item' : 'New Item'}
                            </Text>
                            <TouchableOpacity
                                onPress={handleSaveItem}
                                disabled={isCreating || isUpdating}
                            >
                                {isCreating || isUpdating ? (
                                    <ActivityIndicator size="small" color="#007AFF" />
                                ) : (
                                    <Text style={styles.createModalSaveText}>
                                        {editingId ? 'Update' : 'Save'}
                                    </Text>
                                )}
                            </TouchableOpacity>
                        </View>

                        <ScrollView
                            style={styles.createFormScroll}
                            contentContainerStyle={styles.createFormContent}
                            keyboardShouldPersistTaps="handled"
                        >
                            {/* Item Info Section */}
                            <Text style={styles.formSectionTitle}>Item Information</Text>
                            <View style={styles.formCard}>
                                <View style={styles.formField}>
                                    <Text style={styles.formLabel}>Name <Text style={{ color: '#FF3B30' }}>*</Text></Text>
                                    <TextInput
                                        style={styles.formInput}
                                        value={createForm.name}
                                        onChangeText={(v) => updateField('name', v)}
                                        placeholder="Item name (English)"
                                        placeholderTextColor={isDark ? '#555' : '#aaa'}
                                        maxLength={200}
                                    />
                                </View>
                                <View style={styles.formDivider} />
                                <View style={styles.formField}>
                                    <Text style={styles.formLabel}>Brand Name</Text>
                                    <TextInput
                                        style={styles.formInput}
                                        value={createForm.brandName}
                                        onChangeText={(v) => updateField('brandName', v)}
                                        placeholder="Brand name"
                                        placeholderTextColor={isDark ? '#555' : '#aaa'}
                                        maxLength={200}
                                    />
                                </View>
                                <View style={styles.formDivider} />
                                <View style={styles.formField}>
                                    <Text style={styles.formLabel}>Description</Text>
                                    <TextInput
                                        style={[styles.formInput, styles.formInputMultiline]}
                                        value={createForm.description}
                                        onChangeText={(v) => updateField('description', v)}
                                        placeholder="Item description"
                                        placeholderTextColor={isDark ? '#555' : '#aaa'}
                                        maxLength={500}
                                        multiline
                                        numberOfLines={3}
                                    />
                                </View>
                            </View>

                            {/* Names Section */}
                            <Text style={styles.formSectionTitle}>Localized Names</Text>
                            <View style={styles.formCard}>
                                <View style={styles.formField}>
                                    <Text style={styles.formLabel}>Thai Name</Text>
                                    <TextInput
                                        style={styles.formInput}
                                        value={createForm.thaiName}
                                        onChangeText={(v) => updateField('thaiName', v)}
                                        placeholder="ชื่อสินค้า (ภาษาไทย)"
                                        placeholderTextColor={isDark ? '#555' : '#aaa'}
                                        maxLength={200}
                                    />
                                </View>
                                <View style={styles.formDivider} />
                                <View style={styles.formField}>
                                    <Text style={styles.formLabel}>Myanmar Name</Text>
                                    <TextInput
                                        style={styles.formInput}
                                        value={createForm.mmName}
                                        onChangeText={(v) => updateField('mmName', v)}
                                        placeholder="မြန်မာအမည်"
                                        placeholderTextColor={isDark ? '#555' : '#aaa'}
                                        maxLength={200}
                                    />
                                </View>
                            </View>

                            {/* Product Details Section */}
                            <Text style={styles.formSectionTitle}>Product Details</Text>
                            <View style={styles.formCard}>
                                <View style={styles.formField}>
                                    <Text style={styles.formLabel}>HS Code</Text>
                                    <TextInput
                                        style={styles.formInput}
                                        value={createForm.hsCode}
                                        onChangeText={(v) => updateField('hsCode', v)}
                                        placeholder="e.g. 9504.90"
                                        placeholderTextColor={isDark ? '#555' : '#aaa'}
                                        maxLength={20}
                                    />
                                </View>
                                <View style={styles.formDivider} />
                                <View style={styles.formField}>
                                    <Text style={styles.formLabel}>Ingredients</Text>
                                    <TextInput
                                        style={[styles.formInput, styles.formInputMultiline]}
                                        value={createForm.ingredients}
                                        onChangeText={(v) => updateField('ingredients', v)}
                                        placeholder="List of ingredients"
                                        placeholderTextColor={isDark ? '#555' : '#aaa'}
                                        maxLength={500}
                                        multiline
                                        numberOfLines={3}
                                    />
                                </View>
                            </View>

                            {/* Manufacturer Section */}
                            <Text style={styles.formSectionTitle}>Manufacturer</Text>
                            <View style={styles.formCard}>
                                <View style={styles.formField}>
                                    <Text style={styles.formLabel}>Manufacturer Name</Text>
                                    <TextInput
                                        style={styles.formInput}
                                        value={createForm.manuName}
                                        onChangeText={(v) => updateField('manuName', v)}
                                        placeholder="Company name"
                                        placeholderTextColor={isDark ? '#555' : '#aaa'}
                                        maxLength={200}
                                    />
                                </View>
                                <View style={styles.formDivider} />
                                <View style={styles.formField}>
                                    <Text style={styles.formLabel}>Manufacturer Address</Text>
                                    <TextInput
                                        style={[styles.formInput, styles.formInputMultiline]}
                                        value={createForm.manuAddress}
                                        onChangeText={(v) => updateField('manuAddress', v)}
                                        placeholder="Full address"
                                        placeholderTextColor={isDark ? '#555' : '#aaa'}
                                        maxLength={500}
                                        multiline
                                        numberOfLines={3}
                                    />
                                </View>
                                <View style={styles.formDivider} />
                                <View style={styles.formField}>
                                    <Text style={styles.formLabel}>Country Code</Text>
                                    <TextInput
                                        style={styles.formInput}
                                        value={createForm.manuCountry}
                                        onChangeText={(v) => updateField('manuCountry', v.toUpperCase())}
                                        placeholder="e.g. TH, MM, US"
                                        placeholderTextColor={isDark ? '#555' : '#aaa'}
                                        maxLength={3}
                                        autoCapitalize="characters"
                                    />
                                </View>
                            </View>

                            <View style={{ height: 40 }} />
                        </ScrollView>
                    </KeyboardAvoidingView>
                </SafeAreaView>
            </Modal>

            {/* Header with stats and search */}
            <View style={styles.statsBar}>
                <Text style={styles.statsText}>
                    {startItem} - {endItem} of {data?.itemTotal?.toLocaleString() || 0}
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

            {/* Loading overlay when fetching */}
            {isFetching && (
                <View style={styles.fetchingOverlay}>
                    <ActivityIndicator size="small" color="#007AFF" />
                    <Text style={styles.fetchingText}>Loading...</Text>
                </View>
            )}

            {/* Item List */}
            <FlatList
                data={data?.itemList || []}
                renderItem={renderItem}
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

            {/* Floating Add Button */}
            <TouchableOpacity
                style={styles.fab}
                onPress={() => setShowCreateModal(true)}
                activeOpacity={0.8}
            >
                <Ionicons name="add" size={28} color="#fff" />
            </TouchableOpacity>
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
    itemCard: {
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
    cardTop: {
        padding: 14,
        paddingBottom: 8,
    },
    cardTitleRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 8,
    },
    itemName: {
        fontSize: 15,
        fontWeight: '600',
        color: isDark ? '#fff' : '#1a1a1a',
        flex: 1,
    },
    shipCountBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: isDark ? '#1c3a5f' : '#e8f4fd',
        paddingHorizontal: 8,
        paddingVertical: 3,
        borderRadius: 10,
        gap: 3,
    },
    shipCountText: {
        fontSize: 12,
        fontWeight: '600',
        color: '#007AFF',
    },
    brandName: {
        fontSize: 13,
        color: isDark ? '#aaa' : '#888',
        marginTop: 3,
    },
    cardBody: {
        paddingHorizontal: 14,
        paddingBottom: 8,
    },
    description: {
        fontSize: 13,
        color: isDark ? '#999' : '#666',
        lineHeight: 18,
    },
    cardFooter: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 14,
        paddingVertical: 10,
        backgroundColor: isDark ? '#2c2c2e' : '#fafafa',
        borderTopWidth: 1,
        borderTopColor: isDark ? '#38383a' : '#f0f0f0',
    },
    manuInfo: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        flex: 1,
    },
    manuName: {
        fontSize: 12,
        color: isDark ? '#888' : '#999',
        flex: 1,
    },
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
    bottomSheetOverlay: {
        flex: 1,
        justifyContent: 'flex-end',
    },
    bottomSheetBackdrop: {
        flex: 1,
        backgroundColor: 'rgba(0, 0, 0, 0.4)',
    },
    bottomSheet: {
        backgroundColor: isDark ? '#1c1c1e' : '#fff',
        borderTopLeftRadius: 20,
        borderTopRightRadius: 20,
        maxHeight: '80%',
        paddingBottom: 20,
    },
    bottomSheetHandle: {
        width: 36,
        height: 5,
        borderRadius: 3,
        backgroundColor: isDark ? '#555' : '#ddd',
        alignSelf: 'center',
        marginTop: 10,
        marginBottom: 8,
    },
    bottomSheetHeader: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        justifyContent: 'space-between',
        paddingHorizontal: 20,
        paddingVertical: 12,
        borderBottomWidth: 1,
        borderBottomColor: isDark ? '#38383a' : '#f0f0f0',
        gap: 12,
    },
    bottomSheetTitle: {
        fontSize: 18,
        fontWeight: '700',
        color: isDark ? '#fff' : '#1a1a1a',
        flex: 1,
    },
    bottomSheetScroll: {
        paddingHorizontal: 20,
    },
    detailSection: {
        paddingVertical: 12,
        borderBottomWidth: 1,
        borderBottomColor: isDark ? '#2c2c2e' : '#f5f5f5',
    },
    detailLabel: {
        fontSize: 12,
        fontWeight: '600',
        color: isDark ? '#888' : '#999',
        textTransform: 'uppercase',
        letterSpacing: 0.5,
        marginBottom: 4,
    },
    detailValue: {
        fontSize: 15,
        color: isDark ? '#fff' : '#333',
        lineHeight: 21,
    },
    detailValueMono: {
        fontSize: 15,
        color: isDark ? '#fff' : '#333',
        fontFamily: 'monospace',
    },
    detailValueMuted: {
        fontSize: 14,
        color: isDark ? '#888' : '#999',
    },
    detailRow: {
        flexDirection: 'row',
        gap: 16,
        paddingVertical: 12,
        borderBottomWidth: 1,
        borderBottomColor: isDark ? '#2c2c2e' : '#f5f5f5',
    },
    detailRowItem: {
        flex: 1,
    },
    metricsRow: {
        flexDirection: 'row',
        gap: 10,
        paddingVertical: 16,
        borderBottomWidth: 1,
        borderBottomColor: isDark ? '#2c2c2e' : '#f5f5f5',
    },
    metricCard: {
        flex: 1,
        backgroundColor: isDark ? '#2c2c2e' : '#f8f9fa',
        borderRadius: 12,
        padding: 12,
        alignItems: 'center',
        gap: 4,
    },
    metricValue: {
        fontSize: 16,
        fontWeight: '700',
        color: isDark ? '#fff' : '#1a1a1a',
    },
    metricLabel: {
        fontSize: 11,
        color: isDark ? '#888' : '#999',
    },
    manuSection: {
        paddingVertical: 12,
        borderBottomWidth: 1,
        borderBottomColor: isDark ? '#2c2c2e' : '#f5f5f5',
    },
    manuSectionTitle: {
        fontSize: 12,
        fontWeight: '600',
        color: isDark ? '#888' : '#999',
        textTransform: 'uppercase',
        letterSpacing: 0.5,
        marginBottom: 10,
    },
    manuDetailCard: {
        backgroundColor: isDark ? '#2c2c2e' : '#f8f9fa',
        borderRadius: 12,
        padding: 14,
        gap: 10,
    },
    manuDetailRow: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        gap: 10,
    },
    manuDetailText: {
        fontSize: 14,
        color: isDark ? '#ccc' : '#444',
        flex: 1,
        lineHeight: 20,
    },
    fab: {
        position: 'absolute',
        bottom: 100,
        right: 20,
        width: 56,
        height: 56,
        borderRadius: 28,
        backgroundColor: '#007AFF',
        justifyContent: 'center',
        alignItems: 'center',
        shadowColor: '#007AFF',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 8,
        elevation: 6,
    },
    createModalContainer: {
        flex: 1,
        backgroundColor: isDark ? '#000' : '#f2f2f7',
    },
    createModalHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: 16,
        paddingVertical: 14,
        backgroundColor: isDark ? '#1c1c1e' : '#fff',
        borderBottomWidth: 1,
        borderBottomColor: isDark ? '#38383a' : '#e0e0e0',
    },
    createModalCancelText: {
        fontSize: 16,
        color: '#FF3B30',
    },
    createModalTitle: {
        fontSize: 17,
        fontWeight: '600',
        color: isDark ? '#fff' : '#1a1a1a',
    },
    createModalSaveText: {
        fontSize: 17,
        fontWeight: '600',
        color: '#007AFF',
    },
    createFormScroll: {
        flex: 1,
    },
    createFormContent: {
        padding: 16,
    },
    actionButtonsRow: {
        flexDirection: 'row',
        gap: 12,
        marginBottom: 16,
    },
    editButton: {
        flex: 1,
        backgroundColor: '#007AFF',
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 12,
        borderRadius: 10,
        gap: 8,
    },
    editButtonText: {
        color: '#fff',
        fontWeight: '600',
        fontSize: 16,
    },
    deleteButton: {
        flex: 1,
        backgroundColor: '#FF3B30',
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 12,
        borderRadius: 10,
        gap: 8,
    },
    deleteButtonText: {
        color: '#fff',
        fontWeight: '600',
        fontSize: 16,
    },
    formSectionTitle: {
        fontSize: 14,
        fontWeight: '600',
        color: '#999',
        marginBottom: 8,
        marginLeft: 4,
        textTransform: 'uppercase',
        letterSpacing: 0.5,
        marginTop: 16,
    },
    formCard: {
        backgroundColor: isDark ? '#1c1c1e' : '#fff',
        borderRadius: 12,
        overflow: 'hidden',
    },
    formField: {
        paddingHorizontal: 16,
        paddingVertical: 10,
    },
    formLabel: {
        fontSize: 13,
        fontWeight: '500',
        color: isDark ? '#999' : '#666',
        marginBottom: 6,
    },
    formInput: {
        fontSize: 16,
        color: isDark ? '#fff' : '#1a1a1a',
        padding: 0,
    },
    formInputMultiline: {
        minHeight: 60,
        textAlignVertical: 'top',
    },
    formDivider: {
        height: 1,
        backgroundColor: isDark ? '#38383a' : '#f0f0f0',
        marginLeft: 16,
    },
});
