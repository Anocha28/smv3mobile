/**
 * Payment related type definitions
 * Based on paymentModel.js, invoiceModel.js, transactionModel.js, balanceLogModel.js, exchangeRateModel.js
 */

import {
    AgentRef,
    ApprovalStatus,
    BalanceLogType,
    Currency,
    ImageItem,
    ObjectId,
    PaymentFor,
    SaleRef,
    SecurityData,
    TransactionType,
    UserRef,
    ValueFlag,
} from './common';

// Creator info for payment
export interface PaymentCreator {
    name?: string;
    userId?: string;
    userType?: string;
    date?: string; // ISO date string
    securityData?: SecurityData;
}

// Approval info for payment
export interface PaymentApproval {
    status?: ApprovalStatus;
    user?: UserRef;
    date?: string; // ISO date string
    securityData?: SecurityData;
}

// Shipment reference in payment
export interface PaymentShipmentRef {
    id?: string;
    shipmentId?: string;
    totalAmount?: number;
    courier?: string;
}

// Amended data for payment
export interface AmendedData {
    newId?: string;
    date?: string; // ISO date string
}

// Main Payment interface
export interface Payment {
    _id: ObjectId;
    paymentId: string;

    // Creator info
    creator?: PaymentCreator;

    // References
    sale?: SaleRef;
    agent?: AgentRef;

    // Payment details
    amountToPay: number;
    method: string;
    paymentFor: PaymentFor;
    valueFlag?: ValueFlag;
    currency?: string;
    cashLocation?: string;
    cashKeeper?: string;
    exchangeRate?: number;
    exchangedAmount?: number;
    exchangeRatio?: number;

    // Approval
    approval?: PaymentApproval;

    // Related shipments
    shipmentList?: PaymentShipmentRef[];

    // Other
    note?: string;
    rejectedReason?: string;
    imageList?: ImageItem[];
    amendedData?: AmendedData;
    accountingAccountId?: ObjectId;

    // Timestamps
    createdAt?: string;
    updatedAt?: string;
    __v?: number;
}

// Payment list response
export interface PaymentListResponse {
    listPayment: Payment[];
    listPage: number;
    listPageTotal: number;
    listPaymentTotal: number;
}

// Invoice interface
export interface Invoice {
    _id: ObjectId;
    sale: ObjectId;
    agent: ObjectId;
    bill?: ObjectId;
    code?: string;
    month?: string;
    start?: string;
    end?: string;
    pStart?: string;
    pEnd?: string;
    shipments?: ObjectId[];
    payments?: ObjectId[];
    isPaid?: boolean;
    totalAmount?: number;
    paymentTotalAmount?: number;
    createdAt?: string; // ISO date string
}

// Transaction interface
export interface Transaction {
    _id: ObjectId;
    userId: ObjectId;
    userName?: string;
    type: TransactionType;
    amount: number;
    currency: Currency;
    category: string;
    date?: string;
    createdAt?: string; // ISO date string
    accountingAccountId?: ObjectId;
    imageList?: ImageItem[];
    note?: string;
}

// Balance log interface
export interface BalanceLog {
    _id: ObjectId;
    agentId: ObjectId;
    paymentId?: string;
    agentCode?: string;
    createdBy?: string;
    typeCode: BalanceLogType;
    beforeAmount?: number;
    amount?: number;
    createdAt?: string; // ISO date string
    note?: string;
}

// Exchange rate interface
export interface ExchangeRate {
    _id: ObjectId;
    fromCurrency: Currency;
    toCurrency: Currency;
    fromAmount?: number;
    toAmount?: number;
    isActive?: boolean;
    createdAt?: string; // ISO date string
}

// Accounting account interface
export interface AccountingAccount {
    _id: ObjectId;
    location?: string;
    bankCode?: string;
    accountName?: string;
    displayName?: string;
}

// DHL Invoice interface
export interface DHLInvoice {
    _id: ObjectId;
    invoiceNo?: string;
    createdAt?: string; // ISO date string
    payerAccount?: string;
    invoiceType?: string;
    isCompleted?: boolean;
    isPaid?: boolean;
    shipments?: Array<{
        awb?: string;
        amount?: number;
        weight?: number;
        smId?: string;
        smWeight?: number;
    }>;
}
