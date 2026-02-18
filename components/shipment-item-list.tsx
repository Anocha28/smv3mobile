import { useColorScheme } from '@/hooks/use-color-scheme';
import { showErrorToast, showSuccessToast } from '@/lib/toast';
import {
    CreateItemRequest,
    Item,
    useCreateItemMutation,
    useLazyGetItemListQuery,
    useLazyGetPreviousItemsQuery,
    useUpdateItemMutation,
} from '@/store/api/itemApi';
import { ShipmentItem } from '@/store/api/shipmentApi';
import { Ionicons } from '@expo/vector-icons';
import React, { useMemo, useState } from 'react';
import {
    ActivityIndicator,
    Modal,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from 'react-native';

// ─── Props ───────────────────────────────────────────────────────
interface ShipmentItemListProps {
    items: ShipmentItem[];
    onChange: (items: ShipmentItem[]) => void;
    agentId?: string;
    currency?: string;
}

// ─── Helpers ─────────────────────────────────────────────────────
const PAGE_LIMIT = 15;

const deriveRemark = (item: { mmName?: string; brandName?: string }): string => {
    if (item.mmName && item.mmName !== '') return item.mmName;
    if (item.brandName && item.brandName !== '') return item.brandName;
    return '';
};

const emptyCreateForm: CreateItemRequest = {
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
};

// ─── Component ───────────────────────────────────────────────────
export default function ShipmentItemList({ items, onChange, agentId, currency = 'USD' }: ShipmentItemListProps) {
    const colorScheme = useColorScheme();
    const isDark = colorScheme === 'dark';
    const styles = useMemo(() => getStyles(isDark), [isDark]);

    // API hooks
    const [triggerSearch, { data: searchData, isFetching: searchFetching }] = useLazyGetItemListQuery();
    const [triggerPrev, { data: prevData, isFetching: prevFetching }] = useLazyGetPreviousItemsQuery();
    const [createItem, { isLoading: isCreating }] = useCreateItemMutation();
    const [updateItemApi, { isLoading: isUpdating }] = useUpdateItemMutation();

    // ── Modal / View state ──
    const [showSearchModal, setShowSearchModal] = useState(false);
    const [showPrevModal, setShowPrevModal] = useState(false);
    const [searchKey, setSearchKey] = useState('');
    const [searchPage, setSearchPage] = useState(1);
    const [prevSearchKey, setPrevSearchKey] = useState('');
    const [prevPage, setPrevPage] = useState(1);

    // ── Form state ──
    const [showForm, setShowForm] = useState(false);
    const [editingIndex, setEditingIndex] = useState<number | null>(null);
    const [showDetailForm, setShowDetailForm] = useState(false);
    const [isAddNew, setIsAddNew] = useState(false);

    // Shipment-specific fields
    const [formQty, setFormQty] = useState('');
    const [formWeight, setFormWeight] = useState('');
    const [formPrice, setFormPrice] = useState('');
    const [formRemark, setFormRemark] = useState('');

    // Source item (from search/previous selection)
    const [sourceItem, setSourceItem] = useState<Partial<ShipmentItem> | null>(null);

    // Detail form fields (for Add New or Update Item Detail)
    const [detailForm, setDetailForm] = useState<CreateItemRequest>(emptyCreateForm);

    // ── Summary ──
    const totalItems = items.length;
    const totalQty = items.reduce((s, i) => s + i.qty, 0);
    const totalWeight = items.reduce((s, i) => s + i.weight, 0);
    const totalValue = items.reduce((s, i) => s + i.qty * i.price, 0);

    // ── Reset helpers ──
    const resetForm = () => {
        setShowForm(false);
        setShowDetailForm(false);
        setEditingIndex(null);
        setIsAddNew(false);
        setFormQty('');
        setFormWeight('');
        setFormPrice('');
        setFormRemark('');
        setSourceItem(null);
        setDetailForm(emptyCreateForm);
    };

    // ── Open Search Modal ──
    const handleOpenSearch = () => {
        setSearchKey('');
        setSearchPage(1);
        triggerSearch({ page: 1, pageLimit: PAGE_LIMIT, searchKey: '' });
        setShowSearchModal(true);
    };

    const handleSearchSubmit = () => {
        setSearchPage(1);
        triggerSearch({ page: 1, pageLimit: PAGE_LIMIT, searchKey: searchKey.trim() });
    };

    const handleSearchPageChange = (newPage: number) => {
        setSearchPage(newPage);
        triggerSearch({ page: newPage, pageLimit: PAGE_LIMIT, searchKey: searchKey.trim() });
    };

    // ── Open Previous Modal ──
    const handleOpenPrevious = () => {
        if (!agentId) {
            showErrorToast('No Agent', 'Please select an agent first');
            return;
        }
        setPrevSearchKey('');
        setPrevPage(1);
        triggerPrev({ agentId, pageNum: 1, pageLimit: PAGE_LIMIT, searchKey: '' });
        setShowPrevModal(true);
    };

    const handlePrevSearchSubmit = () => {
        if (!agentId) return;
        setPrevPage(1);
        triggerPrev({ agentId, pageNum: 1, pageLimit: PAGE_LIMIT, searchKey: prevSearchKey.trim() });
    };

    const handlePrevPageChange = (newPage: number) => {
        if (!agentId) return;
        setPrevPage(newPage);
        triggerPrev({ agentId, pageNum: newPage, pageLimit: PAGE_LIMIT, searchKey: prevSearchKey.trim() });
    };

    // ── Select an item (from search or previous) → open shipment form ──
    const handleSelectItem = (item: Item) => {
        setSourceItem({
            _id: item._id,
            brandName: item.brandName || '',
            name: item.name || '',
            description: item.description || '',
            hsCode: item.hsCode || '',
            manuAddress: item.manuAddress || '',
            manuCountry: item.manuCountry || '',
            manuName: item.manuName || '',
            thaiName: item.thaiName || '',
            mmName: item.mmName || '',
        });
        setFormQty('1');
        setFormWeight(item.weight?.toString() || '0');
        setFormPrice(item.price?.toString() || '0');
        setFormRemark(deriveRemark(item));
        setIsAddNew(false);
        setShowForm(true);
        setShowSearchModal(false);
        setShowPrevModal(false);
    };

    // ── Add New ──
    const handleAddNew = () => {
        setSourceItem(null);
        setDetailForm(emptyCreateForm);
        setFormQty('1');
        setFormWeight('0');
        setFormPrice('0');
        setFormRemark('');
        setIsAddNew(true);
        setShowDetailForm(true);
        setShowForm(true);
    };

    // ── Add to list ──
    const handleAddItem = async () => {
        const qty = parseFloat(formQty) || 0;
        const weight = parseFloat(formWeight) || 0;
        const price = parseFloat(formPrice) || 0;

        if (isAddNew) {
            if (!detailForm.name.trim()) {
                showErrorToast('Validation', 'Item name is required');
                return;
            }
            try {
                const created = await createItem(detailForm).unwrap();
                const newItem: ShipmentItem = {
                    _id: created._id,
                    brandName: created.brandName || '',
                    name: created.name || '',
                    description: created.description || '',
                    hsCode: created.hsCode || '',
                    manuAddress: created.manuAddress || '',
                    manuCountry: created.manuCountry || '',
                    manuName: created.manuName || '',
                    thaiName: created.thaiName || '',
                    mmName: created.mmName || '',
                    qty,
                    weight,
                    price,
                    remark: formRemark,
                };
                onChange([...items, newItem]);
                showSuccessToast('Item Added', `"${created.name}" created and added`);
                resetForm();
            } catch (err: any) {
                showErrorToast('Create Failed', err?.data?.message || 'Something went wrong');
            }
            return;
        }

        if (!sourceItem?._id) return;
        const newItem: ShipmentItem = {
            _id: sourceItem._id,
            brandName: sourceItem.brandName || '',
            name: sourceItem.name || '',
            description: sourceItem.description || '',
            hsCode: sourceItem.hsCode || '',
            manuAddress: sourceItem.manuAddress || '',
            manuCountry: sourceItem.manuCountry || '',
            manuName: sourceItem.manuName || '',
            thaiName: sourceItem.thaiName || '',
            mmName: sourceItem.mmName || '',
            qty,
            weight,
            price,
            remark: formRemark,
        };
        onChange([...items, newItem]);
        resetForm();
    };

    // ── Edit item (shipment values) ──
    const handleEditItem = (index: number) => {
        const item = items[index];
        setEditingIndex(index);
        setSourceItem(item);
        setFormQty(item.qty.toString());
        setFormWeight(item.weight.toString());
        setFormPrice(item.price.toString());
        setFormRemark(item.remark);
        setIsAddNew(false);
        setShowDetailForm(false);
        setShowForm(true);
    };

    // ── Update shipment values ──
    const handleUpdateShipmentValues = () => {
        if (editingIndex === null) return;
        const qty = parseFloat(formQty) || 0;
        const weight = parseFloat(formWeight) || 0;
        const price = parseFloat(formPrice) || 0;

        const updated = items.map((item, idx) => {
            if (idx !== editingIndex) return item;
            return { ...item, qty, weight, price, remark: formRemark };
        });
        onChange(updated);
        resetForm();
    };

    // ── Open detail form for editing item details ──
    const handleOpenDetailEdit = () => {
        if (editingIndex === null) return;
        const item = items[editingIndex];
        setDetailForm({
            brandName: item.brandName || '',
            name: item.name || '',
            description: item.description || '',
            thaiName: item.thaiName || '',
            mmName: item.mmName || '',
            ingredients: '',
            hsCode: item.hsCode || '',
            manuName: item.manuName || '',
            manuAddress: item.manuAddress || '',
            manuCountry: item.manuCountry || '',
        });
        setShowDetailForm(true);
    };

    // ── Update item detail (API call) ──
    const handleUpdateItemDetail = async () => {
        if (editingIndex === null) return;
        const item = items[editingIndex];
        try {
            const result = await updateItemApi({ ...detailForm, _id: item._id }).unwrap();
            const updated = items.map((it, idx) => {
                if (idx !== editingIndex) return it;
                return {
                    ...it,
                    brandName: result.brandName || '',
                    name: result.name || '',
                    description: result.description || '',
                    hsCode: result.hsCode || '',
                    manuAddress: result.manuAddress || '',
                    manuCountry: result.manuCountry || '',
                    manuName: result.manuName || '',
                    thaiName: result.thaiName || '',
                    mmName: result.mmName || '',
                };
            });
            onChange(updated);
            showSuccessToast('Updated', `"${result.name}" details updated`);
            resetForm();
        } catch (err: any) {
            showErrorToast('Update Failed', err?.data?.message || 'Something went wrong');
        }
    };

    // ── Remove item ──
    const handleRemoveItem = (index: number) => {
        onChange(items.filter((_, idx) => idx !== index));
    };

    const updateDetailField = (field: keyof CreateItemRequest, value: string) => {
        setDetailForm(prev => ({ ...prev, [field]: value }));
    };

    // ── Pagination renderer ──
    const renderPagination = (
        currentPage: number,
        pageTotal: number,
        onPageChange: (p: number) => void,
        loading: boolean,
    ) => (
        <View style={styles.paginationRow}>
            <TouchableOpacity
                disabled={currentPage <= 1 || loading}
                onPress={() => onPageChange(currentPage - 1)}
                style={[styles.pageBtn, currentPage <= 1 && styles.pageBtnDisabled]}
            >
                <Text style={[styles.pageBtnText, currentPage <= 1 && styles.pageBtnTextDisabled]}>← Prev</Text>
            </TouchableOpacity>
            <Text style={styles.pageInfo}>
                {currentPage} / {pageTotal || 1}
            </Text>
            <TouchableOpacity
                disabled={currentPage >= pageTotal || loading}
                onPress={() => onPageChange(currentPage + 1)}
                style={[styles.pageBtn, currentPage >= pageTotal && styles.pageBtnDisabled]}
            >
                <Text style={[styles.pageBtnText, currentPage >= pageTotal && styles.pageBtnTextDisabled]}>Next →</Text>
            </TouchableOpacity>
        </View>
    );

    // ── Item list renderer (for modals) ──
    const renderItemList = (itemList: Item[], loading: boolean) => {
        if (loading) {
            return <ActivityIndicator style={{ marginTop: 20 }} color="#007AFF" />;
        }
        if (!itemList.length) {
            return <Text style={styles.emptyText}>No items found</Text>;
        }
        return itemList.map((item) => (
            <TouchableOpacity
                key={item._id}
                style={styles.searchResultItem}
                onPress={() => handleSelectItem(item)}
            >
                <Text style={styles.searchItemName} numberOfLines={1}>{item.name}</Text>
                <Text style={styles.searchItemSub} numberOfLines={1}>
                    {item.brandName ? `${item.brandName} · ` : ''}{item.description || 'No description'}
                </Text>
                {item.mmName ? (
                    <Text style={styles.searchItemSub} numberOfLines={1}>MM: {item.mmName}</Text>
                ) : null}
                <Text style={styles.searchItemSub} numberOfLines={1}>
                    {item.manuName}
                </Text>
                <Text style={styles.searchItemSub} numberOfLines={1}>
                    {item.manuAddress}
                </Text>
                {item.hsCode ? (
                    <Text style={styles.searchItemSubhsCode} numberOfLines={1}>
                        {item.hsCode}
                    </Text>
                ) : null}
            </TouchableOpacity>
        ));
    };

    // ── Detail form renderer ──
    const renderDetailForm = () => (
        <View style={styles.detailSection}>
            <Text style={styles.detailSectionTitle}>Item Details</Text>
            {([
                ['name', 'Name *', 'Item name'],
                ['brandName', 'Brand Name', 'Brand'],
                ['description', 'Description', 'Description'],
                ['thaiName', 'Thai Name', 'ชื่อไทย'],
                ['mmName', 'Myanmar Name', 'မြန်မာအမည်'],
                ['hsCode', 'HS Code', 'e.g. 9504.90'],
                ['manuName', 'Manufacturer', 'Company name'],
                ['manuAddress', 'Manu. Address', 'Address'],
                ['manuCountry', 'Manu. Country', 'e.g. TH'],
            ] as [keyof CreateItemRequest, string, string][]).map(([key, label, placeholder]) => (
                <View key={key} style={styles.detailFieldRow}>
                    <Text style={styles.formLabel}>{label}</Text>
                    <TextInput
                        style={styles.formInput}
                        value={detailForm[key]}
                        onChangeText={(v) => updateDetailField(key, key === 'manuCountry' ? v.toUpperCase() : v)}
                        placeholder={placeholder}
                        placeholderTextColor={isDark ? '#555' : '#aaa'}
                    />
                </View>
            ))}
        </View>
    );

    // ═══════════════════════ RENDER ═══════════════════════
    return (
        <View style={styles.container}>
            {/* Header */}
            <View style={styles.header}>
                <Text style={styles.headerTitle}>Item List</Text>
            </View>

            {/* Summary */}
            {items.length > 0 && (
                <View style={styles.summaryRow}>
                    <View style={styles.summaryItem}>
                        <Text style={styles.summaryValue}>{totalItems}</Text>
                        <Text style={styles.summaryLabel}>Items</Text>
                    </View>
                    <View style={styles.summaryItem}>
                        <Text style={styles.summaryValue}>{totalQty}</Text>
                        <Text style={styles.summaryLabel}>Qty</Text>
                    </View>
                    <View style={styles.summaryItem}>
                        <Text style={styles.summaryValue}>{totalWeight.toFixed(1)}</Text>
                        <Text style={styles.summaryLabel}>kg</Text>
                    </View>
                    <View style={styles.summaryItem}>
                        <Text style={styles.summaryValue}>{totalValue.toFixed(2)}</Text>
                        <Text style={styles.summaryLabel}>Value ({currency})</Text>
                    </View>
                </View>
            )}

            {/* Item cards */}
            {items.length === 0 && !showForm && (
                <Text style={styles.emptyText}>No items</Text>
            )}

            {items.map((item, index) => (
                <View key={`${item._id}-${index}`} style={styles.itemCard}>
                    <View style={styles.itemCardHeader}>
                        <Text style={styles.itemCardTitle} numberOfLines={1}>
                            #{index + 1} — {item.name}
                        </Text>
                        <View style={styles.itemCardActions}>
                            <TouchableOpacity onPress={() => handleEditItem(index)} style={styles.iconBtn}>
                                <Ionicons name="pencil" size={16} color="#007AFF" />
                            </TouchableOpacity>
                            <TouchableOpacity onPress={() => handleRemoveItem(index)} style={styles.iconBtn}>
                                <Ionicons name="trash" size={16} color="#FF3B30" />
                            </TouchableOpacity>
                        </View>
                    </View>
                    {item.brandName ? (
                        <Text style={styles.itemBrand} numberOfLines={1}>{item.brandName}</Text>
                    ) : null}
                    {item.hsCode ? (
                        <Text style={styles.searchItemSubhsCode} numberOfLines={1}>
                            {item.hsCode}
                        </Text>
                    ) : null}
                    <View style={styles.itemCardBody}>
                        <Text style={styles.itemMetric}>{item.qty} pcs</Text>
                        <Text style={styles.itemMetric}>{item.weight} kg</Text>
                        <Text style={styles.itemMetric}>{item.price}</Text>
                    </View>
                    <View style={styles.itemCardFooter}>
                        <Text style={styles.itemTotal}>
                            Total: {(item.qty * item.price).toFixed(2)}
                        </Text>
                        {item.remark ? (
                            <Text style={styles.itemRemark} numberOfLines={1}>
                                {item.remark}
                            </Text>
                        ) : null}
                    </View>
                </View>
            ))}

            {/* ── Shipment Values Form ── */}
            {showForm && (
                <View style={styles.formCard}>
                    <Text style={styles.formTitle}>
                        {editingIndex !== null
                            ? `Edit #${editingIndex + 1}`
                            : isAddNew
                                ? 'New Item'
                                : `Add — ${sourceItem?.name || ''}`}
                    </Text>

                    {/* Detail fields for Add New or Update Item Detail */}
                    {showDetailForm && renderDetailForm()}

                    {/* Shipment-specific fields */}
                    <View style={styles.formRow}>
                        <View style={styles.formField}>
                            <Text style={styles.formLabel}>Qty</Text>
                            <TextInput
                                style={styles.formInput}
                                value={formQty}
                                onChangeText={setFormQty}
                                keyboardType="decimal-pad"
                                placeholder="0"
                                placeholderTextColor={isDark ? '#555' : '#aaa'}
                            />
                        </View>
                        <View style={styles.formField}>
                            <Text style={styles.formLabel}>Weight (kg)</Text>
                            <TextInput
                                style={styles.formInput}
                                value={formWeight}
                                onChangeText={setFormWeight}
                                keyboardType="decimal-pad"
                                placeholder="0"
                                placeholderTextColor={isDark ? '#555' : '#aaa'}
                            />
                        </View>
                        <View style={styles.formField}>
                            <Text style={styles.formLabel}>Unit Price</Text>
                            <TextInput
                                style={styles.formInput}
                                value={formPrice}
                                onChangeText={setFormPrice}
                                keyboardType="decimal-pad"
                                placeholder="0"
                                placeholderTextColor={isDark ? '#555' : '#aaa'}
                            />
                        </View>
                    </View>
                    <View style={styles.formField}>
                        <Text style={styles.formLabel}>Remark</Text>
                        <TextInput
                            style={styles.formInput}
                            value={formRemark}
                            onChangeText={setFormRemark}
                            placeholder="Remark"
                            placeholderTextColor={isDark ? '#555' : '#aaa'}
                        />
                    </View>

                    {/* Action buttons */}
                    <View style={styles.formButtonRow}>
                        <TouchableOpacity style={styles.cancelBtn} onPress={resetForm}>
                            <Text style={styles.cancelBtnText}>Cancel</Text>
                        </TouchableOpacity>

                        {editingIndex !== null ? (
                            <>
                                {!showDetailForm && (
                                    <TouchableOpacity
                                        style={styles.detailEditBtn}
                                        onPress={handleOpenDetailEdit}
                                    >
                                        <Text style={styles.detailEditBtnText}>Item Detail</Text>
                                    </TouchableOpacity>
                                )}
                                <TouchableOpacity
                                    style={styles.addItemBtn}
                                    onPress={showDetailForm ? handleUpdateItemDetail : handleUpdateShipmentValues}
                                    disabled={isUpdating}
                                >
                                    {isUpdating ? (
                                        <ActivityIndicator size="small" color="#fff" />
                                    ) : (
                                        <Text style={styles.addItemBtnText}>
                                            {showDetailForm ? 'Update Detail' : 'Update'}
                                        </Text>
                                    )}
                                </TouchableOpacity>
                            </>
                        ) : (
                            <TouchableOpacity
                                style={styles.addItemBtn}
                                onPress={handleAddItem}
                                disabled={isCreating}
                            >
                                {isCreating ? (
                                    <ActivityIndicator size="small" color="#fff" />
                                ) : (
                                    <Text style={styles.addItemBtnText}>Add</Text>
                                )}
                            </TouchableOpacity>
                        )}
                    </View>
                </View>
            )}

            {/* ── Add buttons ── */}
            {!showForm && (
                <View style={styles.addButtonRow}>
                    <TouchableOpacity style={styles.addOption} onPress={handleOpenPrevious}>
                        <Ionicons name="time-outline" size={18} color="#007AFF" />
                        <Text style={styles.addOptionText}>Previous</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={styles.addOption} onPress={handleAddNew}>
                        <Ionicons name="add-circle-outline" size={18} color="#007AFF" />
                        <Text style={styles.addOptionText}>Add New</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={styles.addOption} onPress={handleOpenSearch}>
                        <Ionicons name="search-outline" size={18} color="#007AFF" />
                        <Text style={styles.addOptionText}>Search</Text>
                    </TouchableOpacity>
                </View>
            )}

            {/* ═══ Search Modal ═══ */}
            <Modal
                visible={showSearchModal}
                transparent
                animationType="slide"
                onRequestClose={() => setShowSearchModal(false)}
            >
                <View style={styles.modalOverlay}>
                    <View style={styles.modalContent}>
                        <View style={styles.modalHeader}>
                            <Text style={styles.modalTitle}>Search Items</Text>
                            <TouchableOpacity onPress={() => setShowSearchModal(false)}>
                                <Text style={styles.modalClose}>Close</Text>
                            </TouchableOpacity>
                        </View>

                        <View style={styles.modalSearchRow}>
                            <TextInput
                                style={styles.modalSearchInput}
                                value={searchKey}
                                onChangeText={setSearchKey}
                                placeholder="Search..."
                                placeholderTextColor={isDark ? '#555' : '#aaa'}
                                returnKeyType="search"
                                onSubmitEditing={handleSearchSubmit}
                            />
                            <TouchableOpacity style={styles.modalSearchBtn} onPress={handleSearchSubmit}>
                                <Ionicons name="search" size={18} color="#fff" />
                            </TouchableOpacity>
                        </View>

                        <ScrollView showsVerticalScrollIndicator style={{ flex: 1 }}>
                            {renderItemList(searchData?.itemList || [], searchFetching)}
                        </ScrollView>

                        {searchData && renderPagination(
                            searchPage,
                            searchData.pageTotal,
                            handleSearchPageChange,
                            searchFetching,
                        )}
                    </View>
                </View>
            </Modal>

            {/* ═══ Previous Modal ═══ */}
            <Modal
                visible={showPrevModal}
                transparent
                animationType="slide"
                onRequestClose={() => setShowPrevModal(false)}
            >
                <View style={styles.modalOverlay}>
                    <View style={styles.modalContent}>
                        <View style={styles.modalHeader}>
                            <Text style={styles.modalTitle}>Previous Items</Text>
                            <TouchableOpacity onPress={() => setShowPrevModal(false)}>
                                <Text style={styles.modalClose}>Close</Text>
                            </TouchableOpacity>
                        </View>

                        <View style={styles.modalSearchRow}>
                            <TextInput
                                style={styles.modalSearchInput}
                                value={prevSearchKey}
                                onChangeText={setPrevSearchKey}
                                placeholder="Search..."
                                placeholderTextColor={isDark ? '#555' : '#aaa'}
                                returnKeyType="search"
                                onSubmitEditing={handlePrevSearchSubmit}
                            />
                            <TouchableOpacity style={styles.modalSearchBtn} onPress={handlePrevSearchSubmit}>
                                <Ionicons name="search" size={18} color="#fff" />
                            </TouchableOpacity>
                        </View>

                        <ScrollView showsVerticalScrollIndicator style={{ flex: 1 }}>
                            {renderItemList(prevData?.itemList || [], prevFetching)}
                        </ScrollView>

                        {prevData && renderPagination(
                            prevPage,
                            prevData.pageTotal,
                            handlePrevPageChange,
                            prevFetching,
                        )}
                    </View>
                </View>
            </Modal>
        </View>
    );
}

// ─── Styles ──────────────────────────────────────────────────────
const getStyles = (isDark: boolean) => StyleSheet.create({
    container: {
        backgroundColor: isDark ? '#1c1c1e' : '#fff',
        borderRadius: 14,
        borderWidth: 1,
        borderColor: isDark ? '#333' : '#e1e1e1',
        padding: 16,
        gap: 12,
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    headerTitle: {
        fontSize: 16,
        fontWeight: '700',
        color: isDark ? '#fff' : '#1a1a1a',
    },

    // Summary
    summaryRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        backgroundColor: isDark ? '#2c2c2e' : '#f0f4ff',
        borderRadius: 10,
        padding: 10,
    },
    summaryItem: {
        alignItems: 'center',
        flex: 1,
    },
    summaryValue: {
        fontSize: 15,
        fontWeight: '700',
        color: isDark ? '#60a5fa' : '#007AFF',
    },
    summaryLabel: {
        fontSize: 11,
        color: isDark ? '#888' : '#666',
        marginTop: 2,
    },

    emptyText: {
        fontSize: 14,
        color: isDark ? '#666' : '#999',
        textAlign: 'center',
        paddingVertical: 12,
    },

    // Item cards
    itemCard: {
        backgroundColor: isDark ? '#2c2c2e' : '#f8f9fa',
        borderRadius: 10,
        padding: 12,
        gap: 4,
    },
    itemCardHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    itemCardTitle: {
        fontSize: 14,
        fontWeight: '600',
        color: isDark ? '#fff' : '#1a1a1a',
        flex: 1,
    },
    itemCardActions: {
        flexDirection: 'row',
        gap: 10,
    },
    iconBtn: {
        padding: 4,
    },
    itemBrand: {
        fontSize: 12,
        color: isDark ? '#888' : '#888',
        fontStyle: 'italic',
    },
    itemCardBody: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    itemMetric: {
        fontSize: 13,
        color: isDark ? '#aaa' : '#666',
    },
    itemCardFooter: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginTop: 2,
    },
    itemTotal: {
        fontSize: 13,
        fontWeight: '600',
        color: isDark ? '#4ade80' : '#16a34a',
    },
    itemRemark: {
        fontSize: 12,
        color: isDark ? '#888' : '#999',
        flex: 1,
        textAlign: 'right',
        marginLeft: 8,
    },

    // Form
    formCard: {
        backgroundColor: isDark ? '#2c2c2e' : '#f0f4ff',
        borderRadius: 12,
        padding: 14,
        gap: 10,
        borderWidth: 1,
        borderColor: isDark ? '#444' : '#c8d6f0',
    },
    formTitle: {
        fontSize: 14,
        fontWeight: '600',
        color: isDark ? '#fff' : '#1a1a1a',
    },
    formRow: {
        flexDirection: 'row',
        gap: 10,
    },
    formField: {
        flex: 1,
        gap: 4,
    },
    formLabel: {
        fontSize: 12,
        fontWeight: '500',
        color: isDark ? '#999' : '#666',
    },
    formInput: {
        height: 42,
        backgroundColor: isDark ? '#1c1c1e' : '#fff',
        borderRadius: 8,
        paddingHorizontal: 12,
        fontSize: 15,
        color: isDark ? '#fff' : '#1a1a1a',
        borderWidth: 1,
        borderColor: isDark ? '#444' : '#ddd',
    },
    formButtonRow: {
        flexDirection: 'row',
        gap: 8,
        marginTop: 4,
    },
    cancelBtn: {
        flex: 1,
        paddingVertical: 12,
        borderRadius: 10,
        alignItems: 'center',
        backgroundColor: isDark ? '#3a3a3c' : '#e5e5ea',
    },
    cancelBtnText: {
        fontSize: 14,
        fontWeight: '600',
        color: isDark ? '#ccc' : '#333',
    },
    addItemBtn: {
        flex: 1,
        paddingVertical: 12,
        borderRadius: 10,
        alignItems: 'center',
        backgroundColor: '#007AFF',
    },
    addItemBtnText: {
        fontSize: 14,
        fontWeight: '600',
        color: '#fff',
    },
    detailEditBtn: {
        flex: 1,
        paddingVertical: 12,
        borderRadius: 10,
        alignItems: 'center',
        backgroundColor: '#FF9500',
    },
    detailEditBtnText: {
        fontSize: 14,
        fontWeight: '600',
        color: '#fff',
    },

    // Detail form
    detailSection: {
        gap: 8,
        borderTopWidth: 1,
        borderTopColor: isDark ? '#444' : '#ddd',
        paddingTop: 10,
    },
    detailSectionTitle: {
        fontSize: 13,
        fontWeight: '600',
        color: isDark ? '#aaa' : '#555',
    },
    detailFieldRow: {
        gap: 4,
    },

    // Add button row
    addButtonRow: {
        flexDirection: 'row',
        gap: 8,
    },
    addOption: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 4,
        paddingVertical: 12,
        borderRadius: 10,
        borderWidth: 1,
        borderColor: '#007AFF',
        borderStyle: 'dashed',
    },
    addOptionText: {
        fontSize: 13,
        fontWeight: '600',
        color: '#007AFF',
    },

    // Modal
    modalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.5)',
        justifyContent: 'flex-end',
    },
    modalContent: {
        backgroundColor: isDark ? '#1c1c1e' : '#fff',
        borderTopLeftRadius: 20,
        borderTopRightRadius: 20,
        maxHeight: '80%',
        height: '80%',
        padding: 16,
    },
    modalHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 12,
        paddingBottom: 12,
        borderBottomWidth: 1,
        borderBottomColor: isDark ? '#333' : '#e1e1e1',
    },
    modalTitle: {
        fontSize: 18,
        fontWeight: '600',
        color: isDark ? '#fff' : '#1a1a1a',
    },
    modalClose: {
        fontSize: 16,
        color: '#007AFF',
        fontWeight: '600',
    },
    modalSearchRow: {
        flexDirection: 'row',
        gap: 8,
        marginBottom: 12,
    },
    modalSearchInput: {
        flex: 1,
        height: 42,
        backgroundColor: isDark ? '#2c2c2e' : '#f5f5f5',
        borderRadius: 10,
        paddingHorizontal: 14,
        fontSize: 15,
        color: isDark ? '#fff' : '#1a1a1a',
        borderWidth: 1,
        borderColor: isDark ? '#444' : '#ddd',
    },
    modalSearchBtn: {
        width: 42,
        height: 42,
        borderRadius: 10,
        backgroundColor: '#007AFF',
        alignItems: 'center',
        justifyContent: 'center',
    },
    searchResultItem: {
        paddingVertical: 12,
        paddingHorizontal: 14,
        borderRadius: 10,
        marginBottom: 6,
        backgroundColor: isDark ? '#2c2c2e' : '#f5f5f5',
    },
    searchItemName: {
        fontSize: 15,
        fontWeight: '600',
        color: isDark ? '#fff' : '#1a1a1a',
    },
    searchItemSub: {
        fontSize: 13,
        color: isDark ? '#999' : '#666',
        marginTop: 2,
    },
    searchItemSubhsCode: {
        fontSize: 13,
        color: isDark ? '#c85f5fff' : '#e81717ff',
        marginTop: 2,
        fontWeight: '600'
    },

    // Pagination
    paginationRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingTop: 10,
        borderTopWidth: 1,
        borderTopColor: isDark ? '#333' : '#e1e1e1',
        marginTop: 8,
    },
    pageBtn: {
        paddingVertical: 8,
        paddingHorizontal: 14,
        borderRadius: 8,
        backgroundColor: isDark ? '#2c2c2e' : '#f0f0f0',
    },
    pageBtnDisabled: {
        opacity: 0.4,
    },
    pageBtnText: {
        fontSize: 14,
        fontWeight: '600',
        color: '#007AFF',
    },
    pageBtnTextDisabled: {
        color: isDark ? '#555' : '#aaa',
    },
    pageInfo: {
        fontSize: 14,
        color: isDark ? '#ccc' : '#333',
        fontWeight: '500',
    },
});
