import { useColorScheme } from '@/hooks/use-color-scheme';
import React, { useMemo } from 'react';
import { StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';

export type ShipCode = 'International' | 'Domestic';
export type CustomerType = 'Credit' | 'Cash';
export type PackageType = 'Package' | 'Document';
export type Incoterm = 'DAP' | 'DDP';
export type InternationalCourier = 'DHL' | 'EMS' | 'AIR' | 'SURFACE';
export type DomesticCourier = 'FLASH' | 'EMS';
export type Courier = InternationalCourier | DomesticCourier;

export const INTERNATIONAL_COURIERS: InternationalCourier[] = ['DHL', 'EMS', 'AIR', 'SURFACE'];
export const DOMESTIC_COURIERS: DomesticCourier[] = ['FLASH', 'EMS'];

interface ShipmentGeneralDataProps {
    agentRefNo: string;
    onAgentRefNoChange: (text: string) => void;
    shipCode: ShipCode;
    onShipCodeChange: (code: ShipCode) => void;
    courier: Courier;
    onCourierChange: (courier: Courier) => void;
    customerType: CustomerType;
    onCustomerTypeChange: (type: CustomerType) => void;
    cashKeeper: string;
    onCashKeeperChange: (text: string) => void;
    cashLocation: string;
    onCashLocationChange: (text: string) => void;
    packageType: PackageType;
    onPackageTypeChange: (type: PackageType) => void;
    incoterm: Incoterm;
    onIncotermChange: (type: Incoterm) => void;
    disabled?: boolean;
}

export default function ShipmentGeneralData({
    agentRefNo,
    onAgentRefNoChange,
    shipCode,
    onShipCodeChange,
    courier,
    onCourierChange,
    customerType,
    onCustomerTypeChange,
    cashKeeper,
    onCashKeeperChange,
    cashLocation,
    onCashLocationChange,
    packageType,
    onPackageTypeChange,
    incoterm,
    onIncotermChange,
    disabled = false,
}: ShipmentGeneralDataProps) {
    const colorScheme = useColorScheme();
    const isDark = colorScheme === 'dark';
    const styles = useMemo(() => getStyles(isDark), [isDark]);

    return (
        <View style={[styles.container, disabled && { opacity: 0.6 }]}>
            {/* Agent Ref No */}
            <View style={styles.section}>
                <Text style={styles.label}>Agent Ref No.</Text>
                <TextInput
                    style={[styles.textInput, disabled && styles.disabledInput]}
                    value={agentRefNo}
                    onChangeText={onAgentRefNoChange}
                    placeholder="Enter reference number"
                    placeholderTextColor={isDark ? '#666' : '#999'}
                    maxLength={50}
                    editable={!disabled}
                />
            </View>

            {/* Ship Code Selection */}
            <View style={styles.section}>
                <Text style={styles.label}>Shipment Type</Text>
                <View style={[styles.segmentedControl, disabled && styles.disabledControl]}>
                    <TouchableOpacity
                        style={[
                            styles.segmentButton,
                            shipCode === 'International' && styles.segmentButtonActive,
                        ]}
                        onPress={() => !disabled && onShipCodeChange('International')}
                        activeOpacity={disabled ? 1 : 0.7}
                    >
                        <Text
                            style={[
                                styles.segmentText,
                                shipCode === 'International' && styles.segmentTextActive,
                            ]}
                        >
                            International
                        </Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                        style={[
                            styles.segmentButton,
                            shipCode === 'Domestic' && styles.segmentButtonActive,
                        ]}
                        onPress={() => !disabled && onShipCodeChange('Domestic')}
                        activeOpacity={disabled ? 1 : 0.7}
                    >
                        <Text
                            style={[
                                styles.segmentText,
                                shipCode === 'Domestic' && styles.segmentTextActive,
                            ]}
                        >
                            Domestic
                        </Text>
                    </TouchableOpacity>
                </View>
            </View>

            {/* Courier Selection */}
            <View style={styles.section}>
                <Text style={styles.label}>Courier</Text>
                <View style={[styles.segmentedControl, disabled && styles.disabledControl]}>
                    {(shipCode === 'International' ? INTERNATIONAL_COURIERS : DOMESTIC_COURIERS).map((c) => (
                        <TouchableOpacity
                            key={c}
                            style={[
                                styles.segmentButton,
                                courier === c && styles.segmentButtonActive,
                            ]}
                            onPress={() => !disabled && onCourierChange(c)}
                            activeOpacity={disabled ? 1 : 0.7}
                        >
                            <Text
                                style={[
                                    styles.segmentText,
                                    courier === c && styles.segmentTextActive,
                                ]}
                            >
                                {c}
                            </Text>
                        </TouchableOpacity>
                    ))}
                </View>
            </View>

            {/* Customer Type Selection */}
            <View style={styles.section}>
                <Text style={styles.label}>Customer Type</Text>
                <View style={[styles.segmentedControl, disabled && styles.disabledControl]}>
                    <TouchableOpacity
                        style={[
                            styles.segmentButton,
                            customerType === 'Credit' && styles.segmentButtonActive,
                        ]}
                        onPress={() => !disabled && onCustomerTypeChange('Credit')}
                        activeOpacity={disabled ? 1 : 0.7}
                    >
                        <Text
                            style={[
                                styles.segmentText,
                                customerType === 'Credit' && styles.segmentTextActive,
                            ]}
                        >
                            Credit
                        </Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                        style={[
                            styles.segmentButton,
                            customerType === 'Cash' && styles.segmentButtonActive,
                        ]}
                        onPress={() => !disabled && onCustomerTypeChange('Cash')}
                        activeOpacity={disabled ? 1 : 0.7}
                    >
                        <Text
                            style={[
                                styles.segmentText,
                                customerType === 'Cash' && styles.segmentTextActive,
                            ]}
                        >
                            Cash
                        </Text>
                    </TouchableOpacity>
                </View>
            </View>

            {/* Cash-only fields */}
            {customerType === 'Cash' && (
                <>
                    <View style={styles.section}>
                        <Text style={styles.label}>Cash Keeper *</Text>
                        <TextInput
                            style={[styles.textInput, disabled && styles.disabledInput]}
                            value={cashKeeper}
                            onChangeText={onCashKeeperChange}
                            placeholder="Enter cash keeper name"
                            placeholderTextColor={isDark ? '#666' : '#999'}
                            editable={!disabled}
                        />
                    </View>
                    <View style={styles.section}>
                        <Text style={styles.label}>Cash Location *</Text>
                        <TextInput
                            style={[styles.textInput, disabled && styles.disabledInput]}
                            value={cashLocation}
                            onChangeText={onCashLocationChange}
                            placeholder="Enter cash location"
                            placeholderTextColor={isDark ? '#666' : '#999'}
                            editable={!disabled}
                        />
                    </View>
                </>
            )}

            {/* Package Type Selection */}
            <View style={styles.section}>
                <Text style={styles.label}>Package Type</Text>
                <View style={[styles.segmentedControl, disabled && styles.disabledControl]}>
                    <TouchableOpacity
                        style={[
                            styles.segmentButton,
                            packageType === 'Package' && styles.segmentButtonActive,
                        ]}
                        onPress={() => !disabled && onPackageTypeChange('Package')}
                        activeOpacity={disabled ? 1 : 0.7}
                    >
                        <Text
                            style={[
                                styles.segmentText,
                                packageType === 'Package' && styles.segmentTextActive,
                            ]}
                        >
                            Package
                        </Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                        style={[
                            styles.segmentButton,
                            packageType === 'Document' && styles.segmentButtonActive,
                        ]}
                        onPress={() => !disabled && onPackageTypeChange('Document')}
                        activeOpacity={disabled ? 1 : 0.7}
                    >
                        <Text
                            style={[
                                styles.segmentText,
                                packageType === 'Document' && styles.segmentTextActive,
                            ]}
                        >
                            Document
                        </Text>
                    </TouchableOpacity>
                </View>
            </View>

            {/* Incoterm Selection */}
            <View style={styles.section}>
                <Text style={styles.label}>Incoterm</Text>
                <View style={[styles.segmentedControl, disabled && styles.disabledControl]}>
                    <TouchableOpacity
                        style={[
                            styles.segmentButton,
                            incoterm === 'DAP' && styles.segmentButtonActive,
                        ]}
                        onPress={() => !disabled && onIncotermChange('DAP')}
                        activeOpacity={disabled ? 1 : 0.7}
                    >
                        <Text
                            style={[
                                styles.segmentText,
                                incoterm === 'DAP' && styles.segmentTextActive,
                            ]}
                        >
                            DAP
                        </Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                        style={[
                            styles.segmentButton,
                            incoterm === 'DDP' && styles.segmentButtonActive,
                        ]}
                        onPress={() => !disabled && onIncotermChange('DDP')}
                        activeOpacity={disabled ? 1 : 0.7}
                    >
                        <Text
                            style={[
                                styles.segmentText,
                                incoterm === 'DDP' && styles.segmentTextActive,
                            ]}
                        >
                            DDP
                        </Text>
                    </TouchableOpacity>
                </View>
            </View>
        </View>
    );
}

const getStyles = (isDark: boolean) => StyleSheet.create({
    container: {
        gap: 20,
    },
    section: {
        gap: 8,
    },
    label: {
        fontSize: 14,
        fontWeight: '600',
        color: isDark ? '#999' : '#666',
        marginBottom: 4,
    },
    textInput: {
        backgroundColor: isDark ? '#1c1c1e' : '#fff',
        borderRadius: 12,
        padding: 14,
        fontSize: 16,
        color: isDark ? '#fff' : '#1a1a1a',
        borderWidth: 1,
        borderColor: isDark ? '#333' : '#e0e0e0',
    },
    segmentedControl: {
        flexDirection: 'row',
        backgroundColor: isDark ? '#1c1c1e' : '#e0e0e0',
        borderRadius: 12,
        padding: 4,
    },
    segmentButton: {
        flex: 1,
        paddingVertical: 12,
        borderRadius: 10,
        alignItems: 'center',
    },
    segmentButtonActive: {
        backgroundColor: isDark ? '#3b82f6' : '#007AFF',
    },
    segmentText: {
        fontSize: 15,
        fontWeight: '600',
        color: isDark ? '#999' : '#666',
    },
    segmentTextActive: {
        color: '#fff',
    },
    disabledInput: {
        backgroundColor: isDark ? '#2c2c2e' : '#f0f0f0',
        color: isDark ? '#666' : '#999',
    },
    disabledControl: {
        opacity: 0.6,
    },
});
