/**
 * Account related type definitions
 * Based on agentModel.js, saleModel.js, staffModel.js, customerModel.js
 * Updated: Re-saved to fix module resolution
 */

import { CourierType, ObjectId } from './common';

// Discount fix kg range
export interface FixKgRange {
    startWeight?: number;
    endWeight?: number;
    amount?: number;
}

// Courier discount settings
export interface CourierDiscount {
    isDiscounted?: boolean;
    countries?: string[];
    rule?: string;
    amount?: number;
    fixkg?: FixKgRange[];
}

// Agent discount settings (legacy format from customerModel)
export interface CustomerCourierDiscount {
    isPerKg?: boolean;
    amount?: number;
    countryCodeList?: string[];
    startWeight?: number;
}

// Agent discount structure
export interface AgentDiscount {
    thp?: CourierDiscount;
    dms?: CourierDiscount;
    dhl?: CourierDiscount;
}

// Customer discount structure
export interface CustomerDiscount {
    dhl?: CustomerCourierDiscount;
    thp?: CustomerCourierDiscount;
    dms?: CustomerCourierDiscount;
}

// Agent balance
export interface AgentBalance {
    amount?: number;
}

// Credit limit settings
export interface CreditLimit {
    isCreditLimited?: boolean;
    amount?: number;
}

// Access permission set
export interface AccessPermission {
    view?: boolean;
    create?: boolean;
    update?: boolean;
    delete?: boolean;
}

// Staff access permissions
export interface StaffAccess {
    shipment?: AccessPermission;
    data?: AccessPermission;
    account?: AccessPermission;
    system?: AccessPermission;
}

// Base user fields
export interface BaseUser {
    _id: ObjectId;
    name: string;
    email: string;
    phone?: string;
    userType: string;
    createdAt?: string; // ISO date string
    isSuspended?: boolean;
}

// Agent interface
export interface Agent extends BaseUser {
    code: string;
    location?: string;
    userType: 'Agent';
    sale?: ObjectId;
    rateTypeName?: string;
    balance?: AgentBalance;
    discount?: AgentDiscount;
    creditLimit?: CreditLimit;
    allowCreateShipment?: boolean;
    allowCreateTransaction?: boolean;
    allowShipTypes?: CourierType[];
    shipCount?: number;
    viewAWB?: boolean;
    viewInvoice?: boolean;
    isOnePercent?: boolean;
}

// Sale interface
export interface Sale extends BaseUser {
    code: string;
    userType: 'Sale';
    bankAssociate: string;
    location?: string;
    shipCount?: number;
    allowCreateTransaction?: boolean;
}

// Staff interface
export interface Staff extends BaseUser {
    userType: 'Staff';
    scanPoint?: string;
    location?: string;
    isAdmin?: boolean;
    access?: StaffAccess;
}

// Customer interface
export interface Customer {
    _id: ObjectId;
    name?: string;
    code?: string;
    email?: string;
    phone?: string;
    createdAt?: string; // ISO date string
    rate?: ObjectId;
    sale?: ObjectId;
    owner?: ObjectId;
    contact?: ObjectId;
    addresses?: ObjectId[];
    discount?: CustomerDiscount;
    balance?: number;
    totalShipmentCount?: number;
    totalShipmentValue?: number;
}

// Union type for all user types
export type User = Agent | Sale | Staff;

// Shop interface
export interface Shop {
    _id: ObjectId;
    createdBy?: ObjectId;
    owner?: ObjectId;
    name?: string;
    location?: string;
    createdAt?: string; // ISO date string
    isSuspended?: boolean;
}
