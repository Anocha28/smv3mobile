import { DraftImage } from '@/components/image-input';
import { apiSlice } from './base';

export interface CreatePaymentPayload {
    agentId: string;
    amountToPay: number;
    paymentFor: string;
    currency: string;
    exchangedAmount?: number;
    exchangeRate?: number;
    method: string;
    cashKeeper?: string;
    cashLocation?: string;
    accountingAccountId?: string;
    note?: string;
    receivedDate?: string;
    receivedTime?: string;
    slipId?: string;
    imageList: DraftImage[];
    securityData?: {
        browser: string;
        device: string;
        os: string;
        ip?: string;
        city?: string;
        region?: string;
        country?: string;
        latitude?: string;
        longitude?: string;
        timezone?: string;
    };
}

// Payment Interfaces
export interface Payment {
    _id: string;
    paymentId: string;
    amountToPay: number;
    paymentFor: string;
    currency: string;
    method: string;
    cashKeeper?: string;
    cashLocation?: string;
    exchangeRate?: number;
    exchangedAmount?: number;
    note?: string;
    receivedDate?: string;
    receivedTime?: string;
    slipId?: string;
    accountingAccountId?: string;
    agent: {
        name: string;
        code: string;
        agentId: string;
    };
    creator: {
        name: string;
        userId: string;
        userType: string;
        date: string; // ISO String
        securityData?: {
            city?: string;
            country?: string;
        };
    };
    sale: {
        name: string;
        code: string;
        saleId: string;
    };
    approval?: {
        status: string;
    };
    __v?: number;
}

// Payment Detail Interface (extends Payment with full detail)
export interface PaymentDetailImage {
    id: string;
    name: string;
    image: string;
}

export interface ShipmentReceiverDetail {
    addressId?: string;
    email?: string;
    phone?: string;
    company?: string;
    name: string;
    postalcode?: string;
    city?: string;
    stateProvince?: string;
    district?: string;
    countrycode?: string;
    country?: string;
    address?: string;
    address2?: string;
    address3?: string;
}

export interface ShipmentWeightData {
    boxTotalWeight?: number;
    itemTotalWeight?: number;
    dhlTrackingWeight?: number;
}

export interface ShipmentTimeline {
    saved?: { date: string; user: string };
    updated?: { date: string; user: string };
    shipped?: { date: string; user: string };
}

export interface ShipmentCostData {
    usedRate?: string;
    shippingCost?: number;
    agentDiscount?: number;
    onePercentDiscount?: number;
    countryDiscount?: number;
}

export interface ShipmentCharge {
    name: string;
    amount: number;
    actualAmount?: number;
    date?: string;
}

export interface PaymentDetailShipment {
    id: {
        _id: string;
        totalAmount: number;
        shipmentTimeline?: ShipmentTimeline;
        weightData?: ShipmentWeightData;
        receiverDetail?: ShipmentReceiverDetail;
        tracking?: string;
        totalBoxQty?: number;
        charges?: ShipmentCharge[];
        costData?: ShipmentCostData;
        dutyAndFees?: any; // Not displaying but keeping for type safety
        payment?: any; // Not displaying - we're already in payment detail
    };
    shipmentId: string;
    totalAmount: number;
    courier: string;
}

export interface PaymentDetail {
    _id: string;
    paymentId: string;
    amountToPay: number;
    paymentFor: 'Shipment' | 'Adjustment' | 'Balance';
    valueFlag?: 'Off' | 'Over' | 'Okay';
    currency: string;
    exchangeRatio: number;
    exchangeRate?: number;
    exchangedAmount?: number;
    method: string;
    cashKeeper?: string;
    cashLocation?: string;
    note?: string;
    receivedDate?: string;
    receivedTime?: string;
    slipId?: string;
    rejectedReason?: string;
    agent: {
        name: string;
        code: string;
        agentId: string;
    };
    sale: {
        name: string;
        code: string;
        saleId: string;
    };
    creator: {
        name: string;
        userId: string;
        userType: string;
        date: string;
        securityData?: {
            browser?: string;
            os?: string;
            city?: string;
            country?: string;
            ip?: string;
            latitude?: number;
            longitude?: number;
            region?: string;
            timezone?: string;
        };
    };
    approval?: {
        status: string;
        user?: {
            name: string;
            userId: string;
        };
        date?: string;
        securityData?: {
            browser?: string;
            os?: string;
            city?: string;
            country?: string;
            ip?: string;
            latitude?: number;
            longitude?: number;
        };
    };
    imageList: PaymentDetailImage[];
    shipmentList: PaymentDetailShipment[];
    shipmentTotal: number;
    paymentTotal: number;
    otherPayments: { code: string; amount: number }[];
    accountingAccountId?: {
        _id: string;
        displayName: string;
        location?: string;
    };
    __v?: number;
}

export interface PaymentListResponse {
    listPayment: Payment[];
    listPage: number;
    listPageTotal: number;
    listPaymentTotal: number;
}

export const paymentApi = apiSlice.injectEndpoints({
    endpoints: (builder) => ({
        createPayment: builder.mutation<any, CreatePaymentPayload>({
            query: (payload) => ({
                url: '/payment/makepayment',
                method: 'POST',
                body: payload,
            }),
            invalidatesTags: ['User'],
        }),
        getPaymentApproval: builder.query<Payment[], void>({
            query: () => '/payment/approval',
            providesTags: ['Payment' as any],
        }),
        getPayments: builder.query<PaymentListResponse, { page: number; limit: number; searchKey?: string }>({
            query: ({ page, limit, searchKey }) => ({
                url: '/payment',
                params: {
                    pageNum: page,
                    pageLimit: limit,
                    searchKey: searchKey || undefined
                },
            }),
            providesTags: ['Payment' as any],
        }),
        getPaymentDetail: builder.query<PaymentDetail, string>({
            query: (id) => `/payment/${id}`,
            providesTags: (_result, _error, id) => [{ type: 'Payment' as any, id }],
        }),
        updatePaymentApproval: builder.mutation<any, {
            paymentId: string;
            status: 'approve' | 'reject' | 'pending';
            securityData?: any;
            rejectedReason?: string;
        }>({
            query: (payload) => ({
                url: '/payment/approval',
                method: 'POST',
                body: payload,
            }),
            invalidatesTags: (_result, _error, { paymentId }) => [
                { type: 'Payment', id: paymentId },
                'Payment'
            ],
        }),
    }),
});

export const {
    useCreatePaymentMutation,
    useGetPaymentApprovalQuery,
    useGetPaymentsQuery,
    useGetPaymentDetailQuery,
    useUpdatePaymentApprovalMutation
} = paymentApi;
