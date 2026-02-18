import { useColorScheme } from '@/hooks/use-color-scheme';
import { Charge, useCreateChargeMutation, useDeleteChargeMutation, useGetChargesQuery, useUpdateChargeMutation } from '@/store/api/apiSlice';
import { Ionicons } from '@expo/vector-icons';
import React, { useMemo, useState } from 'react';
import {
    ActivityIndicator,
    Alert,
    FlatList,
    Modal,
    RefreshControl,
    StyleSheet,
    Switch,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Toast from 'react-native-toast-message';

export default function ChargesScreen() {
    const colorScheme = useColorScheme();
    const isDark = colorScheme === 'dark';
    const styles = useMemo(() => getStyles(isDark), [isDark]);

    const { data: charges, isLoading, refetch } = useGetChargesQuery();
    const [createCharge, { isLoading: isCreating }] = useCreateChargeMutation();
    const [updateCharge, { isLoading: isUpdating }] = useUpdateChargeMutation();
    const [deleteCharge, { isLoading: isDeleting }] = useDeleteChargeMutation();

    // Modal State
    const [modalVisible, setModalVisible] = useState(false);
    const [isEditing, setIsEditing] = useState(false);
    const [selectedId, setSelectedId] = useState<string | null>(null);

    // Form State
    const [name, setName] = useState('');
    const [amount, setAmount] = useState('');
    const [isFixed, setIsFixed] = useState(false);

    const resetForm = () => {
        setName('');
        setAmount('');
        setIsFixed(false);
        setIsEditing(false);
        setSelectedId(null);
    };

    const handleOpenCreate = () => {
        resetForm();
        setModalVisible(true);
    };

    const handleOpenEdit = (charge: Charge) => {
        setName(charge.name);
        setAmount(charge.amount.toString());
        setIsFixed(charge.isFixed);
        setSelectedId(charge._id);
        setIsEditing(true);
        setModalVisible(true);
    };

    const handleSubmit = async () => {
        if (!name || !amount) {
            Toast.show({
                type: 'error',
                text1: 'Validation Error',
                text2: 'Name and Amount are required.',
            });
            return;
        }

        const payload = {
            name,
            amount: parseFloat(amount),
            isFixed,
        };

        try {
            if (isEditing && selectedId) {
                await updateCharge({ id: selectedId, ...payload }).unwrap();
                Toast.show({ type: 'success', text1: 'Charge Updated' });
            } else {
                await createCharge(payload).unwrap();
                Toast.show({ type: 'success', text1: 'Charge Created' });
            }
            setModalVisible(false);
            resetForm();
        } catch (error: any) {
            Toast.show({
                type: 'error',
                text1: 'Error',
                text2: error?.data?.message || 'Failed to save charge.',
            });
        }
    };

    const handleDelete = (id: string) => {
        Alert.alert(
            'Delete Charge',
            'Are you sure you want to delete this charge?',
            [
                { text: 'Cancel', style: 'cancel' },
                {
                    text: 'Delete',
                    style: 'destructive',
                    onPress: async () => {
                        try {
                            await deleteCharge(id).unwrap();
                            Toast.show({ type: 'success', text1: 'Charge Deleted' });
                        } catch (error: any) {
                            Toast.show({
                                type: 'error',
                                text1: 'Error',
                                text2: error?.data?.message || 'Failed to delete charge.',
                            });
                        }
                    },
                },
            ]
        );
    };

    const renderItem = ({ item }: { item: Charge }) => (
        <View style={styles.card}>
            <View style={styles.cardContent}>
                <View>
                    <Text style={styles.cardTitle}>{item.name}</Text>
                    {/* <View style={styles.badgeContainer}>
                        <View style={[styles.badge, item.isFixed ? styles.badgeFixed : styles.badgePercent]}>
                            <Text style={styles.badgeText}>{item.isFixed ? 'Fixed' : 'Percentage'}</Text>
                        </View>
                    </View> */}
                    {item.isFixed &&
                        (
                            <View style={styles.badgeContainer}>
                                <View style={[styles.badge, styles.badgeFixed]}>
                                    <Text style={styles.badgeText}>Fixed</Text>
                                </View>
                            </View>
                        )
                    }
                </View>
                <Text style={styles.amountText}>
                    {item.amount?.toLocaleString()}
                </Text>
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
            {isLoading ? (
                <View style={styles.loadingContainer}>
                    <ActivityIndicator size="large" color="#007AFF" />
                </View>
            ) : (
                <FlatList
                    data={charges}
                    renderItem={renderItem}
                    keyExtractor={(item) => item._id}
                    contentContainerStyle={styles.listContent}
                    refreshControl={
                        <RefreshControl refreshing={isLoading} onRefresh={refetch} tintColor="#007AFF" />
                    }
                    ListEmptyComponent={
                        <View style={styles.emptyContainer}>
                            <Text style={styles.emptyText}>No charges found.</Text>
                        </View>
                    }
                />
            )}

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
                        <Text style={styles.modalTitle}>{isEditing ? 'Edit Charge' : 'New Charge'}</Text>

                        <Text style={styles.label}>Name</Text>
                        <TextInput
                            style={styles.input}
                            value={name}
                            onChangeText={setName}
                            placeholder="Charge Name"
                            placeholderTextColor="#999"
                        />

                        <Text style={styles.label}>Amount</Text>
                        <TextInput
                            style={styles.input}
                            value={amount}
                            onChangeText={setAmount}
                            placeholder="Amount"
                            placeholderTextColor="#999"
                            keyboardType="numeric"
                        />

                        <View style={styles.switchContainer}>
                            <Text style={styles.label}>Fixed Amount</Text>
                            <Switch
                                value={isFixed}
                                onValueChange={setIsFixed}
                                trackColor={{ false: '#767577', true: '#34C759' }}
                                thumbColor={isFixed ? '#fff' : '#f4f3f4'}
                            />
                        </View>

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
        paddingBottom: 100, // Search specific padding for FAB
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
    badgeContainer: {
        flexDirection: 'row',
        marginTop: 4,
    },
    badge: {
        paddingHorizontal: 8,
        paddingVertical: 2,
        borderRadius: 4,
    },
    badgeFixed: {
        backgroundColor: '#34C759',
    },
    badgePercent: {
        backgroundColor: '#FF9500',
    },
    badgeText: {
        fontSize: 10,
        fontWeight: 'bold',
        color: '#fff',
        textTransform: 'uppercase',
    },
    amountText: {
        fontSize: 18,
        fontWeight: 'bold',
        color: isDark ? '#fff' : '#333',
        marginTop: 8,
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
    switchContainer: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 24,
    },
    modalButtons: {
        flexDirection: 'row',
        gap: 12,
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
});
