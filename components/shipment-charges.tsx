import { useColorScheme } from '@/hooks/use-color-scheme';
import { Charge, useGetChargesQuery } from '@/store/api/chargesApi';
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

export interface ShipmentCharge {
    name: string;
    amount: number;
    actualAmount: number;
    date: Date;
    isCustom?: boolean;
}

interface ShipmentChargesProps {
    charges: ShipmentCharge[];
    onChange: (charges: ShipmentCharge[]) => void;
}

export default function ShipmentCharges({ charges, onChange }: ShipmentChargesProps) {
    const colorScheme = useColorScheme();
    const isDark = colorScheme === 'dark';
    const styles = useMemo(() => getStyles(isDark), [isDark]);

    const { data: chargeList = [], isLoading: chargesLoading } = useGetChargesQuery();

    // Modal state
    const [showChargeModal, setShowChargeModal] = useState(false);

    // Form state
    const [editingIndex, setEditingIndex] = useState<number | null>(null);
    const [formName, setFormName] = useState('');
    const [formAmount, setFormAmount] = useState('');
    const [formActualAmount, setFormActualAmount] = useState('');
    const [showForm, setShowForm] = useState(false);
    const [formIsCustom, setFormIsCustom] = useState(false);

    const totalAmount = charges.reduce((sum, c) => sum + c.amount, 0);

    const resetForm = () => {
        setFormName('');
        setFormAmount('');
        setFormActualAmount('');
        setShowForm(false);
        setEditingIndex(null);
        setFormIsCustom(false);
    };

    const handleSelectCharge = (charge: Charge | null) => {
        setShowChargeModal(false);
        if (charge) {
            // API charge — pre-fill name & default amount, show form
            setFormName(charge.name);
            setFormAmount(charge.amount.toString());
            setFormActualAmount(charge.amount.toString());
            setFormIsCustom(false);
        } else {
            // Custom charge
            setFormName('');
            setFormAmount('0');
            setFormActualAmount('0');
            setFormIsCustom(true);
        }
        setEditingIndex(null);
        setShowForm(true);
    };

    const handleAddCharge = () => {
        const amt = parseFloat(formAmount) || 0;
        const actualAmt = parseFloat(formActualAmount) || 0;
        const newCharge: ShipmentCharge = {
            name: formName || 'Custom Charge',
            amount: amt,
            actualAmount: actualAmt,
            date: new Date(),
            isCustom: formIsCustom,
        };
        onChange([...charges, newCharge]);
        resetForm();
    };

    const handleEditCharge = (index: number) => {
        const charge = charges[index];
        setEditingIndex(index);
        setFormName(charge.name);
        setFormAmount(charge.amount.toString());
        setFormActualAmount(charge.actualAmount.toString());
        setFormIsCustom(charge.isCustom ?? false);
        setShowForm(true);
    };

    const handleUpdateCharge = () => {
        if (editingIndex === null) return;
        const amt = parseFloat(formAmount) || 0;
        const actualAmt = parseFloat(formActualAmount) || 0;
        const updated = charges.map((c, i) => {
            if (i !== editingIndex) return c;
            return {
                ...c,
                ...(c.isCustom && { name: formName }),
                amount: amt,
                actualAmount: actualAmt,
            };
        });
        onChange(updated);
        resetForm();
    };

    const handleRemoveCharge = (index: number) => {
        onChange(charges.filter((_, i) => i !== index));
    };

    return (
        <View style={styles.container}>
            {/* Header */}
            <View style={styles.header}>
                <Text style={styles.headerTitle}>Charges</Text>
                <Text style={styles.headerTotal}>
                    Total: {totalAmount.toLocaleString()} ฿
                </Text>
            </View>

            {/* Charge items */}
            {charges.length === 0 && !showForm && (
                <Text style={styles.emptyText}>No charges</Text>
            )}

            {charges.map((charge, index) => (
                <View key={index} style={styles.chargeCard}>
                    <View style={styles.chargeCardHeader}>
                        <View style={styles.chargeInfo}>
                            <Text style={styles.chargeName}>{charge.name}</Text>
                            <Text style={styles.chargeAmount}>
                                Amount: {charge.amount.toLocaleString()} ฿  |  Actual: {charge.actualAmount?.toLocaleString()} ฿
                            </Text>
                        </View>
                        <View style={styles.chargeActions}>
                            <TouchableOpacity
                                onPress={() => handleEditCharge(index)}
                                style={styles.iconBtn}
                            >
                                <Ionicons name="pencil" size={16} color="#007AFF" />
                            </TouchableOpacity>
                            <TouchableOpacity
                                onPress={() => handleRemoveCharge(index)}
                                style={styles.iconBtn}
                            >
                                <Ionicons name="trash" size={16} color="#FF3B30" />
                            </TouchableOpacity>
                        </View>
                    </View>
                </View>
            ))}

            {/* Form */}
            {showForm && (
                <View style={styles.formCard}>
                    <Text style={styles.formTitle}>
                        {editingIndex !== null ? 'Edit Charge' : (formIsCustom ? 'Custom Charge' : formName)}
                    </Text>

                    <View style={styles.formField}>
                        <Text style={styles.formLabel}>Name</Text>
                        <TextInput
                            style={[
                                styles.formInput,
                                !formIsCustom && styles.formInputDisabled,
                            ]}
                            value={formName}
                            onChangeText={setFormName}
                            placeholder="Charge name"
                            placeholderTextColor={isDark ? '#555' : '#aaa'}
                            editable={formIsCustom}
                        />
                    </View>

                    <View style={styles.formRow}>
                        <View style={styles.formFieldFlex}>
                            <Text style={styles.formLabel}>Amount (฿)</Text>
                            <TextInput
                                style={styles.formInput}
                                value={formAmount}
                                onChangeText={setFormAmount}
                                keyboardType="decimal-pad"
                                placeholder="0"
                                placeholderTextColor={isDark ? '#555' : '#aaa'}
                            />
                        </View>
                        <View style={styles.formFieldFlex}>
                            <Text style={styles.formLabel}>Actual Amount (฿)</Text>
                            <TextInput
                                style={styles.formInput}
                                value={formActualAmount}
                                onChangeText={setFormActualAmount}
                                keyboardType="decimal-pad"
                                placeholder="0"
                                placeholderTextColor={isDark ? '#555' : '#aaa'}
                            />
                        </View>
                    </View>

                    <View style={styles.formButtonRow}>
                        <TouchableOpacity style={styles.cancelBtn} onPress={resetForm}>
                            <Text style={styles.cancelBtnText}>Cancel</Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                            style={styles.addChargeBtn}
                            onPress={editingIndex !== null ? handleUpdateCharge : handleAddCharge}
                        >
                            <Text style={styles.addChargeBtnText}>
                                {editingIndex !== null ? 'Update' : 'Add to Shipment'}
                            </Text>
                        </TouchableOpacity>
                    </View>
                </View>
            )}

            {/* Add Charge Button */}
            {!showForm && (
                <TouchableOpacity
                    style={styles.addButton}
                    onPress={() => setShowChargeModal(true)}
                >
                    <Ionicons name="add-circle-outline" size={20} color="#007AFF" />
                    <Text style={styles.addButtonText}>Add Charge</Text>
                </TouchableOpacity>
            )}

            {/* Charge Selection Modal */}
            <Modal
                visible={showChargeModal}
                transparent
                animationType="slide"
                onRequestClose={() => setShowChargeModal(false)}
            >
                <View style={styles.modalOverlay}>
                    <View style={styles.modalContent}>
                        <View style={styles.modalHeader}>
                            <Text style={styles.modalTitle}>Select Charge</Text>
                            <TouchableOpacity onPress={() => setShowChargeModal(false)}>
                                <Text style={styles.modalClose}>Close</Text>
                            </TouchableOpacity>
                        </View>

                        {chargesLoading ? (
                            <ActivityIndicator style={{ marginTop: 20 }} />
                        ) : (
                            <ScrollView showsVerticalScrollIndicator>
                                {/* Custom option */}
                                <TouchableOpacity
                                    style={styles.chargeOption}
                                    onPress={() => handleSelectCharge(null)}
                                >
                                    <Text style={styles.chargeOptionName}>Custom charge</Text>
                                    <Text style={styles.chargeOptionDetail}>
                                        Enter name and amount manually
                                    </Text>
                                </TouchableOpacity>

                                {/* Fixed charges first, then non-fixed */}
                                {chargeList
                                    .slice()
                                    .sort((a, b) => (a.isFixed === b.isFixed ? 0 : a.isFixed ? -1 : 1))
                                    .map((c) => (
                                        <TouchableOpacity
                                            key={c._id}
                                            style={styles.chargeOption}
                                            onPress={() => handleSelectCharge(c)}
                                        >
                                            <View style={styles.chargeOptionRow}>
                                                <Text style={styles.chargeOptionName}>{c.name}</Text>
                                                {c.isFixed && (
                                                    <Text style={styles.fixedBadge}>Fixed</Text>
                                                )}
                                            </View>
                                            <Text style={styles.chargeOptionDetail}>
                                                {c.amount.toLocaleString()} ฿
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
    headerTotal: {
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

    // Charge cards
    chargeCard: {
        backgroundColor: isDark ? '#2c2c2e' : '#f8f9fa',
        borderRadius: 10,
        padding: 12,
    },
    chargeCardHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    chargeInfo: {
        flex: 1,
        gap: 2,
    },
    chargeName: {
        fontSize: 14,
        fontWeight: '600',
        color: isDark ? '#fff' : '#1a1a1a',
    },
    chargeAmount: {
        fontSize: 13,
        color: isDark ? '#aaa' : '#666',
    },
    chargeActions: {
        flexDirection: 'row',
        gap: 10,
    },
    iconBtn: {
        padding: 4,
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
    formField: {
        gap: 4,
    },
    formRow: {
        flexDirection: 'row',
        gap: 10,
    },
    formFieldFlex: {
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
    formInputDisabled: {
        opacity: 0.5,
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
    addChargeBtn: {
        flex: 1,
        paddingVertical: 12,
        borderRadius: 10,
        alignItems: 'center',
        backgroundColor: '#007AFF',
    },
    addChargeBtnText: {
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
    chargeOption: {
        paddingVertical: 14,
        paddingHorizontal: 16,
        borderRadius: 10,
        marginBottom: 8,
        backgroundColor: isDark ? '#2c2c2e' : '#f5f5f5',
    },
    chargeOptionRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
    },
    chargeOptionName: {
        fontSize: 15,
        fontWeight: '600',
        color: isDark ? '#fff' : '#1a1a1a',
    },
    chargeOptionDetail: {
        fontSize: 13,
        color: isDark ? '#999' : '#666',
        marginTop: 2,
    },
    fixedBadge: {
        fontSize: 11,
        fontWeight: '600',
        color: '#007AFF',
        backgroundColor: isDark ? '#002855' : '#E8F0FE',
        paddingHorizontal: 8,
        paddingVertical: 2,
        borderRadius: 6,
        overflow: 'hidden',
    },
});
