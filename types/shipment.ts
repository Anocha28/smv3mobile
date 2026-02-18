/**
 * Shipment related type definitions
 * Based on shipmentModel.js
 */

import {
    AddressDetail,
    AgentRef,
    ImageItem,
    ObjectId,
    PackageType,
    SaleRef,
    ShipCode,
    ValueFlag,
} from './common';

// Activity in shipment history
export interface ShipmentActivity {
    date?: string; // ISO date string
    user?: string;
    task?: string;
}

// Box in shipment
export interface ShipmentBox {
    id?: string;
    isOverSize?: boolean;
    isOverWeight?: boolean;
    isScanned?: boolean;
    length?: number;
    width?: number;
    height?: number;
    weight?: number;
    name?: string;
    dmWeight?: number;
}

// Charge in shipment
export interface ShipmentCharge {
    name?: string;
    amount?: number;
    actualAmount?: number;
    date?: string; // ISO date string
}

// Note in shipment
export interface ShipmentNote {
    id?: string;
    date?: string;
    user?: string;
    content?: string;
    showLabel?: boolean;
}

// Tariff calculation for item
export interface ItemTariff {
    foundHsCode?: string;
    adValoremDuty?: number;
    specificDuty?: number;
    reciprocalDuty?: number;
    totalItemDuty?: number;
    note?: string;
}

// Item in shipment
export interface ShipmentItem {
    _id?: string;
    brandName?: string;
    name?: string;
    description?: string;
    hsCode?: string;
    manuAddress?: string;
    manuCountry?: string;
    manuName?: string;
    thaiName?: string;
    mmName?: string;
    price?: number;
    qty?: number;
    weight?: number;
    remark?: string;
    tariff?: ItemTariff;
}

// Weight data
export interface WeightData {
    agentTotalWeight?: number;
    boxTotalWeight?: number;
    itemTotalWeight?: number;
    laserTotalWeight?: number;
    dhlTrackingWeight?: number;
}

// Returned shipment data
export interface ReturnedData {
    tracking?: string;
    shippedDate?: string; // ISO date string
    returnedDate?: string; // ISO date string
    scannedDate?: string; // ISO date string
    weight?: number;
    amount?: number;
    reason?: string;
    point?: string;
    user?: string;
}

// Timeline event
export interface TimelineEvent {
    date?: string; // ISO date string
    user?: string;
}

// Shipment timeline
export interface ShipmentTimeline {
    saved?: TimelineEvent;
    updated?: TimelineEvent;
    shipped?: TimelineEvent;
    scanned?: TimelineEvent;
    delivered?: TimelineEvent;
}

// Location timeline entry
export interface LocationTimelineEntry {
    user?: string;
    location?: string;
    date?: string; // ISO date string
}

// Cost data
export interface CostData {
    usedRate?: string;
    shippingCost?: number;
    agentDiscount?: number;
    onePercentDiscount?: number;
    countryDiscount?: number;
}

// Duty manual update data
export interface DutyManualUpdate {
    status?: boolean;
    originalTHB?: number;
}

// Duty and fees
export interface DutyAndFees {
    dutyApplied?: boolean;
    dutyAppliedDate?: string; // ISO date string
    dutyAmount?: number;
    dutyPaidDate?: string; // ISO date string
    dutyPaid?: boolean;
    dutyPaidBy?: string;
    dutyAmountThb?: number;
    dutyAmountRequestThb?: number;
    customerPaid?: boolean;
    customerPaidBy?: string;
    customerPaidDate?: string; // ISO date string
    imageList?: ImageItem[];
    totalShipmentDuty?: number;
    regulatoryCharge?: number;
    dhlProcessingFee?: number;
    grandTotal?: number;
    grandTotalTHB?: number;
    exchangeRate?: number;
    calculationDate?: string; // ISO date string
    manualUpdated?: DutyManualUpdate;
}

// DHL billing charge
export interface DHLBillingCharge {
    name?: string;
    amount?: number;
}

// DHL billing data
export interface DHLBillingData {
    isBilled?: boolean;
    isPaid?: boolean;
    invoiceNo?: string;
    weight?: number;
    totalAmount?: number;
    chargesList?: DHLBillingCharge[];
}

// DHL account info
export interface DHLAccountInfo {
    payerAccount?: string;
    shipperAccount?: string;
}

// Document in shipment
export interface ShipmentDocument {
    id?: string;
    name?: string;
    content?: string;
}

// Payment list item in shipment
export interface ShipmentPaymentItem {
    id?: ObjectId;
    code?: string;
    amount?: number;
    date?: string; // ISO date string
    method?: string;
}

// Payment status in shipment
export interface ShipmentPayment {
    isPaid?: boolean;
    date?: string; // ISO date string
    flag?: ValueFlag;
    amount?: number;
    paymentList?: ShipmentPaymentItem[];
}

// SXD status
export interface SXDStatus {
    isSent?: boolean;
    isRemoved?: boolean;
    note?: string;
}

// Main Shipment interface
export interface Shipment {
    _id: ObjectId;

    // References
    sale?: SaleRef;
    agent?: AgentRef;
    shipperDetail?: AddressDetail;
    receiverDetail?: AddressDetail;

    // Basic info
    contactName?: string;
    shipperName?: string;
    courier?: string;
    currency?: string;
    customerType?: string;
    tracking?: string;
    agentRefNo?: string;
    bankAssociate?: string;
    incoterm?: string;

    // History
    activities?: ShipmentActivity[];

    // Preshipment
    shipmentId: string;
    shipCode: ShipCode;
    packageType: PackageType;
    attachFileList?: string[];
    totalBoxQty?: number;
    boxes?: ShipmentBox[];
    charges?: ShipmentCharge[];
    dhlAccount?: DHLAccountInfo;
    imageList?: ImageItem[];
    notes?: ShipmentNote[];
    shipmentItemList?: ShipmentItem[];
    weightData?: WeightData;
    returnedData?: ReturnedData[];

    // Timeline
    shipmentTimeline?: ShipmentTimeline;
    locationTimeline?: LocationTimelineEntry[];

    // Amounts
    totalAmount: number;
    costData?: CostData;
    dutyAndFees?: DutyAndFees;
    dhlBillingData?: DHLBillingData;

    // Other
    documents?: ShipmentDocument[];
    payment?: ShipmentPayment;
    shipperVat?: string;
    receiverVat?: string;
    dhlStatus?: string;
    draftCode?: string;
    reasonOfExport?: string;
    dutyAndTaxAcct?: string;
    noDhlApi?: boolean;
    combinedTo?: string;
    isCombineShipment?: boolean;
    combineShipmentList?: any[];
    sxd?: SXDStatus;

    // Timestamps
    createdAt?: string;
    updatedAt?: string;
    __v?: number;
}

// Shipment list response
export interface ShipmentListResponse {
    listShipment: Shipment[];
    listPage: number;
    listPageTotal: number;
    listShipmentTotal: number;
}

// Draft interface
export interface Draft {
    _id: ObjectId;
    code: string;
    imageList?: ImageItem[];
    note?: string;
    location?: string;
    createdBy?: string;
    updatedBy?: string;
    createdEmail?: string;
    createdAt?: string; // ISO date string
    shipmentCode?: string;
}
