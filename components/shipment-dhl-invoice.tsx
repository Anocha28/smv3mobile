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
    TouchableOpacity,
    useColorScheme,
    View
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { captureRef } from 'react-native-view-shot';

// A4 ratio: 210mm x 297mm ≈ 1:1.414
const INVOICE_WIDTH = 595; // points (A4 width at 72dpi)
const INVOICE_HEIGHT = 842;

interface AddressInfo {
    company?: string;
    name?: string;
    address?: string;
    address2?: string;
    address3?: string;
    city?: string;
    district?: string;
    stateProvince?: string;
    country?: string;
    countrycode?: string;
    postalcode?: string;
    phone?: string;
    phonecode?: string;
    email?: string;
}

interface InvoiceItem {
    _id: string;
    name: string;
    thaiName?: string;
    description?: string;
    hsCode?: string;
    manuName?: string;
    manuAddress?: string;
    manuCountry?: string;
    qty: number;
    weight: number;
    price: number;
}

interface InvoiceBox {
    id: string;
    weight: number;
    name: string;
}

interface DhlInvoiceData {
    shipmentId: string;
    shipperName?: string;
    contactName?: string;
    shipperAddressDetail?: AddressInfo;
    receiverAddressDetail?: AddressInfo;
    boxes?: InvoiceBox[];
    shipmentItemList?: InvoiceItem[];
    currency?: string;
    agentDetail?: { name: string; code: string; agentId: string };
    isVplus?: boolean;
    isVplusBKK?: boolean;
    isVplusSXD?: boolean;
    tracking?: string;
    reasonOfExport?: string;
    dutyAndTaxAcct?: string;
    incoterm?: string;
    charges?: Array<{
        name: string;
        amount: number;
        actualAmount: number;
        date: string;
    }>;
}

interface ShipmentDhlInvoiceProps {
    visible: boolean;
    onClose: () => void;
    shipment: DhlInvoiceData;
    isPackingList?: boolean;
    isVplus?: boolean;
    isVplusBKK?: boolean;
    isVplusSXD?: boolean;
}

// Address section component
function AddressBlock({ label, address, contactName }: {
    label: string;
    address?: AddressInfo;
    contactName?: string;
}) {
    if (!address) return null;
    return (
        <View style={invoiceStyles.addressBlock}>
            <View style={invoiceStyles.fieldRow}>
                <Text style={invoiceStyles.fieldLabel}>{label}</Text>
                <Text style={invoiceStyles.fieldValue}>{label === 'SHIPPER' ? contactName : address.company || '-'}</Text>
            </View>
            <View style={invoiceStyles.fieldRow}>
                <Text style={invoiceStyles.fieldLabel}>CONTACT</Text>
                <Text style={invoiceStyles.fieldValue}>{label === 'SHIPPER' ? contactName : address.name || '-'}</Text>
            </View>
            <View style={invoiceStyles.fieldRow}>
                <Text style={invoiceStyles.fieldLabel}>ADDRESS</Text>
                <View style={invoiceStyles.fieldValueWrap}>
                    <Text style={invoiceStyles.fieldValue}>{address.address}</Text>
                    {address.address2 ? <Text style={invoiceStyles.fieldValue}>{address.address2}</Text> : null}
                    {address.address3 ? <Text style={invoiceStyles.fieldValue}>{address.address3}</Text> : null}
                    <Text style={invoiceStyles.fieldValue}>
                        {[address.city, address.stateProvince].filter(Boolean).join(', ')}
                    </Text>
                    <Text style={invoiceStyles.fieldValue}>
                        {address.country}, {address.postalcode}
                    </Text>
                </View>
            </View>
            <View style={invoiceStyles.fieldRow}>
                <Text style={invoiceStyles.fieldLabel}>PHONE</Text>
                <Text style={invoiceStyles.fieldValue}>{address.phone || '-'}</Text>
            </View>
            {address.email ? (
                <View style={invoiceStyles.fieldRow}>
                    <Text style={invoiceStyles.fieldLabel}>EMAIL</Text>
                    <Text style={invoiceStyles.fieldValue}>{address.email}</Text>
                </View>
            ) : null}
        </View>
    );
}

// Single invoice page component
function InvoicePage({ shipment, isPackingList, hideHsCode, isVplus }: {
    shipment: DhlInvoiceData;
    isPackingList: boolean;
    hideHsCode: boolean;
    isVplus?: boolean;
}) {
    const items = shipment.shipmentItemList || [];
    const boxes = shipment.boxes || [];
    const currency = shipment.currency || 'USD';

    const netWeight = items.reduce((acc, item) => acc + Number(item.weight), 0);
    const grossWeight = boxes.reduce((acc, item) => acc + Number(item.weight), 0);
    const totalAmount = items.reduce((acc, item) => acc + (Number(item.price) * Number(item.qty)), 0);
    const totalQty = items.reduce((acc, item) => acc + Number(item.qty), 0);
    const totalWeight = items.reduce((acc, item) => acc + Number(item.weight), 0);
    const invDate = new Date().toISOString().substring(0, 10);

    return (
        <View style={invoiceStyles.page}>
            {/* Header */}
            <View style={invoiceStyles.headerRow}>
                <Text style={invoiceStyles.headerText}>
                    {isPackingList ? 'Packing List' : `INVOICE-${shipment.shipmentId}`}
                </Text>
                <Text style={invoiceStyles.headerText}>{shipment.tracking || 'TRACKING'}</Text>
            </View>

            {/* Shipper / Consignee */}
            <View style={[invoiceStyles.addressRow, !isPackingList && invoiceStyles.borderBottom]}>
                <AddressBlock
                    label="SHIPPER"
                    address={shipment.shipperAddressDetail}
                    contactName={shipment.contactName}
                />
                <AddressBlock
                    label="CONSIGNEE"
                    address={shipment.receiverAddressDetail}
                />
            </View>

            {/* Shipment Summary (not for packing list) */}
            {!isPackingList && (
                <View style={invoiceStyles.summaryRow}>
                    <View style={invoiceStyles.summaryCol}>
                        <View style={invoiceStyles.fieldRow}>
                            <Text style={invoiceStyles.fieldLabel}>TOTAL PCS</Text>
                            <Text style={invoiceStyles.fieldValue}>{boxes.length}</Text>
                        </View>
                        <View style={invoiceStyles.fieldRow}>
                            <Text style={invoiceStyles.fieldLabel}>NT WEIGHT</Text>
                            <Text style={invoiceStyles.fieldValue}>{netWeight.toFixed(2)} kg</Text>
                        </View>
                        <View style={invoiceStyles.fieldRow}>
                            <Text style={invoiceStyles.fieldLabel}>GR WEIGHT</Text>
                            <Text style={invoiceStyles.fieldValue}>{grossWeight.toFixed(2)} kg</Text>
                        </View>
                        <View style={invoiceStyles.fieldRow}>
                            <Text style={invoiceStyles.fieldLabel}>INV DATE</Text>
                            <Text style={invoiceStyles.fieldValue}>{invDate}</Text>
                        </View>
                        <View style={invoiceStyles.fieldRow}>
                            <Text style={invoiceStyles.fieldLabel}>REMARK</Text>
                            <Text style={invoiceStyles.fieldValue}>{shipment.agentDetail?.code || '-'}</Text>
                        </View>
                    </View>
                    <View style={invoiceStyles.summaryCol}>
                        <View style={invoiceStyles.fieldRow}>
                            <Text style={invoiceStyles.fieldLabel}>REASON OF EXPORT</Text>
                            <Text style={invoiceStyles.fieldValue}>{shipment.reasonOfExport || '-'}</Text>
                        </View>
                        <View style={invoiceStyles.fieldRow}>
                            <Text style={invoiceStyles.fieldLabel}>TOTAL AMOUNT</Text>
                            <Text style={invoiceStyles.fieldValue}>{totalAmount.toFixed(2)} {currency}</Text>
                        </View>
                        <View style={invoiceStyles.fieldRow}>
                            <Text style={invoiceStyles.fieldLabel}>TOTAL ITEM</Text>
                            <Text style={invoiceStyles.fieldValue}>{items.length}</Text>
                        </View>
                        <View style={invoiceStyles.fieldRow}>
                            <Text style={invoiceStyles.fieldLabel}>TERMS</Text>
                            <Text style={invoiceStyles.fieldValue}>{shipment.incoterm || 'DAP'}</Text>
                        </View>
                        <View style={invoiceStyles.fieldRow}>
                            <Text style={invoiceStyles.fieldLabel}>DUTY/TAXES ACCT</Text>
                            <Text style={invoiceStyles.fieldValue}>{shipment.dutyAndTaxAcct || '-'}</Text>
                        </View>
                    </View>
                </View>
            )}

            {/* Items Table */}
            <View style={invoiceStyles.tableContainer}>
                {/* Table Header */}
                <View style={invoiceStyles.tableHeaderRow}>
                    <Text style={[invoiceStyles.tableHeaderCell, { flex: 0.5 }]}>NO</Text>
                    <Text style={[invoiceStyles.tableHeaderCell, { flex: 3 }]}>DESCRIPTION</Text>
                    <Text style={[invoiceStyles.tableHeaderCell, { flex: 3 }]}>MANUFACTURER</Text>
                    <Text style={[invoiceStyles.tableHeaderCell, { flex: 0.8, textAlign: 'center' }]}>COO</Text>
                    <Text style={[invoiceStyles.tableHeaderCell, { flex: 1, textAlign: 'center' }]}>QTY{'\n'}(PK)</Text>
                    <Text style={[invoiceStyles.tableHeaderCell, { flex: 1.2, textAlign: 'center' }]}>NT/GR{'\n'}WT (KG)</Text>
                    <Text style={[invoiceStyles.tableHeaderCell, { flex: 1, textAlign: 'center' }]}>U/P{'\n'}({currency})</Text>
                    <Text style={[invoiceStyles.tableHeaderCell, { flex: 1, textAlign: 'center' }]}>AMT{'\n'}({currency})</Text>
                </View>

                {/* Table Rows */}
                {items.map((itm, idx) => (
                    <View key={itm._id} style={invoiceStyles.tableRow}>
                        <Text style={[invoiceStyles.tableCell, { flex: 0.5 }]}>{idx + 1}</Text>
                        <View style={[invoiceStyles.tableCellWrap, { flex: 3 }]}>
                            <Text style={invoiceStyles.tableCell}>{itm.name}</Text>
                            {itm.thaiName ? <Text style={invoiceStyles.tableCellSmall}>{itm.thaiName}</Text> : null}
                            {itm.description ? <Text style={invoiceStyles.tableCellSmall}>{itm.description}</Text> : null}
                            {itm.hsCode && !hideHsCode ? <Text style={invoiceStyles.tableCellSmall}>HS Code:{itm.hsCode}</Text> : null}
                        </View>
                        <View style={[invoiceStyles.tableCellWrap, { flex: 3 }]}>
                            <Text style={invoiceStyles.tableCell}>{itm.manuName || ''}</Text>
                            {itm.manuAddress ? <Text style={invoiceStyles.tableCellSmall}>{itm.manuAddress}</Text> : null}
                        </View>
                        <Text style={[invoiceStyles.tableCell, { flex: 0.8, textAlign: 'center' }]}>{itm.manuCountry || ''}</Text>
                        <Text style={[invoiceStyles.tableCell, { flex: 1, textAlign: 'center' }]}>{itm.qty}</Text>
                        <View style={[invoiceStyles.tableCellWrap, { flex: 1.2, alignItems: 'center' }]}>
                            <Text style={invoiceStyles.tableCell}>{Number(itm.weight).toFixed(2)}</Text>
                            <Text style={invoiceStyles.tableCell}>{Number(itm.weight).toFixed(2)}</Text>
                        </View>
                        <Text style={[invoiceStyles.tableCell, { flex: 1, textAlign: 'center' }]}>{Number(itm.price).toFixed(2)}</Text>
                        <Text style={[invoiceStyles.tableCell, { flex: 1, textAlign: 'center' }]}>{(Number(itm.price) * Number(itm.qty)).toFixed(2)}</Text>
                    </View>
                ))}

                {/* Total Row */}
                <View style={invoiceStyles.tableTotalRow}>
                    <Text style={[invoiceStyles.tableHeaderCell, { flex: 0.5 }]}></Text>
                    <Text style={[invoiceStyles.tableHeaderCell, { flex: 3 }]}>TOTAL</Text>
                    <Text style={[invoiceStyles.tableHeaderCell, { flex: 3 }]}></Text>
                    <Text style={[invoiceStyles.tableHeaderCell, { flex: 0.8 }]}></Text>
                    <Text style={[invoiceStyles.tableHeaderCell, { flex: 1, textAlign: 'center' }]}>{totalQty}</Text>
                    <Text style={[invoiceStyles.tableHeaderCell, { flex: 1.2, textAlign: 'center' }]}>{totalWeight.toFixed(2)}</Text>
                    <Text style={[invoiceStyles.tableHeaderCell, { flex: 1 }]}></Text>
                    <Text style={[invoiceStyles.tableHeaderCell, { flex: 1, textAlign: 'center' }]}>{totalAmount.toFixed(2)}</Text>
                </View>
            </View>

            {/* Footer (not for packing list) */}
            {!isPackingList && (
                <View style={invoiceStyles.footer}>
                    <View style={invoiceStyles.spacer} />
                    <View style={invoiceStyles.disclaimerSection}>
                        <Text style={invoiceStyles.disclaimerText}>
                            Important notice : DHL does not transport cash, dangerous goods, item restricted by IATA and ICAO or thing we cannot transport safely or legally.
                        </Text>
                        <Text style={invoiceStyles.disclaimerText}>
                            DHLไม่สามารถรับส่งเงินสด วัตถุอันตรายสินค้าต้องห้ามโดยสมาคม IATA เเละ ICAO หรือที่ DHL พิจารณาเเล้วว่าไม่สามารถจัดส่งได้อย่างถูกต้องเเละปลอดภัย
                        </Text>
                        <Text style={invoiceStyles.disclaimerText}>
                            I hereby declare that the above is true and correct to the best of my knowledge.
                        </Text>
                        <Text style={invoiceStyles.disclaimerText}>
                            ข้าพเจ้าขอรับรองว่าการสำแดงข้างต้นเป็นความจริงเเละถูกต้องทุกประการ
                        </Text>
                    </View>

                    <View style={invoiceStyles.signatureSpace} />
                    <View style={invoiceStyles.signatureSection}>
                        <Text style={invoiceStyles.signatureCompany}>
                            {(isVplus || shipment.isVplus) ? 'SIAM MOEI CO.,LTD' : shipment.shipperAddressDetail?.company || ''}
                        </Text>
                        <View style={invoiceStyles.signatureLine} />
                        <Text style={invoiceStyles.signatureLabel}>Sender Signature</Text>
                    </View>
                </View>
            )}
        </View>
    );
}

// Main component
export default function ShipmentDhlInvoice({
    visible,
    onClose,
    shipment,
    isPackingList = false,
    isVplus = false,
}: ShipmentDhlInvoiceProps) {
    const colorScheme = useColorScheme();
    const isDark = colorScheme === 'dark';
    const [actionLoading, setActionLoading] = useState(false);
    const [statusMessage, setStatusMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
    const [hideHsCode, setHideHsCode] = useState(false);
    const invoiceRef = useRef<View>(null);
    const screenWidth = Dimensions.get('window').width;
    const scale = Math.min((screenWidth - 32) / INVOICE_WIDTH, 0.7);


    const handlePrint = async () => {
        setActionLoading(true);
        setStatusMessage(null);
        try {
            const items = shipment.shipmentItemList || [];
            const boxes = shipment.boxes || [];
            const currency = shipment.currency || 'USD';
            const netWeight = items.reduce((acc, item) => acc + Number(item.weight), 0);
            const grossWeight = boxes.reduce((acc, item) => acc + Number(item.weight), 0);
            const totalAmount = items.reduce((acc, item) => acc + (Number(item.price) * Number(item.qty)), 0);
            const totalQty = items.reduce((acc, item) => acc + Number(item.qty), 0);
            const invDate = new Date().toISOString().substring(0, 10);
            const shipper = shipment.shipperAddressDetail;
            const receiver = shipment.receiverAddressDetail;


            const itemRows = items.map((itm, idx) => `
                <tr>
                    <td style="text-align:center">${idx + 1}</td>
                    <td>
                        ${itm.name}
                        ${itm.thaiName ? `<br/><span class="small">${itm.thaiName}</span>` : ''}
                        ${itm.description ? `<br/><span class="small">${itm.description}</span>` : ''}
                        ${itm.hsCode && !hideHsCode ? `<br/><span class="small">HS Code:${itm.hsCode}</span>` : ''}
                    </td>
                    <td>${itm.manuName || ''}<br/><span class="small">${itm.manuAddress || ''}</span></td>
                    <td style="text-align:center">${itm.manuCountry || ''}</td>
                    <td style="text-align:center">${itm.qty}</td>
                    <td style="text-align:center">${Number(itm.weight).toFixed(2)}<br/>${Number(itm.weight).toFixed(2)}</td>
                    <td style="text-align:center">${Number(itm.price).toFixed(2)}</td>
                    <td style="text-align:center">${(Number(itm.price) * Number(itm.qty)).toFixed(2)}</td>
                </tr>
            `).join('');

            const addressHtml = (label: string, addr: AddressInfo | undefined, contact?: string) => {
                if (!addr) return '';
                return `
                    <div class="addr-block">
                        <div class="field-row"><span class="field-label">${label}</span><span>${label === 'SHIPPER' ? contact || '' : addr.company || ''}</span></div>
                        <div class="field-row"><span class="field-label">CONTACT</span><span>${label === 'SHIPPER' ? contact || '' : addr.name || ''}</span></div>
                        <div class="field-row"><span class="field-label">ADDRESS</span><span>
                            ${addr.address || ''}
                            ${addr.address2 ? `<br/>${addr.address2}` : ''}
                            ${addr.address3 ? `<br/>${addr.address3}` : ''}
                            <br/>${[addr.city, addr.stateProvince].filter(Boolean).join(', ')}
                            <br/>${addr.country}, ${addr.postalcode}
                        </span></div>
                        <div class="field-row"><span class="field-label">PHONE</span><span>${addr.phone || '-'}</span></div>
                        ${addr.email ? `<div class="field-row"><span class="field-label">EMAIL</span><span>${addr.email}</span></div>` : ''}
                    </div>
                `;
            };

            const html = `
            <html>
            <head>
                <style>
                    @page { size: A4; margin: 12mm; }
                    body { font-family: 'Courier New', monospace; font-size: 11px; color: #000; margin: 0; padding: 12px; }
                    .header { display: flex; justify-content: space-between; border-bottom: 1px solid #000; font-size: 12px; font-weight: 600; padding-bottom: 4px; }
                    .addr-row { display: flex; border-bottom: ${isPackingList ? 'none' : '1px solid #000'}; }
                    .addr-block { flex: 1; padding: 4px 0; }
                    .field-row { display: flex; margin-bottom: 1px; }
                    .field-label { min-width: 110px; display: inline-block; }
                    .summary-row { display: flex; }
                    .summary-col { flex: 1; padding: 4px 0; }
                    table { width: 100%; border-collapse: collapse; border: 1px solid #000; margin-top: 4px; }
                    th, td { border-bottom: 1px solid #000; padding: 2px 4px; font-size: 11px; vertical-align: top; }
                    th { font-weight: 600; font-size: 12px; }
                    .small { font-size: 9px; color: #444; }
                    .total-row { font-weight: 600; font-size: 12px; }
                    .disclaimer { margin-top: 40px; font-size: 10px; line-height: 1.4; }
                    .signature { margin-top: 40px; font-size: 12px; font-weight: 600; }
                    .sig-line { border-bottom: 1px solid #000; margin: 8px 0 4px 0; width: 200px; }
                </style>
            </head>
            <body>
                <div class="header">
                    <span>${isPackingList ? 'Packing List' : `INVOICE-${shipment.shipmentId}`}</span>
                    <span>${shipment.tracking || 'TRACKING'}</span>
                </div>
                <div class="addr-row">
                    ${addressHtml('SHIPPER', shipper, shipment.contactName)}
                    ${addressHtml('CONSIGNEE', receiver)}
                </div>
                ${!isPackingList ? `
                <div class="summary-row">
                    <div class="summary-col">
                        <div class="field-row"><span class="field-label">TOTAL PCS</span><span>${boxes.length}</span></div>
                        <div class="field-row"><span class="field-label">NT WEIGHT</span><span>${netWeight.toFixed(2)} kg</span></div>
                        <div class="field-row"><span class="field-label">GR WEIGHT</span><span>${grossWeight.toFixed(2)} kg</span></div>
                        <div class="field-row"><span class="field-label">INV DATE</span><span>${invDate}</span></div>
                        <div class="field-row"><span class="field-label">REMARK</span><span>${shipment.agentDetail?.code || '-'}</span></div>
                    </div>
                    <div class="summary-col">
                        <div class="field-row"><span class="field-label">REASON OF EXPORT</span><span>${shipment.reasonOfExport || '-'}</span></div>
                        <div class="field-row"><span class="field-label">TOTAL AMOUNT</span><span>${totalAmount.toFixed(2)} ${currency}</span></div>
                        <div class="field-row"><span class="field-label">TOTAL ITEM</span><span>${items.length}</span></div>
                        <div class="field-row"><span class="field-label">TERMS</span><span>${shipment.incoterm || 'DAP'}</span></div>
                        <div class="field-row"><span class="field-label">DUTY/TAXES ACCT</span><span>${shipment.dutyAndTaxAcct || '-'}</span></div>
                    </div>
                </div>
                ` : ''}
                <table>
                    <thead>
                        <tr>
                            <th>NO</th><th>DESCRIPTION</th><th>MANUFACTURER</th><th>COO</th>
                            <th>QTY<br/>(PK)</th><th>NT/GR<br/>WT (KG)</th><th>U/P<br/>(${currency})</th><th>AMT<br/>(${currency})</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${itemRows}
                        <tr class="total-row">
                            <td></td><td>TOTAL</td><td></td><td></td>
                            <td style="text-align:center">${totalQty}</td>
                            <td style="text-align:center">${netWeight.toFixed(2)}</td>
                            <td></td>
                            <td style="text-align:center">${totalAmount.toFixed(2)}</td>
                        </tr>
                    </tbody>
                </table>
                ${!isPackingList ? `
                <div class="disclaimer">
                    <p>Important notice : DHL does not transport cash, dangerous goods, item restricted by IATA and ICAO or thing we cannot transport safely or legally.</p>
                    <p>DHLไม่สามารถรับส่งเงินสด วัตถุอันตรายสินค้าต้องห้ามโดยสมาคม IATA เเละ ICAO หรือที่ DHL พิจารณาเเล้วว่าไม่สามารถจัดส่งได้อย่างถูกต้องเเละปลอดภัย</p>
                    <p>I hereby declare that the above is true and correct to the best of my knowledge.</p>
                    <p>ข้าพเจ้าขอรับรองว่าการสำแดงข้างต้นเป็นความจริงเเละถูกต้องทุกประการ</p>
                </div>
                <div class="signature">
                    <p>${(isVplus || shipment.isVplus) ? 'SIAM MOEI CO.,LTD' : shipper?.company || ''}</p>
                    <div class="sig-line"></div>
                    <p>Sender Signature</p>
                </div>
                ` : ''}
            </body>
            </html>`;

            await Print.printAsync({ html });
        } catch (error) {
            console.error('Print error:', error);
            setStatusMessage({ type: 'error', text: 'Failed to print invoice.' });
            setTimeout(() => setStatusMessage(null), 3000);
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

            if (invoiceRef.current) {
                const uri = await captureRef(invoiceRef, {
                    format: 'png',
                    quality: 1,
                });
                await MediaLibrary.saveToLibraryAsync(uri);
                setStatusMessage({ type: 'success', text: 'Invoice saved to gallery!' });
                setTimeout(() => setStatusMessage(null), 3000);
            }
        } catch (error) {
            console.error('Save error:', error);
            setStatusMessage({ type: 'error', text: 'Failed to save invoice. Please try again.' });
            setTimeout(() => setStatusMessage(null), 3000);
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
                    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', width: '90%' }}>
                        <Text style={[styles.title, isDark && styles.titleDark]}>
                            {isPackingList ? 'Packing List' : 'DHL Invoice'}
                        </Text>
                        {!isPackingList && (
                            <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 4 }}>
                                <Text style={{ fontSize: 12, marginRight: 8, color: isDark ? '#ddd' : '#666' }}>Hide HS Code</Text>
                                <Switch
                                    value={hideHsCode}
                                    onValueChange={setHideHsCode}
                                    trackColor={{ false: "#767577", true: "#34C759" }}
                                    thumbColor={hideHsCode ? "#fff" : "#f4f3f4"}
                                    ios_backgroundColor="#3e3e3e"
                                    style={{ transform: [{ scaleX: 0.8 }, { scaleY: 0.8 }] }}
                                />
                            </View>
                        )}
                    </View>
                    <View style={styles.closeButton} />
                </View>

                {/* Invoice Content */}
                <ScrollView
                    style={styles.scroll}
                    contentContainerStyle={styles.scrollContent}
                    horizontal
                    showsHorizontalScrollIndicator={false}
                >
                    <ScrollView contentContainerStyle={{ alignItems: 'center', paddingVertical: 16 }}>
                        <View
                            style={[styles.invoiceWrapper, { transform: [{ scale }] }]}
                        >
                            <View
                                ref={invoiceRef}
                                collapsable={false}
                            >
                                <InvoicePage
                                    shipment={shipment}
                                    isPackingList={isPackingList}
                                    hideHsCode={hideHsCode}
                                    isVplus={isVplus}
                                />
                            </View>
                        </View>
                    </ScrollView>
                </ScrollView>

                {/* Action Loading */}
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

// Invoice page styles
const invoiceStyles = StyleSheet.create({
    page: {
        width: INVOICE_WIDTH,
        minHeight: INVOICE_HEIGHT,
        padding: 24,
        backgroundColor: '#fff',
    },
    headerRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        borderBottomWidth: 1,
        borderBottomColor: '#000',
        paddingBottom: 4,
    },
    headerText: {
        fontSize: 10,
        fontWeight: '600',
        color: '#000',
        fontFamily: 'Courier',
    },
    addressRow: {
        flexDirection: 'row',
    },
    borderBottom: {
        borderBottomWidth: 1,
        borderBottomColor: '#000',
    },
    addressBlock: {
        flex: 1,
        paddingVertical: 4,
    },
    fieldRow: {
        flexDirection: 'row',
        marginBottom: 1,
    },
    fieldLabel: {
        width: 100,
        fontSize: 9,
        color: '#000',
        fontFamily: 'Courier',
    },
    fieldValue: {
        flex: 1,
        fontSize: 9,
        color: '#000',
        fontFamily: 'Courier',
    },
    fieldValueWrap: {
        flex: 1,
    },
    summaryRow: {
        flexDirection: 'row',
    },
    summaryCol: {
        flex: 1,
        paddingVertical: 4,
    },
    tableContainer: {
        borderWidth: 1,
        borderColor: '#000',
        marginTop: 4,
    },
    tableHeaderRow: {
        flexDirection: 'row',
        borderBottomWidth: 1,
        borderBottomColor: '#000',
        paddingVertical: 2,
        paddingHorizontal: 4,
    },
    tableHeaderCell: {
        fontSize: 8,
        fontWeight: '600',
        color: '#000',
        fontFamily: 'Courier',
    },
    tableRow: {
        flexDirection: 'row',
        borderBottomWidth: 1,
        borderBottomColor: '#000',
        paddingVertical: 2,
        paddingHorizontal: 4,
    },
    tableCell: {
        fontSize: 8,
        color: '#000',
        fontFamily: 'Courier',
    },
    tableCellSmall: {
        fontSize: 7,
        color: '#444',
        fontFamily: 'Courier',
    },
    tableCellWrap: {
        flexDirection: 'column',
    },
    tableTotalRow: {
        flexDirection: 'row',
        paddingVertical: 2,
        paddingHorizontal: 4,
    },
    footer: {
        marginTop: 'auto',
    },
    spacer: {
        height: 40,
    },
    disclaimerSection: {
        gap: 2,
    },
    disclaimerText: {
        fontSize: 7,
        lineHeight: 11,
        color: '#000',
        fontFamily: 'Courier',
    },
    signatureSpace: {
        height: 40,
    },
    signatureSection: {},
    signatureCompany: {
        fontSize: 10,
        fontWeight: '600',
        color: '#000',
        fontFamily: 'Courier',
    },
    signatureLine: {
        width: 200,
        borderBottomWidth: 1,
        borderBottomColor: '#000',
        marginTop: 8,
        marginBottom: 4,
    },
    signatureLabel: {
        fontSize: 10,
        fontWeight: '600',
        color: '#000',
        fontFamily: 'Courier',
    },
});

// Modal / container styles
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
    scroll: {
        flex: 1,
    },
    scrollContent: {
        alignItems: 'center',
        paddingVertical: 16,
    },
    invoiceWrapper: {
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
        backgroundColor: 'rgba(0,0,0,0.4)',
        zIndex: 20,
    },
    statusBar: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 8,
        paddingHorizontal: 16,
        gap: 6,
    },
    statusSuccess: {
        backgroundColor: '#34C759',
    },
    statusError: {
        backgroundColor: '#FF3B30',
    },
    statusText: {
        color: '#fff',
        fontSize: 14,
        fontWeight: '600',
    },
    actionBar: {
        flexDirection: 'row',
        justifyContent: 'space-around',
        alignItems: 'center',
        paddingVertical: 12,
        paddingBottom: 24,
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
        gap: 4,
        paddingHorizontal: 24,
    },
    actionText: {
        fontSize: 12,
        color: '#007AFF',
        fontWeight: '500',
    },
});
