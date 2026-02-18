import { useColorScheme } from '@/hooks/use-color-scheme';
import { Blacklist, useCreateBlacklistMutation, useDeleteBlacklistMutation, useGetBlacklistQuery, useUpdateBlacklistMutation } from '@/store/api/apiSlice';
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
    View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Toast from 'react-native-toast-message';

export default function BlacklistScreen() {
    const colorScheme = useColorScheme();
    const isDark = colorScheme === 'dark';
    const styles = useMemo(() => getStyles(isDark), [isDark]);

    const { data: blacklist, isLoading, refetch } = useGetBlacklistQuery();
    const [createBlacklist, { isLoading: isCreating }] = useCreateBlacklistMutation();
    const [updateBlacklist, { isLoading: isUpdating }] = useUpdateBlacklistMutation();
    const [deleteBlacklist, { isLoading: isDeleting }] = useDeleteBlacklistMutation();

    // Modal State
    const [modalVisible, setModalVisible] = useState(false);
    const [isEditing, setIsEditing] = useState(false);
    const [selectedId, setSelectedId] = useState<string | null>(null);

    // Form State
    const [name, setName] = useState('');

    const resetForm = () => {
        setName('');
        setIsEditing(false);
        setSelectedId(null);
    };

    const handleOpenCreate = () => {
        resetForm();
        setModalVisible(true);
    };

    const handleOpenEdit = (item: Blacklist) => {
        setName(item.name);
        setSelectedId(item._id);
        setIsEditing(true);
        setModalVisible(true);
    };

    const handleSubmit = async () => {
        if (!name) {
            Toast.show({
                type: 'error',
                text1: 'Validation Error',
                text2: 'Name is required.',
            });
            return;
        }

        try {
            if (isEditing && selectedId) {
                await updateBlacklist({ id: selectedId, name }).unwrap();
                Toast.show({ type: 'success', text1: 'Blacklist Updated' });
            } else {
                await createBlacklist({ name }).unwrap();
                Toast.show({ type: 'success', text1: 'Blacklist Created' });
            }
            setModalVisible(false);
            resetForm();
        } catch (error: any) {
            Toast.show({
                type: 'error',
                text1: 'Error',
                text2: error?.data?.message || 'Failed to save blacklist.',
            });
        }
    };

    const handleDelete = (id: string) => {
        Alert.alert(
            'Delete Blacklist',
            'Are you sure you want to delete this blacklist entry?',
            [
                { text: 'Cancel', style: 'cancel' },
                {
                    text: 'Delete',
                    style: 'destructive',
                    onPress: async () => {
                        try {
                            await deleteBlacklist(id).unwrap();
                            Toast.show({ type: 'success', text1: 'Blacklist Deleted' });
                        } catch (error: any) {
                            Toast.show({
                                type: 'error',
                                text1: 'Error',
                                text2: error?.data?.message || 'Failed to delete blacklist.',
                            });
                        }
                    },
                },
            ]
        );
    };

    const renderItem = ({ item }: { item: Blacklist }) => (
        <View style={styles.card}>
            <View style={styles.cardContent}>
                <Text style={styles.cardTitle}>{item.name}</Text>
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
                    data={blacklist}
                    renderItem={renderItem}
                    keyExtractor={(item) => item._id}
                    contentContainerStyle={styles.listContent}
                    refreshControl={
                        <RefreshControl refreshing={isLoading} onRefresh={refetch} tintColor="#007AFF" />
                    }
                    ListEmptyComponent={
                        <View style={styles.emptyContainer}>
                            <Text style={styles.emptyText}>No blacklist entries found.</Text>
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
                        <Text style={styles.modalTitle}>{isEditing ? 'Edit Blacklist' : 'New Blacklist'}</Text>

                        <ScrollView>
                            <Text style={styles.label}>Name</Text>
                            <TextInput
                                style={styles.input}
                                value={name}
                                onChangeText={setName}
                                placeholder="Blacklist Name"
                                placeholderTextColor="#999"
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
});
