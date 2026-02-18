import { useColorScheme } from '@/hooks/use-color-scheme';
import { BoxSize, useCreateBoxSizeMutation, useDeleteBoxSizeMutation, useGetBoxSizesQuery, useUpdateBoxSizeMutation } from '@/store/api/apiSlice';
import { Ionicons } from '@expo/vector-icons';
import React, { useMemo, useState } from 'react';
import {
    ActivityIndicator,
    Alert,
    FlatList,
    Modal,
    RefreshControl,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Toast from 'react-native-toast-message';

import { useGetDhlAccountListQuery } from '@/store/api/dhlAccountApi'; // Import for DHL Account dropdown

// ... (existing imports)

export default function BoxSizeScreen() {
    const colorScheme = useColorScheme();
    const isDark = colorScheme === 'dark';
    const styles = useMemo(() => getStyles(isDark), [isDark]);

    // Filter State Helper Functions
    const getToday = () => new Date().toISOString().split('T')[0];
    const getFirstDayOfMonth = () => {
        const date = new Date();
        return new Date(date.getFullYear(), date.getMonth(), 1).toISOString().split('T')[0];
    };

    // Filter State
    const [filterCourier, setFilterCourier] = useState('DHL');
    const [filterDhlAccount, setFilterDhlAccount] = useState('');
    const [startDate, setStartDate] = useState(getFirstDayOfMonth());
    const [endDate, setEndDate] = useState(getToday());

    // API Hooks
    const { data: boxSizes, isLoading, refetch } = useGetBoxSizesQuery({
        courier: filterCourier,
        dhlAccount: filterDhlAccount,
        startDate,
        endDate
    });
    const { data: dhlAccounts } = useGetDhlAccountListQuery();

    const [createBoxSize, { isLoading: isCreating }] = useCreateBoxSizeMutation();
    const [updateBoxSize, { isLoading: isUpdating }] = useUpdateBoxSizeMutation();
    const [deleteBoxSize, { isLoading: isDeleting }] = useDeleteBoxSizeMutation();

    // ... (Modal State, Form State, resetForm, handleOpenCreate, handleOpenEdit, handleSubmit, handleDelete)

    // Modal State
    const [modalVisible, setModalVisible] = useState(false);
    const [isEditing, setIsEditing] = useState(false);
    const [selectedId, setSelectedId] = useState<string | null>(null);

    // Form State
    const [name, setName] = useState('');
    const [length, setLength] = useState('');
    const [width, setWidth] = useState('');
    const [height, setHeight] = useState('');
    const [weight, setWeight] = useState('0');

    const resetForm = () => {
        setName('');
        setLength('');
        setWidth('');
        setHeight('');
        setWeight('0');
        setIsEditing(false);
        setSelectedId(null);
    };

    const handleOpenCreate = () => {
        resetForm();
        setModalVisible(true);
    };

    const handleOpenEdit = (item: BoxSize) => {
        setName(item.name);
        setLength(item.length);
        setWidth(item.width);
        setHeight(item.height);
        setWeight(item.weight);
        setSelectedId(item._id);
        setIsEditing(true);
        setModalVisible(true);
    };

    const handleSubmit = async () => {
        if (!name || !length || !width || !height) {
            Toast.show({
                type: 'error',
                text1: 'Validation Error',
                text2: 'Name, Length, Width, and Height are required.',
            });
            return;
        }

        const payload = {
            name,
            length,
            width,
            height,
            weight,
        };

        try {
            if (isEditing && selectedId) {
                await updateBoxSize({ id: selectedId, ...payload }).unwrap();
                Toast.show({ type: 'success', text1: 'Box Size Updated' });
            } else {
                await createBoxSize(payload).unwrap();
                Toast.show({ type: 'success', text1: 'Box Size Created' });
            }
            setModalVisible(false);
            resetForm();
        } catch (error: any) {
            Toast.show({
                type: 'error',
                text1: 'Error',
                text2: error?.data?.message || 'Failed to save box size.',
            });
        }
    };

    const handleDelete = (id: string) => {
        Alert.alert(
            'Delete Box Size',
            'Are you sure you want to delete this box size?',
            [
                { text: 'Cancel', style: 'cancel' },
                {
                    text: 'Delete',
                    style: 'destructive',
                    onPress: async () => {
                        try {
                            await deleteBoxSize(id).unwrap();
                            Toast.show({ type: 'success', text1: 'Box Size Deleted' });
                        } catch (error: any) {
                            Toast.show({
                                type: 'error',
                                text1: 'Error',
                                text2: error?.data?.message || 'Failed to delete box size.',
                            });
                        }
                    },
                },
            ]
        );
    };

    // Filter UI Components
    const renderFilters = () => (
        <View style={styles.filterContainer}>
            {/* Courier Filter */}
            <View style={styles.filterRow}>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.courierScroll}>
                    {['DHL', 'EMS', 'AIR', 'SURFACE', 'FLASH'].map((c) => (
                        <TouchableOpacity
                            key={c}
                            style={[
                                styles.courierChip,
                                filterCourier === c && styles.courierChipSelected
                            ]}
                            onPress={() => setFilterCourier(c)}
                        >
                            <Text style={[
                                styles.courierChipText,
                                filterCourier === c && styles.courierChipTextSelected
                            ]}>
                                {c}
                            </Text>
                        </TouchableOpacity>
                    ))}
                </ScrollView>
            </View>

            {/* DHL Account Filter (Only if Courier is DHL) */}
            {filterCourier === 'DHL' && (
                <View style={styles.filterRow}>
                    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.accountScroll}>
                        <TouchableOpacity
                            style={[
                                styles.accountChip,
                                filterDhlAccount === '' && styles.accountChipSelected
                            ]}
                            onPress={() => setFilterDhlAccount('')}
                        >
                            <Text style={[
                                styles.accountChipText,
                                filterDhlAccount === '' && styles.accountChipTextSelected
                            ]}>
                                All Accounts
                            </Text>
                        </TouchableOpacity>
                        {dhlAccounts?.map((acc) => (
                            <TouchableOpacity
                                key={acc._id}
                                style={[
                                    styles.accountChip,
                                    filterDhlAccount === acc.account && styles.accountChipSelected
                                ]}
                                onPress={() => setFilterDhlAccount(acc.account)}
                            >
                                <Text style={[
                                    styles.accountChipText,
                                    filterDhlAccount === acc.account && styles.accountChipTextSelected
                                ]}>
                                    {acc.name}
                                </Text>
                            </TouchableOpacity>
                        ))}
                    </ScrollView>
                </View>
            )}

            {/* Date Range Filter */}
            <View style={styles.dateRow}>
                <View style={styles.dateInputContainer}>
                    <Text style={styles.dateLabel}>Start:</Text>
                    <TextInput
                        style={styles.dateInput}
                        value={startDate}
                        onChangeText={setStartDate}
                        placeholder="YYYY-MM-DD"
                        placeholderTextColor="#999"
                    />
                </View>
                <View style={styles.dateInputContainer}>
                    <Text style={styles.dateLabel}>End:</Text>
                    <TextInput
                        style={styles.dateInput}
                        value={endDate}
                        onChangeText={setEndDate}
                        placeholder="YYYY-MM-DD"
                        placeholderTextColor="#999"
                    />
                </View>
            </View>
        </View>
    );

    // ... (renderItem)

    const renderItem = ({ item }: { item: BoxSize }) => (
        <View style={styles.card}>
            <View style={styles.cardContent}>
                <View>
                    <Text style={styles.cardTitle}>{item.name}</Text>
                    <Text style={styles.dimensionsText}>
                        {item.length} x {item.width} x {item.height} cm
                    </Text>
                    {item.weight && item.weight !== '0' && (
                        <Text style={styles.weightText}>{item.weight} kg</Text>
                    )}

                    <View style={styles.usageContainer}>
                        {/* <Ionicons name="stats-chart" size={12} color="#007AFF" /> */}
                        <Text style={styles.usageText}>{item.usageCount || 0} used</Text>
                    </View>

                </View>
            </View>
            <View style={styles.cardActions}>
                <TouchableOpacity onPress={() => handleOpenEdit(item)} style={styles.actionButton}>
                    <Ionicons name="create-outline" size={20} color="#007AFF" />
                </TouchableOpacity>
                <TouchableOpacity onPress={() => handleDelete(item._id)} style={styles.actionButton}>
                    <Ionicons name="trash-outline" size={20} color="#FF3B30" />
                </TouchableOpacity>
            </View>
        </View>
    );

    return (
        <SafeAreaView style={styles.container} edges={['bottom']}>
            {renderFilters()}
            {isLoading ? (
                <View style={styles.loadingContainer}>
                    <ActivityIndicator size="large" color="#007AFF" />
                </View>
            ) : (
                <FlatList
                    data={boxSizes}
                    renderItem={renderItem}
                    keyExtractor={(item) => item._id}
                    contentContainerStyle={styles.listContent}
                    refreshControl={
                        <RefreshControl refreshing={isLoading} onRefresh={refetch} tintColor="#007AFF" />
                    }
                    ListEmptyComponent={
                        <View style={styles.emptyContainer}>
                            <Text style={styles.emptyText}>No box sizes found.</Text>
                        </View>
                    }
                />
            )}
            {/* ... (FAB and Modal) */}


            <TouchableOpacity
                activeOpacity={0.8}
                onPress={handleOpenCreate}
                style={styles.fab}
            >
                <Ionicons name="add" size={30} color="#fff" />
            </TouchableOpacity>

            <Modal
                visible={modalVisible}
                animationType="slide"
                transparent={true}
                onRequestClose={() => setModalVisible(false)}
            >
                <View style={styles.modalOverlay}>
                    <View style={styles.modalContainer}>
                        <Text style={styles.modalTitle}>{isEditing ? 'Edit Box Size' : 'New Box Size'}</Text>

                        <ScrollView>
                            <Text style={styles.label}>Name</Text>
                            <TextInput
                                style={styles.input}
                                value={name}
                                onChangeText={setName}
                                placeholder="Box Name (e.g., Size A)"
                                placeholderTextColor="#999"
                            />

                            <View style={styles.row}>
                                <View style={styles.col}>
                                    <Text style={styles.label}>Length (cm)</Text>
                                    <TextInput
                                        style={styles.input}
                                        value={length}
                                        onChangeText={setLength}
                                        placeholder="0"
                                        placeholderTextColor="#999"
                                        keyboardType="numeric"
                                    />
                                </View>
                                <View style={styles.col}>
                                    <Text style={styles.label}>Width (cm)</Text>
                                    <TextInput
                                        style={styles.input}
                                        value={width}
                                        onChangeText={setWidth}
                                        placeholder="0"
                                        placeholderTextColor="#999"
                                        keyboardType="numeric"
                                    />
                                </View>
                                <View style={styles.col}>
                                    <Text style={styles.label}>Height (cm)</Text>
                                    <TextInput
                                        style={styles.input}
                                        value={height}
                                        onChangeText={setHeight}
                                        placeholder="0"
                                        placeholderTextColor="#999"
                                        keyboardType="numeric"
                                    />
                                </View>
                            </View>

                            <Text style={styles.label}>Weight (kg) - Optional</Text>
                            <TextInput
                                style={styles.input}
                                value={weight}
                                onChangeText={setWeight}
                                placeholder="0"
                                placeholderTextColor="#999"
                                keyboardType="numeric"
                            />
                        </ScrollView>

                        <View style={styles.modalButtons}>
                            <TouchableOpacity style={styles.cancelButton} onPress={() => setModalVisible(false)}>
                                <Text style={styles.cancelButtonText}>Cancel</Text>
                            </TouchableOpacity>
                            <TouchableOpacity
                                style={styles.saveButton}
                                onPress={handleSubmit}
                                disabled={isCreating || isUpdating}
                            >
                                {isCreating || isUpdating ? (
                                    <ActivityIndicator color="#fff" />
                                ) : (
                                    <Text style={styles.saveButtonText}>Save</Text>
                                )}
                            </TouchableOpacity>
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
    listContent: {
        padding: 16,
        paddingBottom: 100,
    },
    loadingContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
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
    card: {
        backgroundColor: isDark ? '#1c1c1e' : '#fff',
        borderRadius: 12,
        padding: 16,
        marginBottom: 12,
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
        elevation: 3,
    },
    cardContent: {
        flex: 1,
    },
    cardTitle: {
        fontSize: 16,
        fontWeight: '600',
        color: isDark ? '#fff' : '#333',
        marginBottom: 4,
    },
    dimensionsText: {
        fontSize: 14,
        color: isDark ? '#ccc' : '#666',
        marginTop: 2,
    },
    weightText: {
        fontSize: 12,
        color: isDark ? '#999' : '#999',
        marginTop: 2,
    },
    usageContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        marginTop: 4,
        gap: 4,
        backgroundColor: '#E3F2FF',
        alignSelf: 'flex-start',
        paddingHorizontal: 6,
        paddingVertical: 2,
        borderRadius: 4,
    },
    usageText: {
        fontSize: 12,
        color: '#007AFF',
        fontWeight: '500',
    },
    cardActions: {
        flexDirection: 'row',
        gap: 12,
    },
    actionButton: {
        padding: 8,
    },
    emptyContainer: {
        alignItems: 'center',
        marginTop: 40,
    },
    emptyText: {
        fontSize: 16,
        color: isDark ? '#666' : '#999',
    },

    // Modal Styles
    modalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.5)',
        justifyContent: 'center',
        alignItems: 'center',
        padding: 20,
    },
    modalContainer: {
        backgroundColor: isDark ? '#2c2c2e' : '#fff',
        borderRadius: 16,
        padding: 24,
        width: '100%',
        maxWidth: 400,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 8,
        elevation: 5,
    },
    modalTitle: {
        fontSize: 20,
        fontWeight: 'bold',
        color: isDark ? '#fff' : '#333',
        marginBottom: 20,
        textAlign: 'center',
    },
    label: {
        fontSize: 14,
        fontWeight: '600',
        color: isDark ? '#ccc' : '#666',
        marginBottom: 8,
    },
    input: {
        backgroundColor: isDark ? '#1c1c1e' : '#f5f5f5',
        borderRadius: 8,
        padding: 12,
        fontSize: 16,
        color: isDark ? '#fff' : '#333',
        marginBottom: 16,
        borderWidth: 1,
        borderColor: isDark ? '#38383a' : '#e0e0e0',
    },
    row: {
        flexDirection: 'row',
        gap: 12,
    },
    col: {
        flex: 1,
    },
    modalButtons: {
        flexDirection: 'row',
        gap: 12,
        marginTop: 8,
    },
    cancelButton: {
        flex: 1,
        padding: 14,
        borderRadius: 8,
        backgroundColor: isDark ? '#38383a' : '#e0e0e0',
        alignItems: 'center',
    },
    cancelButtonText: {
        fontSize: 16,
        fontWeight: '600',
        color: isDark ? '#fff' : '#333',
    },
    saveButton: {
        flex: 1,
        padding: 14,
        borderRadius: 8,
        backgroundColor: '#007AFF',
        alignItems: 'center',
    },
    saveButtonText: {
        fontSize: 16,
        fontWeight: '600',
        color: '#fff',
    },
    filterContainer: {
        backgroundColor: isDark ? '#1c1c1e' : '#fff',
        paddingVertical: 12,
        marginBottom: 8,
        borderBottomWidth: 1,
        borderBottomColor: isDark ? '#333' : '#e0e0e0',
    },
    filterRow: {
        marginBottom: 12,
        paddingHorizontal: 16,
    },
    courierScroll: {
        flexDirection: 'row',
    },
    courierChip: {
        paddingHorizontal: 16,
        paddingVertical: 8,
        borderRadius: 20,
        backgroundColor: isDark ? '#2c2c2e' : '#f0f0f0',
        marginRight: 8,
    },
    courierChipSelected: {
        backgroundColor: '#007AFF',
    },
    courierChipText: {
        fontSize: 14,
        fontWeight: '600',
        color: isDark ? '#ccc' : '#666',
    },
    courierChipTextSelected: {
        color: '#fff',
    },
    accountScroll: {
        flexDirection: 'row',
    },
    accountChip: {
        paddingHorizontal: 12,
        paddingVertical: 6,
        borderRadius: 16,
        backgroundColor: isDark ? '#2c2c2e' : '#f0f0f0',
        marginRight: 8,
        borderWidth: 1,
        borderColor: isDark ? '#333' : '#e0e0e0',
    },
    accountChipSelected: {
        backgroundColor: '#E3F2FF',
        borderColor: '#007AFF',
    },
    accountChipText: {
        fontSize: 12,
        color: isDark ? '#ccc' : '#666',
    },
    accountChipTextSelected: {
        color: '#007AFF',
        fontWeight: '600',
    },
    dateRow: {
        flexDirection: 'row',
        paddingHorizontal: 16,
        gap: 12,
        justifyContent: 'space-between',
    },
    dateInputContainer: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        backgroundColor: isDark ? '#2c2c2e' : '#f0f0f0',
        paddingHorizontal: 12,
        paddingVertical: 8,
        borderRadius: 8,
    },
    dateLabel: {
        fontSize: 14,
        color: isDark ? '#999' : '#666',
        fontWeight: '500',
    },
    dateInput: {
        flex: 1,
        fontSize: 14,
        color: isDark ? '#fff' : '#333',
        padding: 0,
    },
});
