/**
 * System data type definitions
 * Based on models in system_data/ and rates/ directories
 */

import { AddressTypeCode, ObjectId, ShipCode } from './common';

// ============================================
// System Data Types
// ============================================

// Address interface
export interface Address {
    _id: ObjectId;
    name: string;
    company: string;
    countrycode?: string;
    country: string;
    address: string;
    address2?: string;
    address3?: string;
    postalcode?: string;
    city: string;
    stateProvince?: string;
    district?: string;
    email?: string;
    phonecode: string;
    phone: string;
    createdAt?: string; // ISO date string
    typeCode: AddressTypeCode;
    shipCode: ShipCode;
    shipCount?: number;
    agents?: string[];
}

// Item/Product interface
export interface Item {
    _id: ObjectId;
    brandName?: string;
    name: string;
    description?: string;
    thaiName?: string;
    mmName?: string;
    createdAt?: string; // ISO date string
    ingredients?: string;
    hsCode?: string;
    foundHsCode?: boolean;
    manuName: string;
    manuAddress: string;
    manuCountry: string;
    weight?: number;
    price?: number;
    shipCount?: number;
    agents?: string[];
}

// Country interface
export interface Country {
    _id: ObjectId;
    name: string;
    countryCode: string;
    phoneCode: string;
    zone: string;
    shipCount?: number;
}

// Country list item (simplified for dropdowns)
export interface CountryListItem {
    name: string;
    code: string;
}

// DHL Account interface
export interface DHLAccount {
    _id: ObjectId;
    account: string;
    name: string;
    isAllowAllCountry?: boolean;
    canShipOnly30KgPlus?: boolean;
    allowCountryList?: CountryListItem[];
}

// Box size interface
export interface BoxSize {
    _id: ObjectId;
    name: string;
    length: string;
    width: string;
    height: string;
    weight?: string;
}

// Charges interface
export interface Charges {
    _id: ObjectId;
    name: string;
    amount?: number;
    isFixed?: boolean;
}

// Tariff interface
export interface Tariff {
    _id: ObjectId;
    hsCode: string;
    description?: string;
    rateString?: string;
    dutyRate?: number;
    specialRate?: number;
}

// Zone interface
export interface Zone {
    _id: ObjectId;
    name?: string;
    code?: string;
}

// Blacklist interface
export interface Blacklist {
    _id: ObjectId;
    value?: string;
    type?: string;
}

// Attach file interface
export interface AttachFile {
    _id: ObjectId;
    name?: string;
    url?: string;
}

// Deleted file interface
export interface DeletedFile {
    _id: ObjectId;
    name?: string;
    url?: string;
    deletedAt?: string;
}

// Cron job interface
export interface CronJob {
    _id: ObjectId;
    createdAt?: string; // ISO date string
    jobFor?: string;
    isSuccess?: boolean;
    errorNote?: string;
    runTime?: number;
}

// DHL Shipment Result interface
export interface DHLShipmentResult {
    _id: ObjectId;
    data?: any;
    createdAt?: string;
    updatedAt?: string;
}

// ============================================
// Rate Types
// ============================================

// Agent rate reference in DHL rate
export interface AgentRateRef {
    name?: string;
    id?: ObjectId;
}

// DHL Rate interface
export interface DHLRate {
    _id: ObjectId;
    name: string;
    effectDate?: string; // ISO date string
    baseRate?: string;
    rate?: any; // Mixed type - contains zone-based rates
    isActive?: boolean;
    isBaseRate?: boolean;
    isShopRate?: boolean;
    ess?: any; // Mixed type
    fuel?: number;
    vat?: number;
    agentRate?: AgentRateRef;
    goGreen?: number;
    demandSC?: number;
    remoteCost?: number;
    zoneLength?: number;
    isCreated?: boolean;
    createdAt?: string; // ISO date string
    rateTypeName?: string;
    month?: string;
    year?: number;
}

// Agent Rate interface
export interface AgentRate {
    _id: ObjectId;
    name: string;
    zoneLength?: number;
    doc?: any; // Mixed type - document rates
    p0?: any;  // Package rates by weight range
    p5?: any;
    p10?: any;
    p15?: any;
    p20?: any;
    p25?: any;
    p30?: any;
    p70?: any;
    p300?: any;
    createdAt?: string; // ISO date string
}

// DHL Rate Type interface
export interface DHLRateType {
    _id: ObjectId;
    name?: string;
}

// DMS Rate interface
export interface DMSRate {
    _id: ObjectId;
    name?: string;
    rates?: any;
}

// THP Rate interface
export interface THPRate {
    _id: ObjectId;
    name?: string;
    rates?: any;
}

// ESS Rate interface
export interface ESSRate {
    _id: ObjectId;
    name?: string;
    rates?: any;
}
