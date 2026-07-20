import { apiSlice } from './base';

// Address Detail type (used for shipper and receiver)
export interface AddressDetail {
    addressId?: string;
    email: string;
    phone: string;
    company: string;
    name: string;
    postalcode: string;
    city: string;
    stateProvince: string;
    district: string;
    countrycode: string;
    country: string;
    address: string;
    address2?: string;
    address3?: string;
    phonecode?: string;
}

// Box type
export interface ShipmentBox {
    id: string;
    isOverSize: boolean;
    isOverWeight: boolean;
    isScanned: boolean;
    length: number;
    width: number;
    height: number;
    weight: number;
    name: string;
    dmWeight: number;
}

// Shipment Item type
export interface ShipmentItem {
    _id: string;
    brandName: string;
    name: string;
    description: string;
    hsCode: string;
    manuAddress: string;
    manuCountry: string;
    manuName: string;
    thaiName: string;
    mmName: string;
    price: number;
    qty: number;
    weight: number;
    remark: string;
    tariff?: {
        foundHsCode: string,
        adValoremDuty: number,
        specificDuty: number,
        reciprocalDuty: number,
        totalItemDuty: number,
        note: string
    },
}

// Image type
export interface ShipmentImage {
    id: string;
    name: string;
    image: string;
}

// Timeline event
export interface TimelineEvent {
    date: string;
    user: string;
}

// Shipment Types (for list response - minimal fields)
// Shipment Types (for list response - minimal fields)
export interface ShipmentDetail {
    _id: string;
    // List response uses these field names
    sale?: { name: string; code: string; saleId: string };
    agent?: { name: string; code: string; agentId: string };
    // Detail response uses these field names
    saleDetail?: { name: string; code: string; saleId: string };
    agentDetail?: { name: string; code: string; agentId: string };
    // Address fields (list uses receiverDetail, detail uses receiverAddressDetail)
    receiverDetail?: AddressDetail;
    receiverAddressDetail?: AddressDetail;
    shipperAddressDetail?: AddressDetail;
    courier: string;
    bankAssociate?: string;
    incoterm: string;
    shipmentId: string;
    totalBoxQty: number;
    charges: Array<{
        name: string;
        amount: number;
        actualAmount: number;
        date: string;
    }>;
    weightData: {
        boxTotalWeight: number;
        itemTotalWeight: number;
        dhlTrackingWeight: number;
        agentTotalWeight?: number;
        laserTotalWeight?: number;
    };
    shipmentTimeline: {
        saved?: TimelineEvent;
        updated?: TimelineEvent;
        shipped?: TimelineEvent;
        scanned?: TimelineEvent;
        delivered?: TimelineEvent;
    };
    totalAmount: number;
    payment: {
        isPaid: boolean;
        flag: string;
        amount: number;
        date?: string;
        paymentList?: Array<{
            id: string;
            code: string;
            amount: number;
            date: string;
            method: string;
        }>;
    };
    tracking: string;
    returnDataIsEmpty?: boolean;
    returnedData?: Array<{
        tracking: string;
        shippedDate: string;
        returnedDate: string;
        weight: number;
        amount: number;
        reason: string;
        point?: string;
        user?: string;
    }>;
    pendingPayment?: Array<{
        code?: string;
        amount: number;
    }>;
    // Detail-specific fields
    shipCode?: string;
    customerType?: string;
    packageType?: string;
    currency?: string;
    shipperName?: string;
    contactName?: string;
    agentRefNo?: string;
    draftCode?: string;
    reasonOfExport?: string;
    dutyAndTaxAcct?: string;
    noDhlApi?: boolean;
    isCombineShipment?: boolean;
    combineShipmentList?: string[];
    dhlAccount?: {
        payerAccount: string;
        shipperAccount: string;
    };
    costData?: {
        usedRate: string;
        shippingCost: number;
        agentDiscount: number;
        onePercentDiscount: number;
        countryDiscount: number;
    };
    boxes?: ShipmentBox[];
    shipmentItemList?: ShipmentItem[];
    imageList?: ShipmentImage[];
    notes?: Array<{
        id: string;
        date: string;
        user: string;
        content: string;
        showLabel: boolean;
    }>;
    receiverId?: string;
    shipperId?: string;
    attachFileList?: string[];

    dutyAndFees?: {
        dutyApplied: boolean;
        dutyAppliedDate?: string;
        dutyAmount?: number;
        dutyPaidDate?: string;
        dutyPaid: boolean;
        dutyPaidBy?: string;

        dutyAmountThb?: number;
        dutyAmountRequestThb?: number;

        customerPaid: boolean;
        customerPaidBy?: string;
        customerPaidDate?: string;
        imageList?: Array<{
            id: string;
            name: string;
            image: string;
        }>;

        totalShipmentDuty: number;
        regulatoryCharge: number;
        dhlProcessingFee: number;
        grandTotal: number;
        grandTotalTHB: number;
        exchangeRate: number;
        calculationDate?: string;
        manualUpdated?: {
            status: boolean;
            originalTHB?: number;
        };
    };
    dhlBillingData?: {
        isBilled: boolean;
        isPaid: boolean;
        invoiceNo?: string;
        weight?: number;
        totalAmount?: number;
        chargesList?: Array<{
            name: string;
            amount: number;
        }>;
    };
    documents?: Array<{
        id: string;
        name: string;
        content: string;
    }>;
    isVplus?: boolean;
    isVplusBKK?: boolean;
    isVplusSXD?: boolean;
}

export interface NewShipmentCharge {
    name: string;
    amount: number;
    actualAmount: number;
    date: Date | string;
    isCustom?: boolean;
}

export interface NewShipmentNote {
    id: string;
    user: string;
    content: string;
    date: string;
    showLabel: boolean;
}

export interface NewShipmentImage {
    id: string;
    image: string;
    file: string;
    name?: string;
}

export interface NewShipment {
    agentDetail: { agentId: string; name: string; code: string };
    saleDetail: { saleId: string; name: string; code: string; bankAssociate: string };
    shipCode: string;
    customerType: string;
    packageType: string;
    incoterm: string;
    courier: string;
    currency: string;
    agentRefNo: string;
    cashKeeper?: string;
    cashLocation?: string;
    dhlAccount?: { payerAccount: string; shipperAccount: string };
    shipperAddressDetail: AddressDetail | null;
    receiverAddressDetail: AddressDetail | null;
    receiverId?: string;
    shipperId?: string;
    shipperName: string;
    contactName: string;
    imageList: NewShipmentImage[];
    boxes: ShipmentBox[];
    charges: NewShipmentCharge[];
    shipmentItemList: ShipmentItem[];
    attachFileList: string[];
    notes: NewShipmentNote[];
}

export interface ShipmentListResponse {
    shipmentList: ShipmentDetail[];
    page: number;
    pageTotal: number;
    shipmentTotal: number;
}

// Scan response type
export interface ScanResponse {
    _id: string;
    shipmentId: string;
    tracking: string;
    courier: string;
    scanStatus: string;
    totalBoxQty: number;
    receiverDetail: {
        name: string;
    };
    weightData: {
        boxTotalWeight: number;
        itemTotalWeight: number;
        dhlTrackingWeight: number;
    };
    shipmentTimeline: {
        saved?: { date: string; user: string };
        updated?: { date: string; user: string };
        shipped?: { date: string; user: string };
        scanned?: { date: string; user: string };
    };
    boxes: ShipmentBox[];
    locationTimeline?: Array<{
        location: string;
        date: string;
    }>;
}

// Scanned Shipment Type (for daily scan list)
export interface ScannedShipment {
    shipmentId: string;
    courier: string;
    weightData: {
        boxTotalWeight: number;
    }; // Only need boxTotalWeight for list
    boxes: {
        id: string;
        isScanned: boolean;
    }[];
    totalBoxQty: number;
    tracking: string;
    shipmentTimeline: {
        scanned?: {
            date: string;
            user: string;
        };
    };
    charges: any[];
}

export interface ScanListResponse {
    foundShipments: ScannedShipment[];
    courierData: any[];
}

interface ShipmentListRequest {
    page?: number;
    searchKey?: string;
}

export const shipmentApi = apiSlice.injectEndpoints({
    endpoints: (builder) => ({
        // Shipment list query with pagination and search
        getShipmentList: builder.query<ShipmentListResponse, ShipmentListRequest>({
            query: ({ page = 1, searchKey }) => {
                let url = `/shipment/list?pageNum=${page}`;
                if (searchKey) {
                    url += `&searchKey=${encodeURIComponent(searchKey)}`;
                }
                return url;
            },
            providesTags: ['Shipment'],
        }),

        // Pre-shipment list query (saved/not yet shipped)
        getPreShipmentList: builder.query<ShipmentListResponse, ShipmentListRequest>({
            query: ({ page = 1, searchKey }) => {
                let url = `/shipment/save?pageNum=${page}&pageLimit=20`;
                if (searchKey) {
                    url += `&searchKey=${encodeURIComponent(searchKey)}`;
                }
                return url;
            },
            providesTags: ['Shipment'],
        }),

        // Shipment detail query by ID
        getShipmentDetail: builder.query<ShipmentDetail, string>({
            query: (id) => `/shipment/save/${id}`,
            providesTags: (_result, _error, id) => [{ type: 'Shipment', id }],
        }),

        // Scan shipment mutation. DHL shipments require the tracking scan too, so the
        // backend can verify the label attached to the box belongs to this shipment.
        scanShipment: builder.mutation<
            ScanResponse,
            { barcode: string; tracking?: string; overwriteToken?: string }
        >({
            query: ({ barcode, tracking = '', overwriteToken = '' }) => ({
                url: `/shipment/scan/${barcode}`,
                method: 'POST',
                body: { tracking, overwriteToken },
            }),
            invalidatesTags: ['Shipment'],
        }),

        // Verifies admin credentials and returns a short-lived token allowing ONE
        // scan to complete on the SM label alone (skipping the tracking check).
        verifyScanOverwrite: builder.mutation<
            { overwriteToken: string; adminName?: string },
            { email: string; password: string }
        >({
            query: (credentials) => ({
                url: '/shipment/scan/verify-overwrite',
                method: 'POST',
                body: credentials,
            }),
        }),

        // Save new shipment mutation
        saveShipment: builder.mutation<{ _id: string }, NewShipment>({
            query: (body) => ({
                url: '/shipment/save',
                method: 'POST',
                body,
            }),
            invalidatesTags: ['Shipment'],
        }),

        // Update shipment mutation
        updateShipment: builder.mutation<{ _id: string }, NewShipment & { shipmentId: string }>({
            query: (body) => ({
                url: '/shipment/save',
                method: 'PUT',
                body,
            }),
            invalidatesTags: ['Shipment'],
        }),

        // Delete shipment mutation
        deleteShipment: builder.mutation<void, string>({
            query: (id) => ({
                url: `/shipment/save/${id}`,
                method: 'DELETE',
            }),
            invalidatesTags: ['Shipment'],
        }),

        // Get scanned shipments by date
        getScannedShipments: builder.query<ScanListResponse, string>({
            query: (date) => `/shipment/scan?date=${date}`,
            providesTags: ['Shipment'],
        }),
    }),
});

export const {
    useGetShipmentListQuery,
    useGetPreShipmentListQuery,
    useGetShipmentDetailQuery,
    useScanShipmentMutation,
    useVerifyScanOverwriteMutation,
    useSaveShipmentMutation,
    useUpdateShipmentMutation,
    useDeleteShipmentMutation,
    useGetScannedShipmentsQuery,
} = shipmentApi;

// Helper: Get Courier Color
export const getCourierColor = (courier: string): { background: string; text: string } => {
    const courierUpper = courier?.toUpperCase() || '';
    if (courierUpper === 'DHL') {
        return { background: '#FFCC00', text: '#1a1a1a' };
    } else if (['EMS', 'AIR', 'SURFACE'].includes(courierUpper)) {
        return { background: '#007AFF', text: '#fff' };
    } else {
        return { background: '#FF69B4', text: '#fff' };
    }
};

