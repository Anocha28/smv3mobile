import { useColorScheme } from '@/hooks/use-color-scheme';
import React, { useEffect, useMemo, useState } from 'react';
import {
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from 'react-native';

interface ShipmentNameFieldsProps {
    agentName: string;
    shipperAddressName: string;
    bankAssociate: string;
    shipperName: string;
    onShipperNameChange: (value: string) => void;
    contactName: string;
    onContactNameChange: (value: string) => void;
}

export default function ShipmentNameFields({
    agentName,
    shipperAddressName,
    bankAssociate,
    shipperName,
    onShipperNameChange,
    contactName,
    onContactNameChange,
}: ShipmentNameFieldsProps) {
    const colorScheme = useColorScheme();
    const isDark = colorScheme === 'dark';
    const styles = useMemo(() => getStyles(isDark), [isDark]);

    const [shipperChoice, setShipperChoice] = useState<'agent' | 'shipper' | 'other'>('agent');
    const [contactChoice, setContactChoice] = useState<'bankAssociate' | 'other'>('bankAssociate');

    // Auto-set shipperName based on choice
    useEffect(() => {
        if (shipperChoice === 'agent') {
            onShipperNameChange(agentName);
        } else if (shipperChoice === 'shipper') {
            onShipperNameChange(shipperAddressName);
        } else {
            onShipperNameChange('');
        }
    }, [shipperChoice, agentName, shipperAddressName]);

    // Auto-set contactName based on choice
    useEffect(() => {
        if (contactChoice === 'bankAssociate') {
            onContactNameChange(bankAssociate);
        } else {
            onContactNameChange('');
        }
    }, [contactChoice, bankAssociate]);

    return (
        <View style={styles.container}>
            {/* Shipper Name */}
            <View style={styles.fieldGroup}>
                <Text style={styles.label}>Shipper Name</Text>
                <View style={styles.choiceRow}>
                    <TouchableOpacity
                        style={[styles.choiceBtn, shipperChoice === 'agent' && styles.choiceBtnActive]}
                        onPress={() => setShipperChoice('agent')}
                    >
                        <Text style={[styles.choiceBtnText, shipperChoice === 'agent' && styles.choiceBtnTextActive]}>Agent Name</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                        style={[styles.choiceBtn, shipperChoice === 'shipper' && styles.choiceBtnActive]}
                        onPress={() => setShipperChoice('shipper')}
                    >
                        <Text style={[styles.choiceBtnText, shipperChoice === 'shipper' && styles.choiceBtnTextActive]}>Shipper Name</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                        style={[styles.choiceBtn, shipperChoice === 'other' && styles.choiceBtnActive]}
                        onPress={() => setShipperChoice('other')}
                    >
                        <Text style={[styles.choiceBtnText, shipperChoice === 'other' && styles.choiceBtnTextActive]}>Other</Text>
                    </TouchableOpacity>
                </View>
                {shipperChoice === 'other' ? (
                    <TextInput
                        style={styles.textInput}
                        value={shipperName}
                        onChangeText={onShipperNameChange}
                        placeholder="Enter shipper name"
                        placeholderTextColor={isDark ? '#555' : '#aaa'}
                    />
                ) : (
                    <Text style={styles.choiceValue}>{shipperName || '—'}</Text>
                )}
            </View>

            {/* Divider */}
            <View style={styles.divider} />

            {/* Contact Name */}
            <View style={styles.fieldGroup}>
                <Text style={styles.label}>Contact Name</Text>
                <View style={styles.choiceRow}>
                    <TouchableOpacity
                        style={[styles.choiceBtn, contactChoice === 'bankAssociate' && styles.choiceBtnActive]}
                        onPress={() => setContactChoice('bankAssociate')}
                    >
                        <Text style={[styles.choiceBtnText, contactChoice === 'bankAssociate' && styles.choiceBtnTextActive]}>From Agent</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                        style={[styles.choiceBtn, contactChoice === 'other' && styles.choiceBtnActive]}
                        onPress={() => setContactChoice('other')}
                    >
                        <Text style={[styles.choiceBtnText, contactChoice === 'other' && styles.choiceBtnTextActive]}>Other</Text>
                    </TouchableOpacity>
                </View>
                {contactChoice === 'other' ? (
                    <TextInput
                        style={styles.textInput}
                        value={contactName}
                        onChangeText={onContactNameChange}
                        placeholder="Enter contact name"
                        placeholderTextColor={isDark ? '#555' : '#aaa'}
                    />
                ) : (
                    <Text style={styles.choiceValue}>{contactName || '—'}</Text>
                )}
            </View>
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
        gap: 0,
    },
    fieldGroup: {
        gap: 8,
    },
    label: {
        fontSize: 14,
        fontWeight: '600',
        color: isDark ? '#999' : '#666',
    },
    choiceRow: {
        flexDirection: 'row',
        gap: 8,
        flexWrap: 'wrap',
    },
    choiceBtn: {
        paddingVertical: 8,
        paddingHorizontal: 14,
        borderRadius: 20,
        backgroundColor: isDark ? '#2c2c2e' : '#f5f5f5',
        borderWidth: 1,
        borderColor: isDark ? '#444' : '#ddd',
    },
    choiceBtnActive: {
        backgroundColor: '#007AFF',
        borderColor: '#007AFF',
    },
    choiceBtnText: {
        fontSize: 13,
        fontWeight: '500',
        color: isDark ? '#ccc' : '#333',
    },
    choiceBtnTextActive: {
        color: '#fff',
    },
    choiceValue: {
        fontSize: 15,
        color: isDark ? '#fff' : '#1a1a1a',
        paddingVertical: 4,
    },
    textInput: {
        height: 44,
        backgroundColor: isDark ? '#2c2c2e' : '#f8f9fa',
        borderRadius: 10,
        paddingHorizontal: 14,
        fontSize: 15,
        color: isDark ? '#fff' : '#1a1a1a',
        borderWidth: 1,
        borderColor: isDark ? '#444' : '#ddd',
    },
    divider: {
        height: 1,
        backgroundColor: isDark ? '#333' : '#e8e8e8',
        marginVertical: 14,
    },
});
