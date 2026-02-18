import { useColorScheme } from '@/hooks/use-color-scheme';
import { useGetAttachFilesQuery } from '@/store/api/attachFileApi';
import { Ionicons } from '@expo/vector-icons';
import React, { useMemo, useState } from 'react';
import {
    ActivityIndicator,
    Modal,
    ScrollView,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from 'react-native';

interface ShipmentAttachFileProps {
    files: string[];
    onChange: (files: string[]) => void;
}

export default function ShipmentAttachFile({ files, onChange }: ShipmentAttachFileProps) {
    const colorScheme = useColorScheme();
    const isDark = colorScheme === 'dark';
    const styles = useMemo(() => getStyles(isDark), [isDark]);

    const { data: availableFiles = [], isLoading } = useGetAttachFilesQuery();
    const [showModal, setShowModal] = useState(false);

    const handleSelectFile = (fileName: string) => {
        if (!files.includes(fileName)) {
            onChange([...files, fileName]);
        }
        setShowModal(false);
    };

    const handleRemoveFile = (index: number) => {
        onChange(files.filter((_, i) => i !== index));
    };

    return (
        <View style={styles.container}>
            {/* Header */}
            <View style={styles.header}>
                <Text style={styles.headerTitle}>Attached Files</Text>
                <Text style={styles.headerCount}>{files.length}</Text>
            </View>

            {/* File List */}
            {files.length === 0 ? (
                <Text style={styles.emptyText}>No files attached</Text>
            ) : (
                files.map((file, index) => (
                    <View key={index} style={styles.fileCard}>
                        <View style={styles.fileInfo}>
                            <Ionicons name="document-text-outline" size={20} color={isDark ? '#aaa' : '#666'} />
                            <Text style={styles.fileName}>{file}</Text>
                        </View>
                        <TouchableOpacity onPress={() => handleRemoveFile(index)} style={styles.removeBtn}>
                            <Ionicons name="trash-outline" size={18} color="#FF3B30" />
                        </TouchableOpacity>
                    </View>
                ))
            )}

            {/* Add Button */}
            <TouchableOpacity style={styles.addButton} onPress={() => setShowModal(true)}>
                <Ionicons name="add-circle-outline" size={20} color="#007AFF" />
                <Text style={styles.addButtonText}>Attach File</Text>
            </TouchableOpacity>

            {/* Selection Modal */}
            <Modal
                visible={showModal}
                transparent
                animationType="slide"
                onRequestClose={() => setShowModal(false)}
            >
                <View style={styles.modalOverlay}>
                    <View style={styles.modalContent}>
                        <View style={styles.modalHeader}>
                            <Text style={styles.modalTitle}>Select File</Text>
                            <TouchableOpacity onPress={() => setShowModal(false)}>
                                <Text style={styles.modalClose}>Close</Text>
                            </TouchableOpacity>
                        </View>

                        {isLoading ? (
                            <ActivityIndicator style={{ marginTop: 20 }} />
                        ) : (
                            <ScrollView showsVerticalScrollIndicator>
                                {availableFiles.map((file) => (
                                    <TouchableOpacity
                                        key={file._id}
                                        style={styles.fileOption}
                                        onPress={() => handleSelectFile(file.name)}
                                    >
                                        <Ionicons name="document-outline" size={20} color={isDark ? '#fff' : '#333'} />
                                        <Text style={styles.fileOptionName}>{file.name}</Text>
                                        {files.includes(file.name) && (
                                            <Ionicons name="checkmark-circle" size={20} color="#34C759" />
                                        )}
                                    </TouchableOpacity>
                                ))}
                                {availableFiles.length === 0 && (
                                    <Text style={styles.emptyText}>No available files found</Text>
                                )}
                            </ScrollView>
                        )}
                    </View>
                </View>
            </Modal>
        </View>
    );
}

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
    headerCount: {
        fontSize: 14,
        fontWeight: '600',
        color: isDark ? '#aaa' : '#666',
        backgroundColor: isDark ? '#333' : '#f0f0f0',
        paddingHorizontal: 8,
        paddingVertical: 2,
        borderRadius: 12,
        overflow: 'hidden',
    },
    emptyText: {
        fontSize: 14,
        color: isDark ? '#666' : '#999',
        textAlign: 'center',
        paddingVertical: 12,
    },
    fileCard: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        backgroundColor: isDark ? '#2c2c2e' : '#f8f9fa',
        padding: 12,
        borderRadius: 10,
    },
    fileInfo: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
        flex: 1,
    },
    fileName: {
        fontSize: 14,
        color: isDark ? '#fff' : '#1a1a1a',
        fontWeight: '500',
    },
    removeBtn: {
        padding: 4,
    },
    addButton: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 6,
        paddingVertical: 12,
        borderRadius: 10,
        borderWidth: 1,
        borderColor: '#007AFF',
        borderStyle: 'dashed',
    },
    addButtonText: {
        fontSize: 14,
        fontWeight: '600',
        color: '#007AFF',
    },
    modalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.5)',
        justifyContent: 'flex-end',
    },
    modalContent: {
        backgroundColor: isDark ? '#1c1c1e' : '#fff',
        borderTopLeftRadius: 20,
        borderTopRightRadius: 20,
        height: '60%',
        padding: 16,
    },
    modalHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 16,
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
    fileOption: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 14,
        paddingHorizontal: 16,
        borderRadius: 10,
        marginBottom: 8,
        backgroundColor: isDark ? '#2c2c2e' : '#f5f5f5',
        gap: 10,
    },
    fileOptionName: {
        fontSize: 15,
        fontWeight: '500',
        color: isDark ? '#fff' : '#1a1a1a',
        flex: 1,
    },
});
