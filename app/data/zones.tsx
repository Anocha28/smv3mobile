import { useColorScheme } from '@/hooks/use-color-scheme';
import { showErrorToast, showSuccessToast } from '@/lib/toast';
import { useCreateZoneMutation, useDeleteZoneMutation, useGetZoneListQuery, Zone } from '@/store/api/apiSlice';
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
    View,
} from 'react-native';

export default function ZonesScreen() {
    const colorScheme = useColorScheme();
    const isDark = colorScheme === 'dark';
    const styles = useMemo(() => getStyles(isDark), [isDark]);

    const { data: zones, isLoading, isFetching, refetch, error } = useGetZoneListQuery();
    const [deleteZone, { isLoading: isDeleting }] = useDeleteZoneMutation();
    const [createZone, { isLoading: isCreating }] = useCreateZoneMutation();

    const [deleteModalVisible, setDeleteModalVisible] = React.useState(false);
    const [zoneToDelete, setZoneToDelete] = React.useState<Zone | null>(null);

    const [createModalVisible, setCreateModalVisible] = React.useState(false);
    const [newZoneNum, setNewZoneNum] = React.useState('');

    const handleCreate = async () => {
        if (!newZoneNum.trim()) {
            showErrorToast('Validation Error', 'Zone Number is required');
            return;
        }

        const num = parseFloat(newZoneNum);
        if (isNaN(num)) {
            showErrorToast('Validation Error', 'Zone Number must be a valid number');
            return;
        }

        try {
            await createZone({ zoneNum: num }).unwrap();
            showSuccessToast('Zone Created', `Zone ${num} has been added`);
            setCreateModalVisible(false);
            setNewZoneNum('');
        } catch (err: any) {
            showErrorToast('Create Failed', err?.data?.message || 'Could not create zone');
        }
    };

    const checkDelete = (item: Zone) => {
        setZoneToDelete(item);
        setDeleteModalVisible(true);
    };

    const confirmDelete = async () => {
        if (!zoneToDelete) return;
        try {
            await deleteZone(zoneToDelete._id).unwrap();
            showSuccessToast('Zone Deleted', `"${zoneToDelete.name}" has been deleted`);
            setDeleteModalVisible(false);
            setZoneToDelete(null);
        } catch (err: any) {
            showErrorToast('Delete Failed', err?.data?.message || 'Could not delete zone');
        }
    };

    // Render zone card
    const renderZone = ({ item }: { item: Zone }) => (
        <View style={styles.card}>
            <View style={styles.cardContent}>
                <View style={styles.iconContainer}>
                    <Ionicons name="map-outline" size={20} color={isDark ? '#fff' : '#007AFF'} />
                </View>
                <Text style={styles.zoneName}>{item.name}</Text>
                <TouchableOpacity
                    style={styles.deleteButton}
                    onPress={() => checkDelete(item)}
                    activeOpacity={0.7}
                >
                    <Ionicons name="trash-outline" size={20} color="#FF3B30" />
                </TouchableOpacity>
            </View>
        </View>
    );

    // Render empty state
    const renderEmpty = () => (
        <View style={styles.emptyContainer}>
            <Ionicons name="map-outline" size={48} color={isDark ? '#555' : '#ccc'} />
            <Text style={styles.emptyTitle}>No Zones</Text>
            <Text style={styles.emptyText}>There are no zones to display.</Text>
        </View>
    );

    // Loading state
    if (isLoading) {
        return (
            <View style={styles.loadingContainer}>
                <ActivityIndicator size="large" color="#007AFF" />
                <Text style={styles.loadingText}>Loading zones...</Text>
            </View>
        );
    }

    // Error state
    if (error) {
        return (
            <View style={styles.errorContainer}>
                <Ionicons name="alert-circle-outline" size={48} color="#FF3B30" />
                <Text style={styles.errorTitle}>Error Loading Zones</Text>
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
                    Total Zones: {zones?.length || 0}
                </Text>
            </View>

            {/* Custom Delete Confirmation Modal */}
            <Modal
                transparent
                visible={deleteModalVisible}
                animationType="fade"
                onRequestClose={() => setDeleteModalVisible(false)}
            >
                <View style={styles.modalOverlay}>
                    <View style={styles.modalContent}>
                        <View style={styles.modalHeader}>
                            <View style={styles.warningIconContainer}>
                                <Ionicons name="warning" size={28} color="#FF3B30" />
                            </View>
                            <Text style={styles.modalTitle}>Delete Zone?</Text>
                        </View>
                        <Text style={styles.modalMessage}>
                            Are you sure you want to delete "{zoneToDelete?.name}"? This action cannot be undone.
                        </Text>
                        <View style={styles.modalButtons}>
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

            {/* Create Zone Modal */}
            <Modal
                transparent
                visible={createModalVisible}
                animationType="fade"
                onRequestClose={() => setCreateModalVisible(false)}
            >
                <KeyboardAvoidingView
                    behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
                    style={styles.modalOverlay}
                >
                    <View style={styles.modalContent}>
                        <View style={styles.modalHeader}>
                            <Text style={styles.modalTitle}>New Zone</Text>
                        </View>

                        <View style={styles.inputContainer}>
                            <Text style={styles.inputLabel}>Zone Number</Text>
                            <TextInput
                                style={styles.input}
                                value={newZoneNum}
                                onChangeText={setNewZoneNum}
                                placeholder="e.g. 5.5"
                                placeholderTextColor={isDark ? '#555' : '#aaa'}
                                keyboardType="numeric"
                                autoFocus
                            />
                        </View>

                        <View style={styles.modalButtons}>
                            <TouchableOpacity
                                style={styles.modalCancelButton}
                                onPress={() => {
                                    setCreateModalVisible(false);
                                    setNewZoneNum('');
                                }}
                                disabled={isCreating}
                            >
                                <Text style={styles.modalCancelText}>Cancel</Text>
                            </TouchableOpacity>
                            <TouchableOpacity
                                style={styles.modalCreateButton}
                                onPress={handleCreate}
                                disabled={isCreating}
                            >
                                {isCreating ? (
                                    <ActivityIndicator size="small" color="#fff" />
                                ) : (
                                    <Text style={styles.modalCreateText}>Create</Text>
                                )}
                            </TouchableOpacity>
                        </View>
                    </View>
                </KeyboardAvoidingView>
            </Modal>

            {/* Loading overlay when refreshing */}
            {isFetching && !isLoading && (
                <View style={styles.fetchingOverlay}>
                    <ActivityIndicator size="small" color="#007AFF" />
                    <Text style={styles.fetchingText}>Updating...</Text>
                </View>
            )}

            <FlatList
                data={zones || []}
                renderItem={renderZone}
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

            {/* Floating Add Button */}
            <TouchableOpacity
                style={styles.fab}
                onPress={() => setCreateModalVisible(true)}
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
    cardContent: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 16,
        gap: 12,
    },
    iconContainer: {
        width: 36,
        height: 36,
        borderRadius: 18,
        backgroundColor: isDark ? '#333' : '#e8f4fd',
        justifyContent: 'center',
        alignItems: 'center',
    },
    zoneName: {
        fontSize: 16,
        fontWeight: '600',
        color: isDark ? '#fff' : '#1a1a1a',
        flex: 1,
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

    // Delete Button
    deleteButton: {
        padding: 8,
        borderRadius: 8,
        backgroundColor: isDark ? '#2c1e1e' : '#ffeeee',
    },

    // Delete Modal
    modalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0, 0, 0, 0.5)',
        justifyContent: 'center',
        alignItems: 'center',
        padding: 20,
    },
    modalContent: {
        backgroundColor: isDark ? '#1c1c1e' : '#fff',
        borderRadius: 16,
        padding: 24,
        width: '100%',
        maxWidth: 340,
        alignItems: 'center',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.25,
        shadowRadius: 10,
        elevation: 10,
    },
    modalHeader: {
        alignItems: 'center',
        marginBottom: 12,
        gap: 12,
    },
    warningIconContainer: {
        width: 48,
        height: 48,
        borderRadius: 24,
        backgroundColor: isDark ? '#3a1a1a' : '#ffebeb',
        justifyContent: 'center',
        alignItems: 'center',
    },
    modalTitle: {
        fontSize: 20,
        fontWeight: '700',
        color: isDark ? '#fff' : '#1a1a1a',
    },
    modalMessage: {
        fontSize: 15,
        color: isDark ? '#999' : '#666',
        textAlign: 'center',
        marginBottom: 24,
        lineHeight: 22,
    },
    modalButtons: {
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

    // Create Modal Styles
    inputContainer: {
        width: '100%',
        marginBottom: 24,
    },
    inputLabel: {
        fontSize: 14,
        fontWeight: '500',
        color: isDark ? '#999' : '#666',
        marginBottom: 8,
        marginLeft: 4,
    },
    input: {
        backgroundColor: isDark ? '#2c2c2e' : '#f0f0f0',
        borderRadius: 10,
        paddingHorizontal: 16,
        paddingVertical: 12,
        fontSize: 16,
        color: isDark ? '#fff' : '#1a1a1a',
    },
    modalCreateButton: {
        flex: 1,
        paddingVertical: 12,
        borderRadius: 10,
        backgroundColor: '#007AFF',
        alignItems: 'center',
    },
    modalCreateText: {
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
});
