import { allCountries } from '@/constants/allCountries';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { showErrorToast, showSuccessToast } from '@/lib/toast';
import { Country, useCreateCountryMutation, useDeleteCountryMutation, useGetCountryListQuery } from '@/store/api/apiSlice';
import { Ionicons } from '@expo/vector-icons';
import React, { useMemo } from 'react';
import {
    ActivityIndicator,
    FlatList,
    KeyboardAvoidingView,
    Modal,
    Platform,
    RefreshControl,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View
} from 'react-native';

export default function CountriesScreen() {
    const colorScheme = useColorScheme();
    const isDark = colorScheme === 'dark';
    const styles = useMemo(() => getStyles(isDark), [isDark]);

    const { data: countries, isLoading, isFetching, refetch, error } = useGetCountryListQuery();
    const [createCountry, { isLoading: isCreating }] = useCreateCountryMutation();
    const [deleteCountry, { isLoading: isDeleting }] = useDeleteCountryMutation();

    // Modal State
    const [modalVisible, setModalVisible] = React.useState(false);
    const [deleteModalVisible, setDeleteModalVisible] = React.useState(false);
    const [countryToDelete, setCountryToDelete] = React.useState<Country | null>(null);
    const [step, setStep] = React.useState<'select' | 'zone'>('select');
    const [searchText, setSearchText] = React.useState('');
    const [selectedCountry, setSelectedCountry] = React.useState<typeof allCountries[0] | null>(null);
    const [zoneNum, setZoneNum] = React.useState('');

    // Filter available countries (exclude existing ones)
    const availableCountries = useMemo(() => {
        const existingCodes = new Set(countries?.map(c => c.countryCode));
        return allCountries.filter(c =>
            !existingCodes.has(c.countryCode) &&
            (searchText === '' || c.name.toLowerCase().includes(searchText.toLowerCase()))
        );
    }, [countries, searchText]);

    const handleSelectCountry = (country: typeof allCountries[0]) => {
        setSelectedCountry(country);
        setStep('zone');
    };

    const handleCloseModal = () => {
        setModalVisible(false);
        setStep('select');
        setSearchText('');
        setSelectedCountry(null);
        setZoneNum('');
    };

    const handleCreate = async () => {
        if (!selectedCountry) return;
        if (!zoneNum.trim()) {
            showErrorToast('Validation Error', 'Zone Number is required');
            return;
        }

        const num = parseFloat(zoneNum);
        if (isNaN(num)) {
            showErrorToast('Validation Error', 'Zone Number must be a valid number');
            return;
        }

        try {
            await createCountry({
                name: selectedCountry.name,
                countryCode: selectedCountry.countryCode,
                phoneCode: selectedCountry.phoneCode,
                zone: zoneNum.trim(),
            }).unwrap();

            showSuccessToast('Country Added', `${selectedCountry.name} added to Zone ${zoneNum}`);
            handleCloseModal();
        } catch (err: any) {
            showErrorToast('Create Failed', err?.data?.message || 'Could not create country');
        }
    };

    const checkDelete = (item: Country) => {
        setCountryToDelete(item);
        setDeleteModalVisible(true);
    };

    const confirmDelete = async () => {
        if (!countryToDelete) return;
        try {
            await deleteCountry(countryToDelete._id).unwrap();
            showSuccessToast('Country Deleted', `"${countryToDelete.name}" has been deleted`);
            setDeleteModalVisible(false);
            setCountryToDelete(null);
        } catch (err: any) {
            showErrorToast('Delete Failed', err?.data?.message || 'Could not delete country');
        }
    };

    // Render country card
    const renderCountry = ({ item }: { item: Country }) => (
        <View style={styles.card}>
            <View style={styles.cardHeader}>
                <View style={styles.nameHeader}>
                    <View style={styles.flagContainer}>
                        <Text style={styles.flagText}>{item.countryCode}</Text>
                    </View>
                    <Text style={styles.countryName}>{item.name}</Text>
                </View>
                {item.shipCount > 0 ? (
                    <View style={styles.shipCountBadge}>
                        <Ionicons name="cube-outline" size={12} color="#007AFF" />
                        <Text style={styles.shipCountText}>{item.shipCount}</Text>
                    </View>
                ) : (
                    <TouchableOpacity
                        style={styles.deleteButton}
                        onPress={() => checkDelete(item)}
                        hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                    >
                        <Ionicons name="trash-outline" size={20} color="#FF3B30" />
                    </TouchableOpacity>
                )}
            </View>

            <View style={styles.cardBody}>
                <View style={styles.infoRow}>
                    <View style={styles.infoCol}>
                        <Text style={styles.infoLabel}>Code</Text>
                        <Text style={styles.infoValue}>{item.countryCode}</Text>
                    </View>
                    <View style={styles.infoCol}>
                        <Text style={styles.infoLabel}>Phone</Text>
                        <Text style={styles.infoValue}>{item.phoneCode}</Text>
                    </View>
                    <View style={styles.infoCol}>
                        <Text style={styles.infoLabel}>Zone</Text>
                        <View style={styles.zoneBadge}>
                            <Text style={styles.zoneText}>{item.zone}</Text>
                        </View>
                    </View>
                </View>
            </View>
        </View>
    );

    // Render empty state
    const renderEmpty = () => (
        <View style={styles.emptyContainer}>
            <Ionicons name="earth-outline" size={48} color={isDark ? '#555' : '#ccc'} />
            <Text style={styles.emptyTitle}>No Countries</Text>
            <Text style={styles.emptyText}>There are no countries to display.</Text>
        </View>
    );

    // Loading state
    if (isLoading) {
        return (
            <View style={styles.loadingContainer}>
                <ActivityIndicator size="large" color="#007AFF" />
                <Text style={styles.loadingText}>Loading countries...</Text>
            </View>
        );
    }

    // Error state
    if (error) {
        return (
            <View style={styles.errorContainer}>
                <Ionicons name="alert-circle-outline" size={48} color="#FF3B30" />
                <Text style={styles.errorTitle}>Error Loading Countries</Text>
                <Text style={styles.errorText}>
                    {(error as any)?.data?.message || 'Something went wrong'}
                </Text>
                <TouchableOpacity style={styles.retryButton} onPress={() => refetch()}>
                    <Text style={styles.retryButtonText}>Try Again</Text>
                </TouchableOpacity>
            </View>
        );
    }

    return (
        <View style={styles.container}>
            {/* Header with stats */}
            <View style={styles.statsBar}>
                <Text style={styles.statsText}>
                    Total Countries: {countries?.length || 0}
                </Text>
            </View>

            {/* Loading overlay when refreshing */}
            {isFetching && !isLoading && (
                <View style={styles.fetchingOverlay}>
                    <ActivityIndicator size="small" color="#007AFF" />
                    <Text style={styles.fetchingText}>Updating...</Text>
                </View>
            )}

            <FlatList
                data={countries || []}
                renderItem={renderCountry}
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

            {/* Delete Confirmation Modal */}
            <Modal
                transparent
                visible={deleteModalVisible}
                animationType="fade"
                onRequestClose={() => setDeleteModalVisible(false)}
            >
                <View style={styles.modalOverlay}>
                    <View style={styles.deleteModalContent}>
                        <View style={styles.deleteModalHeader}>
                            <View style={styles.warningIconContainer}>
                                <Ionicons name="warning" size={28} color="#FF3B30" />
                            </View>
                            <Text style={styles.deleteModalTitle}>Delete Country?</Text>
                        </View>
                        <Text style={styles.deleteModalMessage}>
                            Are you sure you want to delete "{countryToDelete?.name}"?
                        </Text>
                        <View style={styles.deleteModalButtons}>
                            <TouchableOpacity
                                style={styles.modalCancelButton}
                                onPress={() => setDeleteModalVisible(false)}
                                disabled={isDeleting}
                            >
                                <Text style={styles.modalCancelText}>Cancel</Text>
                            </TouchableOpacity>
                            <TouchableOpacity
                                style={styles.modalDeleteButton}
                                onPress={confirmDelete}
                                disabled={isDeleting}
                            >
                                {isDeleting ? (
                                    <ActivityIndicator size="small" color="#fff" />
                                ) : (
                                    <Text style={styles.modalDeleteText}>Delete</Text>
                                )}
                            </TouchableOpacity>
                        </View>
                    </View>
                </View>
            </Modal>

            {/* Create Country Modal */}
            <Modal
                visible={modalVisible}
                animationType="slide"
                presentationStyle="pageSheet"
                onRequestClose={handleCloseModal}
            >
                <KeyboardAvoidingView
                    behavior={Platform.OS === 'ios' ? 'padding' : undefined}
                    style={styles.modalContainer}
                >
                    <View style={styles.modalHeader}>
                        <Text style={styles.modalTitle}>
                            {step === 'select' ? 'Add Country' : 'Set Zone'}
                        </Text>
                        <TouchableOpacity onPress={handleCloseModal} style={styles.closeButton}>
                            <Ionicons name="close" size={24} color={isDark ? '#fff' : '#333'} />
                        </TouchableOpacity>
                    </View>

                    {step === 'select' ? (
                        <View style={styles.stepContainer}>
                            <View style={styles.searchContainer}>
                                <Ionicons name="search" size={20} color={isDark ? '#999' : '#666'} />
                                <TextInput
                                    style={styles.searchInput}
                                    placeholder="Search countries..."
                                    placeholderTextColor={isDark ? '#666' : '#999'}
                                    value={searchText}
                                    onChangeText={setSearchText}
                                />
                                {searchText !== '' && (
                                    <TouchableOpacity onPress={() => setSearchText('')}>
                                        <Ionicons name="close-circle" size={18} color={isDark ? '#666' : '#999'} />
                                    </TouchableOpacity>
                                )}
                            </View>

                            <FlatList
                                data={availableCountries}
                                keyExtractor={(item) => item.countryCode}
                                renderItem={({ item }) => (
                                    <TouchableOpacity
                                        style={styles.countryItem}
                                        onPress={() => handleSelectCountry(item)}
                                    >
                                        <View style={styles.flagContainerSmall}>
                                            <Text style={styles.flagTextSmall}>{item.countryCode}</Text>
                                        </View>
                                        <Text style={styles.countryItemName}>{item.name}</Text>
                                        <Text style={styles.countryPhoneCode}>{item.phoneCode}</Text>
                                        <Ionicons name="chevron-forward" size={20} color={isDark ? '#666' : '#ccc'} />
                                    </TouchableOpacity>
                                )}
                                contentContainerStyle={styles.countryListContent}
                                ListEmptyComponent={
                                    <View style={styles.emptySearch}>
                                        <Text style={styles.emptySearchText}>No available countries found</Text>
                                    </View>
                                }
                            />
                        </View>
                    ) : (
                        <View style={styles.stepContainer}>
                            <View style={styles.selectedCountryHeader}>
                                <View style={styles.flagContainerLarge}>
                                    <Text style={styles.flagTextLarge}>{selectedCountry?.countryCode}</Text>
                                </View>
                                <Text style={styles.selectedCountryName}>{selectedCountry?.name}</Text>
                            </View>

                            <View style={styles.formContainer}>
                                <Text style={styles.inputLabel}>Zone Number</Text>
                                <TextInput
                                    style={styles.zoneInput}
                                    value={zoneNum}
                                    onChangeText={setZoneNum}
                                    placeholder="e.g. 5.5"
                                    placeholderTextColor={isDark ? '#555' : '#aaa'}
                                    keyboardType="numeric"
                                    autoFocus
                                />
                                <Text style={styles.helperText}>
                                    Enter the zone number for this country.
                                </Text>
                            </View>

                            <View style={styles.actionButtons}>
                                <TouchableOpacity
                                    style={styles.backButton}
                                    onPress={() => setStep('select')}
                                    disabled={isCreating}
                                >
                                    <Text style={styles.backButtonText}>Back</Text>
                                </TouchableOpacity>
                                <TouchableOpacity
                                    style={styles.createButton}
                                    onPress={handleCreate}
                                    disabled={isCreating}
                                >
                                    {isCreating ? (
                                        <ActivityIndicator size="small" color="#fff" />
                                    ) : (
                                        <Text style={styles.createButtonText}>Add Country</Text>
                                    )}
                                </TouchableOpacity>
                            </View>
                        </View>
                    )}
                </KeyboardAvoidingView>
            </Modal>

            {/* FAB */}
            <TouchableOpacity
                style={styles.fab}
                onPress={() => setModalVisible(true)}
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
        alignItems: 'center',
        padding: 12,
        borderBottomWidth: 1,
        borderBottomColor: isDark ? '#2c2c2e' : '#f5f5f5',
    },
    nameHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
        flex: 1,
    },
    flagContainer: {
        width: 32,
        height: 24,
        backgroundColor: isDark ? '#333' : '#e0e0e0',
        borderRadius: 4,
        justifyContent: 'center',
        alignItems: 'center',
    },
    flagText: {
        fontSize: 12,
        fontWeight: '700',
        color: isDark ? '#fff' : '#666',
    },
    countryName: {
        fontSize: 16,
        fontWeight: '600',
        color: isDark ? '#fff' : '#1a1a1a',
        flex: 1,
    },
    shipCountBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: isDark ? '#1c3a5f' : '#e8f4fd',
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: 8,
        gap: 4,
    },
    shipCountText: {
        fontSize: 12,
        fontWeight: '600',
        color: '#007AFF',
    },
    deleteButton: {
        padding: 4,
    },
    cardBody: {
        padding: 12,
    },
    infoRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
    },
    infoCol: {
        flex: 1,
        gap: 4,
    },
    infoLabel: {
        fontSize: 11,
        color: isDark ? '#888' : '#999',
        textTransform: 'uppercase',
    },
    infoValue: {
        fontSize: 14,
        fontWeight: '500',
        color: isDark ? '#ccc' : '#333',
    },
    zoneBadge: {
        backgroundColor: isDark ? '#333' : '#f0f0f0',
        paddingHorizontal: 8,
        paddingVertical: 2,
        borderRadius: 4,
        alignSelf: 'flex-start',
    },
    zoneText: {
        fontSize: 12,
        fontWeight: '600',
        color: isDark ? '#fff' : '#333',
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
    modalContainer: {
        flex: 1,
        backgroundColor: isDark ? '#1c1c1e' : '#fff',
    },
    modalHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: 16,
        borderBottomWidth: 1,
        borderBottomColor: isDark ? '#2c2c2e' : '#f0f0f0',
    },
    modalTitle: {
        fontSize: 18,
        fontWeight: '700',
        color: isDark ? '#fff' : '#1a1a1a',
    },
    closeButton: {
        padding: 4,
    },
    stepContainer: {
        flex: 1,
    },

    // Search & List
    searchContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 12,
        backgroundColor: isDark ? '#2c2c2e' : '#f0f0f0',
        margin: 16,
        borderRadius: 10,
        gap: 8,
    },
    searchInput: {
        flex: 1,
        fontSize: 16,
        color: isDark ? '#fff' : '#1a1a1a',
        padding: 0,
    },
    countryListContent: {
        paddingHorizontal: 16,
        paddingBottom: 40,
    },
    countryItem: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 12,
        borderBottomWidth: 1,
        borderBottomColor: isDark ? '#2c2c2e' : '#f5f5f5',
        gap: 12,
    },
    flagContainerSmall: {
        width: 32,
        height: 24,
        backgroundColor: isDark ? '#333' : '#e0e0e0',
        borderRadius: 4,
        justifyContent: 'center',
        alignItems: 'center',
    },
    flagTextSmall: {
        fontSize: 12,
        fontWeight: '700',
        color: isDark ? '#fff' : '#666',
    },
    countryItemName: {
        flex: 1,
        fontSize: 16,
        color: isDark ? '#fff' : '#1a1a1a',
    },
    countryPhoneCode: {
        fontSize: 14,
        color: isDark ? '#999' : '#666',
        width: 50,
        textAlign: 'right',
    },
    emptySearch: {
        padding: 40,
        alignItems: 'center',
    },
    emptySearchText: {
        color: isDark ? '#666' : '#999',
        fontSize: 14,
    },

    // Form Step
    selectedCountryHeader: {
        alignItems: 'center',
        paddingVertical: 32,
        gap: 12,
    },
    flagContainerLarge: {
        width: 64,
        height: 48,
        backgroundColor: isDark ? '#333' : '#e0e0e0',
        borderRadius: 8,
        justifyContent: 'center',
        alignItems: 'center',
    },
    flagTextLarge: {
        fontSize: 24,
        fontWeight: '700',
        color: isDark ? '#fff' : '#666',
    },
    selectedCountryName: {
        fontSize: 20,
        fontWeight: 'bold',
        color: isDark ? '#fff' : '#1a1a1a',
    },
    formContainer: {
        paddingHorizontal: 24,
    },
    inputLabel: {
        fontSize: 14,
        fontWeight: '500',
        color: isDark ? '#999' : '#666',
        marginBottom: 8,
        marginLeft: 4,
    },
    zoneInput: {
        backgroundColor: isDark ? '#2c2c2e' : '#f0f0f0',
        borderRadius: 12,
        padding: 16,
        fontSize: 18,
        color: isDark ? '#fff' : '#1a1a1a',
        marginTop: 8,
    },
    helperText: {
        marginTop: 8,
        fontSize: 13,
        color: isDark ? '#666' : '#999',
    },
    actionButtons: {
        flexDirection: 'row',
        padding: 24,
        gap: 12,
        marginTop: 'auto',
    },
    backButton: {
        flex: 1,
        paddingVertical: 14,
        borderRadius: 12,
        backgroundColor: isDark ? '#2c2c2e' : '#e0e0e0',
        alignItems: 'center',
    },
    backButtonText: {
        fontSize: 16,
        fontWeight: '600',
        color: isDark ? '#fff' : '#333',
    },
    createButton: {
        flex: 2,
        paddingVertical: 14,
        borderRadius: 12,
        backgroundColor: '#007AFF',
        alignItems: 'center',
    },
    createButtonText: {
        fontSize: 16,
        fontWeight: '600',
        color: '#fff',
    },

    // FAB
    fab: {
        position: 'absolute',
        bottom: 30,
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

    // Delete Modal Styles
    modalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.5)',
        justifyContent: 'center',
        alignItems: 'center',
        padding: 20,
    },
    deleteModalContent: {
        width: '100%',
        maxWidth: 340,
        backgroundColor: isDark ? '#1c1c1e' : '#fff',
        borderRadius: 16,
        padding: 24,
        alignItems: 'center',
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 8,
        elevation: 6,
    },
    deleteModalHeader: {
        alignItems: 'center',
        marginBottom: 16,
        gap: 12,
    },
    warningIconContainer: {
        width: 56,
        height: 56,
        borderRadius: 28,
        backgroundColor: '#FFF5F5',
        justifyContent: 'center',
        alignItems: 'center',
    },
    deleteModalTitle: {
        fontSize: 20,
        fontWeight: 'bold',
        color: isDark ? '#fff' : '#1a1a1a',
        marginTop: 8,
    },
    deleteModalMessage: {
        fontSize: 16,
        color: isDark ? '#ccc' : '#666',
        textAlign: 'center',
        marginBottom: 24,
        lineHeight: 22,
    },
    deleteModalButtons: {
        flexDirection: 'row',
        gap: 12,
        width: '100%',
    },
    modalCancelButton: {
        flex: 1,
        paddingVertical: 12,
        borderRadius: 10,
        backgroundColor: isDark ? '#2c2c2e' : '#f0f0f0',
        alignItems: 'center',
    },
    modalCancelText: {
        fontSize: 16,
        fontWeight: '600',
        color: isDark ? '#fff' : '#333',
    },
    modalDeleteButton: {
        flex: 1,
        paddingVertical: 12,
        borderRadius: 10,
        backgroundColor: '#FF3B30',
        alignItems: 'center',
    },
    modalDeleteText: {
        fontSize: 16,
        fontWeight: '600',
        color: '#fff',
    },
});
