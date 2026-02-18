import { Ionicons } from '@expo/vector-icons';
import * as MediaLibrary from 'expo-media-library';
import * as Print from 'expo-print';
import React, { useRef, useState } from 'react';
import {
    ActivityIndicator,
    Dimensions,
    Modal,
    ScrollView,
    StyleSheet,
    Switch,
    Text,
    TextInput,
    TouchableOpacity,
    useColorScheme,
    View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { captureRef } from 'react-native-view-shot';
import { AddressDetail, ShipmentDetail } from '../store/api/shipmentApi';

// A4 ratio: 210mm x 297mm ≈ 1:1.414
const REPORT_WIDTH = 595; // points (A4 width at 72dpi)
const REPORT_HEIGHT = 842;

interface ShipmentBillProps {
    visible: boolean;
    onClose: () => void;
    shipment: ShipmentDetail;
}

// Bill Page Component
function BillPage({
    shipment,
    billTo,
    showPaidMark,
    customAmount,
}: {
    shipment: ShipmentDetail;
    billTo: string;
    showPaidMark: boolean;
    customAmount: string;
}) {
    const shipmentItemList = shipment.shipmentItemList || [];
    const boxes = shipment.boxes || [];
    const charges = shipment.charges || [];
    const shipperAddressDetail = shipment.shipperAddressDetail || ({} as AddressDetail);
    const receiverAddressDetail = shipment.receiverAddressDetail || ({} as AddressDetail);
    const shipmentId = shipment.shipmentId || shipment._id;
    const costData = shipment.costData;

    // Calculate Totals
    const chargesTotal = charges.reduce((acc, ch) => acc + (Number(ch.amount) || 0), 0);
    const customShipping = Number(customAmount) || 0;
    const totalAmount = shipment.totalAmount || 0;

    const displayShipping = customAmount ? customShipping : (costData?.shippingCost || 0);
    const displayGoGreen = !customAmount && costData ? ((costData as any).goGreen || 0) : 0;
    const grandTotal = customAmount
        ? customShipping + chargesTotal
        : totalAmount;

    return (
        <View style={reportStyles.page}>
            {/* PAID Watermark */}
            {showPaidMark && (
                <View style={reportStyles.watermarkContainer}>
                    <Text style={reportStyles.watermarkText}>PAID</Text>
                </View>
            )}

            {/* Header: Shipment ID and Date */}
            <View style={reportStyles.headerRow}>
                <Text style={reportStyles.headerTitle}>{shipmentId}</Text>
                <Text style={reportStyles.headerTitle}>{new Date().toISOString().substring(0, 10)}</Text>
            </View>

            {/* Bill To / Ship To */}
            <View style={reportStyles.addressSection}>
                {/* Bill To */}
                <View style={[reportStyles.addressCol, { borderRightWidth: 1, borderRightColor: '#000', paddingRight: 10 }]}>
                    <Text style={reportStyles.sectionHeader}>BILL TO</Text>
                    <Text style={reportStyles.addressText}>
                        {billTo ? billTo : (shipperAddressDetail.name || '')}
                    </Text>
                </View>

                {/* Ship To */}
                <View style={[reportStyles.addressCol, { paddingLeft: 10 }]}>
                    <Text style={reportStyles.sectionHeader}>SHIP TO</Text>
                    <Text style={reportStyles.addressText}>{receiverAddressDetail.name || ''}</Text>
                    <Text style={reportStyles.addressText}>{receiverAddressDetail.address || ''}</Text>
                    {receiverAddressDetail.address2 ? <Text style={reportStyles.addressText}>{receiverAddressDetail.address2}</Text> : null}
                    {receiverAddressDetail.address3 ? <Text style={reportStyles.addressText}>{receiverAddressDetail.address3}</Text> : null}

                    <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
                        {[receiverAddressDetail.district, receiverAddressDetail.city].filter(Boolean).map((part, i) => (
                            <Text key={i} style={reportStyles.addressText}>{part}, </Text>
                        ))}
                        <Text style={reportStyles.addressText}>{receiverAddressDetail.stateProvince}</Text>
                    </View>

                    <View style={{ flexDirection: 'row' }}>
                        <Text style={reportStyles.addressText}>{receiverAddressDetail.country}</Text>
                        {receiverAddressDetail.postalcode ? <Text style={reportStyles.addressText}>, {receiverAddressDetail.postalcode}</Text> : null}
                    </View>

                    {receiverAddressDetail.phone ? <Text style={reportStyles.addressText}>{receiverAddressDetail.phone}</Text> : null}
                    {receiverAddressDetail.email ? <Text style={reportStyles.addressText}>{receiverAddressDetail.email}</Text> : null}
                </View>
            </View>

            {/* Box List */}
            <View style={reportStyles.listSection}>
                <Text style={reportStyles.sectionHeader}>BOX LIST</Text>
                {boxes.map((box, bi) => (
                    <View key={bi} style={reportStyles.listRow}>
                        <Text style={[reportStyles.listText, { width: 80 }]}>BOX {bi + 1}</Text>
                        <Text style={[reportStyles.listText, { width: 80 }]}>{box.id}</Text>
                        <Text style={[reportStyles.listText, { width: 150 }]}>{box.length}x{box.width}x{box.height} cm</Text>
                        <Text style={[reportStyles.listText, { width: 80 }]}>{box.weight} kg</Text>
                    </View>
                ))}
            </View>

            {/* Charges List */}
            <View style={reportStyles.listSection}>
                <Text style={reportStyles.sectionHeader}>CHARGES LIST</Text>
                {charges.map((ch, ci) => (
                    <View key={ci} style={reportStyles.listRow}>
                        <Text style={[reportStyles.listText, { width: 30 }]}>{ci + 1}</Text>
                        <Text style={[reportStyles.listText, { width: 300 }]}>{ch.name}</Text>
                        <Text style={[reportStyles.listText, { width: 100 }]}>{ch.amount} THB</Text>
                    </View>
                ))}
            </View>

            {/* Totals Section */}
            <View style={reportStyles.totalsSection}>
                <View style={{ flex: 1 }} />
                <View style={{ flex: 1 }}>
                    {/* Custom Amount Case */}
                    {customAmount ? (
                        <>
                            <View style={reportStyles.totalRow}>
                                <Text style={reportStyles.totalLabel}>Shipping</Text>
                                <Text style={reportStyles.totalValue}>
                                    {customShipping} <Text style={{ fontSize: 13, fontWeight: 'normal' }}>THB</Text>
                                </Text>
                            </View>
                        </>
                    ) : (
                        /* Default Logic Case */
                        costData && (
                            <>
                                <View style={reportStyles.totalRow}>
                                    <Text style={reportStyles.totalLabel}>Shipping</Text>
                                    <Text style={reportStyles.totalValue}>
                                        {costData.shippingCost} <Text style={{ fontSize: 13, fontWeight: 'normal' }}>THB</Text>
                                    </Text>
                                </View>
                                {displayGoGreen > 0 && (
                                    <View style={reportStyles.totalRow}>
                                        <Text style={reportStyles.totalLabel}>Go Green</Text>
                                        <Text style={reportStyles.totalValue}>
                                            {displayGoGreen} <Text style={{ fontSize: 13, fontWeight: 'normal' }}>THB</Text>
                                        </Text>
                                    </View>
                                )}
                            </>
                        )
                    )}

                    <View style={[reportStyles.totalRow, { borderBottomWidth: 1, borderBottomColor: '#000', paddingBottom: 4 }]}>
                        <Text style={reportStyles.totalLabel}>Charges Total</Text>
                        <Text style={reportStyles.totalValue}>
                            {chargesTotal} <Text style={{ fontSize: 13, fontWeight: 'normal' }}>THB</Text>
                        </Text>
                    </View>

                    <View style={[reportStyles.totalRow, { marginTop: 4 }]}>
                        <Text style={reportStyles.grandTotalLabel}>Total</Text>
                        <Text style={reportStyles.grandTotalValue}>
                            {grandTotal.toLocaleString()} <Text style={{ fontSize: 13, fontWeight: 'normal' }}>THB</Text>
                        </Text>
                    </View>
                </View>
            </View>
        </View>
    );
}

export default function ShipmentBill({
    visible,
    onClose,
    shipment
}: ShipmentBillProps) {
    const colorScheme = useColorScheme();
    const isDark = colorScheme === 'dark';
    const [actionLoading, setActionLoading] = useState(false);
    const [statusMessage, setStatusMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
    const reportRef = useRef<View>(null);
    const screenWidth = Dimensions.get('window').width;
    const scale = Math.min((screenWidth - 32) / REPORT_WIDTH, 0.7);

    // Inputs
    const [billTo, setBillTo] = useState('');
    const [showPaidMark, setShowPaidMark] = useState(false);
    const [customAmount, setCustomAmount] = useState('');

    const handlePrint = async () => {
        setActionLoading(true);
        setStatusMessage(null);
        try {
            const boxes = shipment.boxes || [];
            const charges = shipment.charges || [];
            const shipperAddressDetail = shipment.shipperAddressDetail || {} as AddressDetail;
            const receiverAddressDetail = shipment.receiverAddressDetail || {} as AddressDetail;
            const shipmentId = shipment.shipmentId || shipment._id;
            const costData = shipment.costData;

            // Date
            const dateStr = new Date().toISOString().substring(0, 10);

            // Calculate Totals for HTML
            const chargesTotal = charges.reduce((acc, ch) => acc + (Number(ch.amount) || 0), 0);
            const customShipping = Number(customAmount) || 0;
            const totalAmount = shipment.totalAmount || 0;
            const displayShipping = customAmount ? customShipping : (costData?.shippingCost || 0);
            const displayGoGreen = !customAmount && costData ? ((costData as any).goGreen || 0) : 0;
            const grandTotal = customAmount ? customShipping + chargesTotal : totalAmount;

            // Generate Receiver Address HTML parts
            const receiverCity = [receiverAddressDetail.district, receiverAddressDetail.city].filter(Boolean).map(p => `${p}, `).join('');
            const receiverAddress = `
                <div>${receiverAddressDetail.name || ''}</div>
                <div>${receiverAddressDetail.address || ''}</div>
                ${receiverAddressDetail.address2 ? `<div>${receiverAddressDetail.address2}</div>` : ''}
                ${receiverAddressDetail.address3 ? `<div>${receiverAddressDetail.address3}</div>` : ''}
                <div style="display: flex;">${receiverCity}${receiverAddressDetail.stateProvince || ''}</div>
                <div style="display: flex;">
                    ${receiverAddressDetail.country || ''}${receiverAddressDetail.postalcode ? `, ${receiverAddressDetail.postalcode}` : ''}
                </div>
                ${receiverAddressDetail.phone ? `<div>${receiverAddressDetail.phone}</div>` : ''}
                ${receiverAddressDetail.email ? `<div>${receiverAddressDetail.email}</div>` : ''}
            `;

            // Generate Boxes HTML
            const boxesHtml = boxes.map((box, bi) => `
                <div style="display: flex; font-family: 'Courier New', monospace;">
                    <div style="width: 100px;">BOX ${bi + 1}</div>
                    <div style="width: 100px;">${box.id}</div>
                    <div style="width: 200px;">${box.length}x${box.width}x${box.height} cm</div>
                    <div style="width: 100px;">${box.weight} kg</div>
                </div>
            `).join('');

            // Generate Charges HTML
            const chargesHtml = charges.map((ch, ci) => `
                <div style="display: flex;">
                    <div style="width: 30px;">${ci + 1}</div>
                    <div style="width: 300px;">${ch.name}</div>
                    <div style="width: 100px;">${ch.amount} THB</div>
                </div>
            `).join('');

            // Generate Totals HTML
            let totalSectionHtml = '';
            if (customAmount) {
                totalSectionHtml = `
                    <div class="flex justify-between">
                        <div>Shipping</div>
                        <div>${customShipping} <span style="font-size:13px">THB</span></div>
                    </div>
                `;
            } else if (costData) {
                totalSectionHtml = `
                    <div class="flex justify-between">
                        <div>Shipping</div>
                        <div>${costData.shippingCost} <span style="font-size:13px">THB</span></div>
                    </div>
                    ${displayGoGreen > 0 ? `
                    <div class="flex justify-between">
                        <div>Go Green</div>
                        <div>${displayGoGreen} <span style="font-size:13px">THB</span></div>
                    </div>
                    ` : ''}
                `;
            }

            const html = `
            <html>
            <head>
                <style>
                    @page { size: A4; margin: 12mm; }
                    body { font-family: Arial, sans-serif; font-size: 13px; color: #000; margin: 0; padding: 12px; }
                    .flex { display: flex; }
                    .justify-between { justify-content: space-between; }
                    .border-bottom { border-bottom: 1px solid #000; }
                    .border-end { border-right: 1px solid #000; }
                    .text-2xl { font-size: 24px; }
                    .text-xl { font-size: 20px; }
                    .font-semibold { font-weight: 600; }
                    .font-bold { font-weight: 700; }
                    .mb-5 { margin-bottom: 20px; }
                    .pt-5 { padding-top: 20px; }
                    .ps-3 { padding-left: 12px; }
                    .w-full { width: 100%; }
                    .watermark {
                        position: absolute;
                        top: 200px;
                        left: 30%;
                        font-weight: 900;
                        color: #f56565;
                        opacity: 0.7;
                        letter-spacing: 1.2rem;
                        transform: rotate(-40deg);
                        font-size: 3rem;
                        z-index: -1;
                    }
                </style>
            </head>
            <body>
                <div style="position: relative; min-height: 10in;">
                    ${showPaidMark ? '<div class="watermark">PAID</div>' : ''}
                    
                    <div class="flex justify-between border-bottom text-2xl" style="padding-bottom: 8px; margin-bottom: 12px;">
                        <div>${shipmentId}</div>
                        <div>${dateStr}</div>
                    </div>

                    <div class="flex border-bottom" style="padding-bottom: 12px; margin-bottom: 20px;">
                        <div style="flex: 1; padding-right: 12px;" class="border-end">
                            <div class="font-semibold">BILL TO</div>
                            <div style="white-space: pre-wrap;">${billTo ? billTo : (shipperAddressDetail.name || '')}</div>
                        </div>
                        <div style="flex: 1;" class="ps-3">
                            <div class="font-semibold">SHIP TO</div>
                            ${receiverAddress}
                        </div>
                    </div>

                    <div class="border-bottom pt-5" style="padding-bottom: 20px;">
                        <div class="font-semibold">BOX LIST</div>
                        ${boxesHtml}
                    </div>

                    <div class="border-bottom pt-5" style="padding-bottom: 20px;">
                        <div class="font-semibold">CHARGES LIST</div>
                        ${chargesHtml}
                    </div>

                    <div class="flex justify-between" style="margin-top: 50px;">
                        <div style="flex: 1;"></div>
                        <div style="flex: 1;">
                            ${totalSectionHtml}
                            <div class="flex justify-between border-bottom">
                                <div>Charges Total</div>
                                <div>${chargesTotal} <span style="font-size:13px">THB</span></div>
                            </div>
                            <div class="flex justify-between text-xl" style="margin-top: 4px;">
                                <div>Total</div>
                                <div>${grandTotal.toLocaleString()} <span style="font-size:13px">THB</span></div>
                            </div>
                        </div>
                    </div>
                </div>
            </body>
            </html>`;

            await Print.printAsync({ html });
        } catch (error) {
            console.error('Print error:', error);
            setStatusMessage({ type: 'error', text: 'Failed to print bill.' });
        } finally {
            setActionLoading(false);
        }
    };

    const handleSave = async () => {
        setActionLoading(true);
        setStatusMessage(null);
        try {
            const { status } = await MediaLibrary.requestPermissionsAsync(true);
            if (status !== 'granted') {
                setStatusMessage({ type: 'error', text: 'Permission required to save images.' });
                setActionLoading(false);
                return;
            }

            if (reportRef.current) {
                const uri = await captureRef(reportRef, {
                    format: 'png',
                    quality: 1,
                });
                await MediaLibrary.saveToLibraryAsync(uri);
                setStatusMessage({ type: 'success', text: 'Bill saved to gallery!' });
                setTimeout(() => setStatusMessage(null), 3000);
            }
        } catch (error) {
            console.error('Save error:', error);
            setStatusMessage({ type: 'error', text: 'Failed to save bill.' });
        } finally {
            setActionLoading(false);
        }
    };

    return (
        <Modal
            visible={visible}
            animationType="slide"
            presentationStyle="fullScreen"
            onRequestClose={onClose}
        >
            <SafeAreaView style={[styles.container, isDark && styles.containerDark]} edges={['top']}>
                {/* Header */}
                <View style={[styles.header, isDark && styles.headerDark]}>
                    <TouchableOpacity onPress={onClose} style={styles.closeButton}>
                        <Ionicons name="close" size={28} color={isDark ? '#fff' : '#000'} />
                    </TouchableOpacity>
                    <Text style={[styles.title, isDark && styles.titleDark]}>
                        Shipment Bill
                    </Text>
                    <View style={styles.closeButton} />
                </View>

                {/* Settings Panel */}
                <View style={[styles.settingsPanel, isDark && styles.settingsPanelDark]}>
                    <View style={styles.settingRow}>
                        <Text style={[styles.settingLabel, isDark && styles.textDark]}>Bill To:</Text>
                        <TextInput
                            style={[styles.input, isDark && styles.inputDark]}
                            value={billTo}
                            onChangeText={setBillTo}
                            placeholder="Enter Bill To Name"
                            placeholderTextColor={isDark ? '#666' : '#999'}
                        />
                    </View>
                    <View style={styles.settingRow}>
                        <Text style={[styles.settingLabel, isDark && styles.textDark]}>Custom Shipping:</Text>
                        <TextInput
                            style={[styles.input, isDark && styles.inputDark, { width: 100 }]}
                            value={customAmount}
                            onChangeText={setCustomAmount}
                            keyboardType="numeric"
                            placeholder="Amount"
                            placeholderTextColor={isDark ? '#666' : '#999'}
                        />
                    </View>
                    <View style={[styles.settingRow, { justifyContent: 'space-between' }]}>
                        <Text style={[styles.settingLabel, isDark && styles.textDark]}>Show Paid Mark:</Text>
                        <Switch
                            value={showPaidMark}
                            onValueChange={setShowPaidMark}
                            trackColor={{ false: '#767577', true: '#34C759' }}
                            thumbColor={'#f4f3f4'}
                        />
                    </View>
                </View>

                {/* Content */}
                <ScrollView
                    style={styles.scroll}
                    contentContainerStyle={styles.scrollContent}
                    horizontal
                    showsHorizontalScrollIndicator={false}
                >
                    <ScrollView contentContainerStyle={{ alignItems: 'center', paddingVertical: 16 }}>
                        <View style={[styles.reportWrapper, { transform: [{ scale }] }]}>
                            <View ref={reportRef} collapsable={false}>
                                <BillPage
                                    shipment={shipment}
                                    billTo={billTo}
                                    showPaidMark={showPaidMark}
                                    customAmount={customAmount}
                                />
                            </View>
                        </View>
                    </ScrollView>
                </ScrollView>

                {/* Loading Overlay */}
                {actionLoading && (
                    <View style={styles.actionLoadingOverlay}>
                        <ActivityIndicator size="large" color="#fff" />
                    </View>
                )}

                {/* Status Message */}
                {statusMessage && (
                    <View style={[styles.statusBar, statusMessage.type === 'success' ? styles.statusSuccess : styles.statusError]}>
                        <Ionicons
                            name={statusMessage.type === 'success' ? 'checkmark-circle' : 'alert-circle'}
                            size={18}
                            color="#fff"
                        />
                        <Text style={styles.statusText}>{statusMessage.text}</Text>
                    </View>
                )}

                {/* Action Bar */}
                <View style={[styles.actionBar, isDark && styles.actionBarDark]}>
                    <TouchableOpacity style={styles.actionButton} onPress={handleSave} disabled={actionLoading}>
                        <Ionicons name="save-outline" size={24} color="#007AFF" />
                        <Text style={styles.actionText}>Save</Text>
                    </TouchableOpacity>

                    <TouchableOpacity style={styles.actionButton} onPress={handlePrint} disabled={actionLoading}>
                        <Ionicons name="print-outline" size={24} color="#007AFF" />
                        <Text style={styles.actionText}>Print</Text>
                    </TouchableOpacity>
                </View>
            </SafeAreaView>
        </Modal>
    );
}

const reportStyles = StyleSheet.create({
    page: {
        width: REPORT_WIDTH,
        minHeight: REPORT_HEIGHT,
        padding: 24,
        backgroundColor: '#fff',
        position: 'relative',
    },
    watermarkContainer: {
        position: 'absolute',
        top: 200,
        left: '30%',
        zIndex: 0,
        transform: [{ rotate: '-40deg' }],
    },
    watermarkText: {
        fontSize: 48, // ~3rem
        fontWeight: '900',
        color: '#f56565',
        opacity: 0.7,
        letterSpacing: 10,
    },
    headerRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        borderBottomWidth: 1,
        borderBottomColor: '#000',
        paddingBottom: 8,
        marginBottom: 12,
    },
    headerTitle: {
        fontSize: 24,
        color: '#000',
    },
    addressSection: {
        flexDirection: 'row',
        borderBottomWidth: 1,
        borderBottomColor: '#000',
        paddingBottom: 12,
        marginBottom: 20,
    },
    addressCol: {
        flex: 1,
    },
    sectionHeader: {
        fontSize: 16,
        fontWeight: '600',
        color: '#000',
        marginBottom: 4,
    },
    addressText: {
        fontSize: 14,
        color: '#000',
        marginBottom: 2,
    },
    listSection: {
        borderBottomWidth: 1,
        borderBottomColor: '#000',
        paddingTop: 20,
        paddingBottom: 20,
    },
    listRow: {
        flexDirection: 'row',
        marginBottom: 4,
    },
    listText: {
        fontSize: 13,
        color: '#000',
        fontFamily: 'Courier',
    },
    totalsSection: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginTop: 50,
    },
    totalRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginBottom: 2,
    },
    totalLabel: {
        fontSize: 14,
        color: '#000',
    },
    totalValue: {
        fontSize: 14,
        color: '#000',
    },
    grandTotalLabel: {
        fontSize: 20,
        color: '#000',
    },
    grandTotalValue: {
        fontSize: 20,
        color: '#000',
    }
});

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#f2f2f7',
    },
    containerDark: {
        backgroundColor: '#000',
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 16,
        paddingVertical: 12,
        borderBottomWidth: 1,
        borderBottomColor: '#e0e0e0',
        backgroundColor: '#fff',
    },
    headerDark: {
        backgroundColor: '#1c1c1e',
        borderBottomColor: '#333',
    },
    closeButton: {
        width: 40,
        alignItems: 'center',
    },
    title: {
        fontSize: 17,
        fontWeight: '600',
        color: '#000',
    },
    titleDark: {
        color: '#fff',
    },
    // Settings Panel
    settingsPanel: {
        padding: 16,
        backgroundColor: '#fff',
        borderBottomWidth: 1,
        borderBottomColor: '#e0e0e0',
    },
    settingsPanelDark: {
        backgroundColor: '#1c1c1e',
        borderBottomColor: '#333',
    },
    settingRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 12,
    },
    settingLabel: {
        width: 120,
        fontSize: 14,
        color: '#000',
    },
    textDark: {
        color: '#fff',
    },
    input: {
        flex: 1,
        height: 36,
        backgroundColor: '#f2f2f7',
        borderRadius: 8,
        paddingHorizontal: 12,
        fontSize: 14,
        color: '#000',
    },
    inputDark: {
        backgroundColor: '#2c2c2e',
        color: '#fff',
    },
    scroll: {
        flex: 1,
    },
    scrollContent: {
        alignItems: 'center',
        paddingVertical: 16,
    },
    reportWrapper: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.15,
        shadowRadius: 8,
        elevation: 4,
    },
    actionLoadingOverlay: {
        ...StyleSheet.absoluteFillObject,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: 'rgba(0,0,0,0.3)',
        zIndex: 1000,
    },
    statusBar: {
        position: 'absolute',
        bottom: 100,
        left: 20,
        right: 20,
        backgroundColor: '#34C759',
        padding: 12,
        borderRadius: 8,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.25,
        shadowRadius: 4,
        elevation: 5,
        zIndex: 1000,
    },
    statusSuccess: {
        backgroundColor: '#34C759',
    },
    statusError: {
        backgroundColor: '#FF3B30',
    },
    statusText: {
        color: '#fff',
        marginLeft: 8,
        fontSize: 14,
        fontWeight: '600',
    },
    actionBar: {
        flexDirection: 'row',
        justifyContent: 'space-around',
        paddingVertical: 12,
        borderTopWidth: 1,
        borderTopColor: '#e0e0e0',
        backgroundColor: '#fff',
    },
    actionBarDark: {
        backgroundColor: '#1c1c1e',
        borderTopColor: '#333',
    },
    actionButton: {
        alignItems: 'center',
        paddingHorizontal: 20,
    },
    actionText: {
        fontSize: 12,
        color: '#007AFF',
        marginTop: 4,
    },
});
