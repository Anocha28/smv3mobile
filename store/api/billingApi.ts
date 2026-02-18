import { apiSlice } from './base';

export interface PaymentSummaryShipment {
    shipmentId: string;
    totalAmount: number;
    paidAmount: number;
    flag: string;
    courier: string;
    shippedDate: string;
}

export interface PaymentSummary {
    id: string; // _id from API
    name: string;
    code: string;
    totalOffAmount: number;
    totalOverAmount: number;
    shipments: PaymentSummaryShipment[];
}

export interface AgentBillingSummary {
    _id: string;
    agentName: string;
    agentCode: string;
    totalBalance: number;
    totalPendingPayment: number;
    objectId: string;
    accountBalance: number;
}

export interface SaleBillingSummary {
    _id: string;
    saleName: string;
    saleCode: string;
    totalBalance: number;
    totalPendingPayment: number;
    totalOutstandingAmount: number;
    totalAgentBalance: number;
}

export const billingApi = apiSlice.injectEndpoints({
    endpoints: (builder) => ({
        getPaymentSummary: builder.query<PaymentSummary[], { groupBy: 'agent' | 'sale' }>({
            query: ({ groupBy }) => ({
                url: '/billing/paymentsummary',
                params: { groupBy },
                method: 'GET',
            }),
            providesTags: ['Payment'],
        }),
        getAgentBilling: builder.query<AgentBillingSummary[], { searchKey?: string }>({
            query: ({ searchKey }) => ({
                url: '/billing/agent',
                params: { searchKey },
                method: 'GET',
            }),
            providesTags: ['Payment'],
        }),
        getSaleBilling: builder.query<SaleBillingSummary[], void>({
            query: () => ({
                url: '/billing/sale',
                method: 'GET',
            }),
            providesTags: ['Payment'],
        }),
    }),
});

export const { useGetPaymentSummaryQuery, useGetAgentBillingQuery, useGetSaleBillingQuery } = billingApi;
