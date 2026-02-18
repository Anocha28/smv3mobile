/**
 * Menu Configuration
 * Centralized menu items with role-based access control
 */

import { Ionicons } from '@expo/vector-icons';

// Color categories for menu styling
export type MenuColor = 'blue' | 'green' | 'yellow' | 'purple' | 'cyan' | 'red' | 'default';

// Role access configuration
export interface MenuAccess {
    staff: boolean;       // Non-admin staff can see
    staffAdmin: boolean;  // Admin staff can see
    agent: boolean;       // Agent users can see
    sale: boolean;        // Sale users can see
}

// Menu item definition
export interface MenuItem {
    id: string;
    label: string;
    icon: keyof typeof Ionicons.glyphMap;
    description: string;
    route: string;
    access: MenuAccess;
    color: MenuColor;
}

// Menu group definition
export interface MenuGroup {
    id: string;
    title: string;
    icon: keyof typeof Ionicons.glyphMap;
    color: MenuColor;
    items: MenuItem[];
}

// Helper to create access rules
const allUsers: MenuAccess = { staff: true, staffAdmin: true, agent: true, sale: true };
const adminOnly: MenuAccess = { staff: false, staffAdmin: true, agent: false, sale: false };
const staffOnly: MenuAccess = { staff: true, staffAdmin: true, agent: false, sale: false };
const onlySaleAndStaff: MenuAccess = { staff: true, staffAdmin: false, agent: false, sale: true };
const onlySaleAndAdmin: MenuAccess = { staff: false, staffAdmin: true, agent: false, sale: true };

/**
 * Menu Groups Configuration
 * Easy to add/remove items for each group
 */
export const menuGroups: MenuGroup[] = [
    {
        id: 'shipments',
        title: 'Shipments',
        icon: 'cube-outline',
        color: 'blue',
        items: [
            {
                id: 'new-draft',
                label: 'New Draft',
                icon: 'document-outline',
                description: 'Create a new draft',
                route: '/menu/new-draft',
                access: allUsers,
                color: 'blue',
            },
            {
                id: 'new-shipment',
                label: 'New Shipment',
                icon: 'paper-plane-outline',
                description: 'Create a new shipment',
                route: '/menu/new-shipment',
                access: allUsers,
                color: 'blue',
            },
        ],
    },
    {
        id: 'transactions',
        title: 'Transactions',
        icon: 'wallet-outline',
        color: 'green',
        items: [
            {
                id: 'add-balance',
                label: 'Add Balance',
                icon: 'wallet-outline',
                description: 'Add balance to account',
                route: '/menu/add-balance',
                access: onlySaleAndAdmin,
                color: 'green',
            },
            {
                id: 'approval',
                label: 'Approval',
                icon: 'checkmark-circle-outline',
                description: 'Payments to approve',
                route: '/menu/approval',
                access: adminOnly,
                color: 'green',
            },
            {
                id: 'in-out',
                label: 'In/Out',
                icon: 'swap-horizontal-outline',
                description: 'Transaction records',
                route: '/menu/in-out',
                access: adminOnly,
                color: 'green',
            },
            {
                id: 'transactions-list',
                label: 'Transactions',
                icon: 'list-outline',
                description: 'Accounting transactions',
                route: '/menu/transactions',
                access: adminOnly,
                color: 'green',
            },
        ],
    },
    {
        id: 'dhl',
        title: 'DHL',
        icon: 'airplane-outline',
        color: 'yellow',
        items: [
            {
                id: 'dhl-bill',
                label: 'DHL Bill',
                icon: 'document-text-outline',
                description: 'View DHL bill details',
                route: '/menu/dhl-bill',
                access: adminOnly,
                color: 'yellow',
            },
            {
                id: 'dhl-invoice',
                label: 'DHL Invoice',
                icon: 'reader-outline',
                description: 'View DHL invoices',
                route: '/menu/dhl-invoice',
                access: adminOnly,
                color: 'yellow',
            },
            {
                id: 'dhl-revenue',
                label: 'DHL Revenue',
                icon: 'trending-up-outline',
                description: 'View DHL revenue',
                route: '/menu/dhl-revenue',
                access: adminOnly,
                color: 'yellow',
            },
            {
                id: 'dhl-account',
                label: 'DHL Account',
                icon: 'business-outline',
                description: 'Unbilled shipments',
                route: '/menu/dhl-account',
                access: adminOnly,
                color: 'yellow',
            },
            {
                id: 'duty',
                label: 'Duty',
                icon: 'receipt-outline',
                description: 'Add duty to shipments',
                route: '/menu/duty',
                access: adminOnly,
                color: 'yellow',
            },
        ],
    },
    {
        id: 'reports',
        title: 'Reports',
        icon: 'bar-chart-outline',
        color: 'default',
        items: [
            {
                id: 'daily',
                label: 'Daily',
                icon: 'today-outline',
                description: 'Daily report',
                route: '/menu/daily',
                access: adminOnly,
                color: 'default',
            },
            {
                id: 'monthly',
                label: 'Monthly',
                icon: 'calendar-outline',
                description: 'Monthly report',
                route: '/menu/monthly',
                access: adminOnly,
                color: 'default',
            },
        ],
    },
    {
        id: 'billing',
        title: 'Billing',
        icon: 'cash-outline',
        color: 'purple',
        items: [
            {
                id: 'payments-flag-summary',
                label: 'Payments Flag Summary',
                icon: 'flag-outline',
                description: 'View payment flags',
                route: '/menu/payments-flag-summary',
                access: adminOnly,
                color: 'purple',
            },
            {
                id: 'agent-billing',
                label: 'Agent Billing',
                icon: 'people-outline',
                description: 'Agent billing details',
                route: '/menu/agent-billing',
                access: adminOnly,
                color: 'purple',
            },
            {
                id: 'sale-billing',
                label: 'Sale Billing',
                icon: 'person-outline',
                description: 'Sale billing details',
                route: '/menu/sale-billing',
                access: adminOnly,
                color: 'purple',
            },
            {
                id: 'agent-balance-summary',
                label: 'Agent Balance',
                icon: 'stats-chart-outline',
                description: 'Agent balance summary',
                route: '/menu/agent-balance-summary',
                access: adminOnly,
                color: 'purple',
            },
        ],
    },
    {
        id: 'users',
        title: 'Users',
        icon: 'people-outline',
        color: 'red',
        items: [
            {
                id: 'agent-accounts',
                label: 'Agent Accounts',
                icon: 'briefcase-outline',
                description: 'Manage agent accounts',
                route: '/users/agent-accounts',
                access: adminOnly,
                color: 'red',
            },
            {
                id: 'sale-accounts',
                label: 'Sale Accounts',
                icon: 'person-outline',
                description: 'Manage sale accounts',
                route: '/users/sale-accounts',
                access: adminOnly,
                color: 'red',
            },
            {
                id: 'staff-accounts',
                label: 'Staff Accounts',
                icon: 'shield-outline',
                description: 'Manage staff accounts',
                route: '/users/staff-accounts',
                access: adminOnly,
                color: 'red',
            },
        ],
    },
    {
        id: 'data',
        title: 'Data',
        icon: 'server-outline',
        color: 'cyan',
        items: [
            {
                id: 'address',
                label: 'Address',
                icon: 'location-outline',
                description: 'Manage address book',
                route: '/data/address',
                access: staffOnly,
                color: 'cyan',
            },
            {
                id: 'items',
                label: 'Items',
                icon: 'pricetag-outline',
                description: 'Product items catalog',
                route: '/data/items',
                access: staffOnly,
                color: 'cyan',
            },
            {
                id: 'countries',
                label: 'Countries',
                icon: 'globe-outline',
                description: 'Country settings',
                route: '/data/countries',
                access: staffOnly,
                color: 'cyan',
            },
            {
                id: 'zones',
                label: 'Zones',
                icon: 'map-outline',
                description: 'Shipping zones',
                route: '/data/zones',
                access: staffOnly,
                color: 'cyan',
            },
            {
                id: 'charges',
                label: 'Charges',
                icon: 'cash-outline',
                description: 'Shipping charges',
                route: '/data/charges',
                access: staffOnly,
                color: 'cyan',
            },
            {
                id: 'dhl-accounts',
                label: 'DHL Accounts',
                icon: 'business-outline',
                description: 'DHL account settings',
                route: '/data/dhl-accounts',
                access: staffOnly,
                color: 'cyan',
            },
            {
                id: 'boxsize',
                label: 'Boxsize',
                icon: 'cube-outline',
                description: 'Box size templates',
                route: '/data/boxsize',
                access: staffOnly,
                color: 'cyan',
            },
            {
                id: 'blacklist',
                label: 'Blacklist',
                icon: 'ban-outline',
                description: 'Blacklisted items',
                route: '/data/blacklist',
                access: staffOnly,
                color: 'cyan',
            },
            {
                id: 'attach-file',
                label: 'Attach File',
                icon: 'attach-outline',
                description: 'File attachments',
                route: '/data/attach-file',
                access: staffOnly,
                color: 'cyan',
            },
            {
                id: 'us-duty',
                label: 'US Duty',
                icon: 'flag-outline',
                description: 'US duty rates',
                route: '/data/us-duty',
                access: staffOnly,
                color: 'cyan',
            },
            {
                id: 'tariff',
                label: 'Tariff',
                icon: 'document-text-outline',
                description: 'Tariff codes',
                route: '/data/tariff',
                access: staffOnly,
                color: 'cyan',
            },
        ],
    },

];

/**
 * Color scheme for each category (used in UI)
 */
export const getMenuColors = (color: MenuColor, isDark: boolean) => {
    const colors = {
        blue: {
            cardBg: isDark ? '#1a3a5c' : '#E3F2FF',
            iconBg: isDark ? '#2563eb' : '#3b82f6',
            iconColor: '#fff',
            headerBg: isDark ? '#1a3a5c' : '#BBDEFB',
        },
        green: {
            cardBg: isDark ? '#1a3d2e' : '#E8F5E9',
            iconBg: isDark ? '#16a34a' : '#22c55e',
            iconColor: '#fff',
            headerBg: isDark ? '#1a3d2e' : '#C8E6C9',
        },
        yellow: {
            cardBg: isDark ? '#4a3f1a' : '#FFF8E1',
            iconBg: isDark ? '#ca8a04' : '#eab308',
            iconColor: isDark ? '#fff' : '#1a1a1a',
            headerBg: isDark ? '#4a3f1a' : '#FFE082',
        },
        purple: {
            cardBg: isDark ? '#3d1a4a' : '#F3E5F5',
            iconBg: isDark ? '#9333ea' : '#a855f7',
            iconColor: '#fff',
            headerBg: isDark ? '#3d1a4a' : '#E1BEE7',
        },
        cyan: {
            cardBg: isDark ? '#1a3d4a' : '#E0F7FA',
            iconBg: isDark ? '#0891b2' : '#06b6d4',
            iconColor: '#fff',
            headerBg: isDark ? '#1a3d4a' : '#B2EBF2',
        },
        red: {
            cardBg: isDark ? '#4a1a1a' : '#FFEBEE',
            iconBg: isDark ? '#dc2626' : '#ef4444',
            iconColor: '#fff',
            headerBg: isDark ? '#4a1a1a' : '#FFCDD2',
        },
        default: {
            cardBg: isDark ? '#2f2f34ff' : '#F5F5F5',
            iconBg: isDark ? '#555' : '#9E9E9E',
            iconColor: '#fff',
            headerBg: isDark ? '#2c2c2e' : '#E0E0E0',
        },
    };
    return colors[color];
};

/**
 * Helper function to check if a user can access a menu item
 */
export const canAccessMenuItem = (
    item: MenuItem,
    userRole: { isStaff: boolean; isAdmin: boolean; isAgent: boolean; isSale: boolean }
): boolean => {
    const { isStaff, isAdmin, isAgent, isSale } = userRole;

    // Staff admin can see admin-only items
    if (isStaff && isAdmin && item.access.staffAdmin) return true;

    // Regular staff (non-admin) can see staff items
    if (isStaff && !isAdmin && item.access.staff) return true;

    // Agent users
    if (isAgent && item.access.agent) return true;

    // Sale users
    if (isSale && item.access.sale) return true;

    return false;
};

/**
 * Filter menu groups to only include items the user can access
 */
export const getFilteredMenuGroups = (
    userRole: { isStaff: boolean; isAdmin: boolean; isAgent: boolean; isSale: boolean }
): MenuGroup[] => {
    return menuGroups
        .map(group => ({
            ...group,
            items: group.items.filter(item => canAccessMenuItem(item, userRole)),
        }))
        .filter(group => group.items.length > 0); // Only include groups with visible items
};
