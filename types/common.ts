/**
 * Common types used across multiple models
 */

// MongoDB ObjectId as string
export type ObjectId = string;

// Common image object used across models
export interface ImageItem {
    id: string;
    name: string;
    image: string;
}

// Security data for tracking user actions
export interface SecurityData {
    browser?: string;
    device?: string;
    os?: string;
    city?: string;
    country?: string;
    ip?: string;
    latitude?: number;
    longitude?: number;
    region?: string;
    timezone?: string;
}

// Address detail used in shipment shipper/receiver
export interface AddressDetail {
    addressId?: string;
    email?: string;
    phone?: string;
    company?: string;
    name?: string;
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

// Sale reference
export interface SaleRef {
    name?: string;
    code?: string;
    saleId?: string;
}

// Agent reference
export interface AgentRef {
    name?: string;
    code?: string;
    agentId?: string;
}

// User reference for actions
export interface UserRef {
    name?: string;
    userId?: string;
    userType?: string;
}

// Currencies
export type Currency = 'THB' | 'MMK' | 'USD';

// Courier types
export type CourierType = 'DHL' | 'DMS' | 'THP';

// Ship code types
export type ShipCode = 'International' | 'Domestic';

// Package type
export type PackageType = 'Package' | 'Document';

// Customer type
export type CustomerType = 'Credit' | 'Cash';

// Payment for type
export type PaymentFor = 'Shipment' | 'Adjustment' | 'Balance';

// Payment approval status
export type ApprovalStatus = 'pending' | 'approved' | 'rejected';

// Value flag
export type ValueFlag = 'Off' | 'Over' | 'Okay' | '';

// Balance log type
export type BalanceLogType = 'in' | 'out';

// Transaction type
export type TransactionType = 'income' | 'expense';

// Address type code
export type AddressTypeCode = 'Receiver' | 'Shipper';
