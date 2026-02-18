import { useColorScheme } from '@/hooks/use-color-scheme';
import { BoxSize, useGetBoxSizesQuery } from '@/store/api/boxSizeApi';
import { ShipmentBox } from '@/store/api/shipmentApi';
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

interface ShipmentBoxListProps {
    boxes: ShipmentBox[];
    onChange: (boxes: ShipmentBox[]) => void;
}

const getBoxId = () => {
    const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
    const l1 = letters[Math.floor(Math.random() * 26)];
    const l2 = letters[Math.floor(Math.random() * 26)];
    const d1 = Math.floor(1 + Math.random() * 9);
    const d2 = Math.floor(1 + Math.random() * 9);
    const d3 = Math.floor(1 + Math.random() * 9);
    const d4 = Math.floor(1 + Math.random() * 9);
    return `${l1}${l2}${d1}${d2}${d3}${d4}`;
};

const calcDmWeight = (l: number, w: number, h: number) =>
    Math.ceil(((l * w * h) / 5000) * 2) / 2;

export default function ShipmentBoxList({ boxes, onChange }: ShipmentBoxListProps) {
    const colorScheme = useColorScheme();
    const isDark = colorScheme === 'dark';
    const styles = useMemo(() => getStyles(isDark), [isDark]);

    const { data: boxSizes = [], isLoading: boxSizesLoading } = useGetBoxSizesQuery();

    // Modal state
    const [showSizeModal, setShowSizeModal] = useState(false);

    // Form state for adding/editing a box
    const [editingBoxId, setEditingBoxId] = useState<string | null>(null);
    const [formName, setFormName] = useState('');
    const [formLength, setFormLength] = useState('');
    const [formWidth, setFormWidth] = useState('');
    const [formHeight, setFormHeight] = useState('');
    const [formWeight, setFormWeight] = useState('');
    const [showForm, setShowForm] = useState(false);

    const totalWeight = boxes.reduce((sum, b) => sum + b.weight, 0);

    const resetForm = () => {
        setFormName('');
        setFormLength('');
        setFormWidth('');
        setFormHeight('');
        setFormWeight('');
        setShowForm(false);
        setEditingBoxId(null);
    };

    const handleSelectBoxSize = (boxSize: BoxSize | null) => {
        setShowSizeModal(false);
        if (boxSize) {
            setFormName(boxSize.name);
            setFormLength(boxSize.length);
            setFormWidth(boxSize.width);
            setFormHeight(boxSize.height);
        } else {
            // Custom
            setFormName('Custom box size');
            setFormLength('0');
            setFormWidth('0');
            setFormHeight('0');
        }
        setFormWeight('0');
        setEditingBoxId(null);
        setShowForm(true);
    };

    const handleAddBox = () => {
        const l = parseFloat(formLength) || 0;
        const w = parseFloat(formWidth) || 0;
        const h = parseFloat(formHeight) || 0;
        const wt = parseFloat(formWeight) || 0;

        const newBox: ShipmentBox = {
            id: getBoxId(),
            name: formName,
            length: l,
            width: w,
            height: h,
            weight: wt,
            dmWeight: calcDmWeight(l, w, h),
            isOverWeight: wt >= 70.5,
            isOverSize: l >= 100.5 || w >= 100.5 || h >= 100.5,
            isScanned: false,
        };

        onChange([...boxes, newBox]);
        resetForm();
    };

    const handleUpdateBox = () => {
        if (!editingBoxId) return;
        const l = parseFloat(formLength) || 0;
        const w = parseFloat(formWidth) || 0;
        const h = parseFloat(formHeight) || 0;
        const wt = parseFloat(formWeight) || 0;

        const updated = boxes.map(b => {
            if (b.id !== editingBoxId) return b;
            return {
                ...b,
                name: formName,
                length: l,
                width: w,
                height: h,
                weight: wt,
                dmWeight: calcDmWeight(l, w, h),
                isOverWeight: wt >= 70.5,
                isOverSize: l >= 100.5 || w >= 100.5 || h >= 100.5,
            };
        });
        onChange(updated);
        resetForm();
    };

    const handleEditBox = (box: ShipmentBox) => {
        setEditingBoxId(box.id);
        setFormName(box.name);
        setFormLength(box.length.toString());
        setFormWidth(box.width.toString());
        setFormHeight(box.height.toString());
        setFormWeight(box.weight.toString());
        setShowForm(true);
    };

    const handleRemoveBox = (id: string) => {
        onChange(boxes.filter(b => b.id !== id));
    };

    const currentDmWeight = calcDmWeight(
        parseFloat(formLength) || 0,
        parseFloat(formWidth) || 0,
        parseFloat(formHeight) || 0,
    );

    return (
        <View style={styles.container}>
            {/* Header */}
            <View style={styles.header}>
                <Text style={styles.headerTitle}>Box List</Text>
                <Text style={styles.headerWeight}>
                    Total: {totalWeight.toFixed(1)} kg
                </Text>
            </View>

            {/* Box items */}
            {boxes.length === 0 && !showForm && (
                <Text style={styles.emptyText}>No box</Text>
            )}

            {boxes.map((box, index) => (
                <View key={box.id} style={styles.boxCard}>
                    <View style={styles.boxCardHeader}>
                        <Text style={styles.boxCardTitle}>
                            #{index + 1} — {box.name}
                        </Text>
                        <View style={styles.boxCardActions}>
                            <TouchableOpacity onPress={() => handleEditBox(box)} style={styles.iconBtn}>
                                <Ionicons name="pencil" size={16} color="#007AFF" />
                            </TouchableOpacity>
                            <TouchableOpacity onPress={() => handleRemoveBox(box.id)} style={styles.iconBtn}>
                                <Ionicons name="trash" size={16} color="#FF3B30" />
                            </TouchableOpacity>
                        </View>
                    </View>
                    <View style={styles.boxCardBody}>
                        <Text style={styles.boxDim}>
                            {box.length} × {box.width} × {box.height} cm
                        </Text>
                        <Text style={styles.boxWeight}>
                            {box.weight} kg | DM: {box.dmWeight} kg
                        </Text>
                    </View>
                    {(box.isOverWeight || box.isOverSize) && (
                        <View style={styles.warningRow}>
                            {box.isOverWeight && (
                                <Text style={styles.warningBadge}>⚠ Overweight</Text>
                            )}
                            {box.isOverSize && (
                                <Text style={styles.warningBadge}>⚠ Oversize</Text>
                            )}
                        </View>
                    )}
                </View>
            ))}

            {/* Form */}
            {showForm && (
                <View style={styles.formCard}>
                    <Text style={styles.formTitle}>
                        {editingBoxId ? 'Edit Box' : formName}
                    </Text>

                    <View style={styles.formRow}>
                        <View style={styles.formField}>
                            <Text style={styles.formLabel}>Length (cm)</Text>
                            <TextInput
                                style={styles.formInput}
                                value={formLength}
                                onChangeText={setFormLength}
                                keyboardType="decimal-pad"
                                placeholder="0"
                                placeholderTextColor={isDark ? '#555' : '#aaa'}
                            />
                        </View>
                        <View style={styles.formField}>
                            <Text style={styles.formLabel}>Width (cm)</Text>
                            <TextInput
                                style={styles.formInput}
                                value={formWidth}
                                onChangeText={setFormWidth}
                                keyboardType="decimal-pad"
                                placeholder="0"
                                placeholderTextColor={isDark ? '#555' : '#aaa'}
                            />
                        </View>
                    </View>

                    <View style={styles.formRow}>
                        <View style={styles.formField}>
                            <Text style={styles.formLabel}>Height (cm)</Text>
                            <TextInput
                                style={styles.formInput}
                                value={formHeight}
                                onChangeText={setFormHeight}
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
                    </View>

                    <View style={styles.dmWeightRow}>
                        <Text style={styles.dmWeightLabel}>Dimension Weight:</Text>
                        <Text style={styles.dmWeightValue}>{currentDmWeight} kg</Text>
                    </View>

                    <View style={styles.formButtonRow}>
                        <TouchableOpacity style={styles.cancelBtn} onPress={resetForm}>
                            <Text style={styles.cancelBtnText}>Cancel</Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                            style={styles.addBoxBtn}
                            onPress={editingBoxId ? handleUpdateBox : handleAddBox}
                        >
                            <Text style={styles.addBoxBtnText}>
                                {editingBoxId ? 'Update Box' : 'Add Box'}
                            </Text>
                        </TouchableOpacity>
                    </View>
                </View>
            )}

            {/* Add Box Button */}
            {!showForm && (
                <TouchableOpacity
                    style={styles.addButton}
                    onPress={() => setShowSizeModal(true)}
                >
                    <Ionicons name="add-circle-outline" size={20} color="#007AFF" />
                    <Text style={styles.addButtonText}>Add Box</Text>
                </TouchableOpacity>
            )}

            {/* Box Size Selection Modal */}
            <Modal
                visible={showSizeModal}
                transparent
                animationType="slide"
                onRequestClose={() => setShowSizeModal(false)}
            >
                <View style={styles.modalOverlay}>
                    <View style={styles.modalContent}>
                        <View style={styles.modalHeader}>
                            <Text style={styles.modalTitle}>Select Box Size</Text>
                            <TouchableOpacity onPress={() => setShowSizeModal(false)}>
                                <Text style={styles.modalClose}>Close</Text>
                            </TouchableOpacity>
                        </View>

                        {boxSizesLoading ? (
                            <ActivityIndicator style={{ marginTop: 20 }} />
                        ) : (
                            <ScrollView showsVerticalScrollIndicator>
                                {/* Custom option */}
                                <TouchableOpacity
                                    style={styles.sizeOption}
                                    onPress={() => handleSelectBoxSize(null)}
                                >
                                    <Text style={styles.sizeOptionName}>Custom box size</Text>
                                    <Text style={styles.sizeOptionDim}>
                                        Enter dimensions manually
                                    </Text>
                                </TouchableOpacity>

                                {boxSizes.map((bs) => (
                                    <TouchableOpacity
                                        key={bs._id}
                                        style={styles.sizeOption}
                                        onPress={() => handleSelectBoxSize(bs)}
                                    >
                                        <Text style={styles.sizeOptionName}>{bs.name}</Text>
                                        <Text style={styles.sizeOptionDim}>
                                            {bs.length} × {bs.width} × {bs.height} cm
                                        </Text>
                                    </TouchableOpacity>
                                ))}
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
    headerWeight: {
        fontSize: 13,
        fontWeight: '600',
        color: isDark ? '#4ade80' : '#16a34a',
    },
    emptyText: {
        fontSize: 14,
        color: isDark ? '#666' : '#999',
        textAlign: 'center',
        paddingVertical: 12,
    },

    // Box cards
    boxCard: {
        backgroundColor: isDark ? '#2c2c2e' : '#f8f9fa',
        borderRadius: 10,
        padding: 12,
        gap: 4,
    },
    boxCardHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    boxCardTitle: {
        fontSize: 14,
        fontWeight: '600',
        color: isDark ? '#fff' : '#1a1a1a',
        flex: 1,
    },
    boxCardActions: {
        flexDirection: 'row',
        gap: 10,
    },
    iconBtn: {
        padding: 4,
    },
    boxCardBody: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    boxDim: {
        fontSize: 13,
        color: isDark ? '#aaa' : '#666',
    },
    boxWeight: {
        fontSize: 13,
        fontWeight: '500',
        color: isDark ? '#ccc' : '#333',
    },
    warningRow: {
        flexDirection: 'row',
        gap: 8,
        marginTop: 4,
    },
    warningBadge: {
        fontSize: 12,
        fontWeight: '600',
        color: '#FF9500',
        backgroundColor: isDark ? '#3a2a00' : '#FFF3E0',
        paddingHorizontal: 8,
        paddingVertical: 2,
        borderRadius: 6,
        overflow: 'hidden',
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
    dmWeightRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingVertical: 4,
        paddingHorizontal: 2,
    },
    dmWeightLabel: {
        fontSize: 13,
        color: isDark ? '#aaa' : '#666',
    },
    dmWeightValue: {
        fontSize: 14,
        fontWeight: '600',
        color: isDark ? '#60a5fa' : '#007AFF',
    },
    formButtonRow: {
        flexDirection: 'row',
        gap: 10,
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
    addBoxBtn: {
        flex: 1,
        paddingVertical: 12,
        borderRadius: 10,
        alignItems: 'center',
        backgroundColor: '#007AFF',
    },
    addBoxBtnText: {
        fontSize: 14,
        fontWeight: '600',
        color: '#fff',
    },

    // Add button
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
        maxHeight: '70%',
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
    sizeOption: {
        paddingVertical: 14,
        paddingHorizontal: 16,
        borderRadius: 10,
        marginBottom: 8,
        backgroundColor: isDark ? '#2c2c2e' : '#f5f5f5',
    },
    sizeOptionName: {
        fontSize: 15,
        fontWeight: '600',
        color: isDark ? '#fff' : '#1a1a1a',
    },
    sizeOptionDim: {
        fontSize: 13,
        color: isDark ? '#999' : '#666',
        marginTop: 2,
    },
});
