/**
 * Custom hook for role-based access control
 * Provides convenient helper functions for checking user roles
 */

import { useAppSelector } from '@/store';
import { selectIsAdmin, selectUserType } from '@/store/slices/authSlice';
import { UserType } from '@/types/userTypes';

export interface RoleHelpers {
    /** True if user is Staff type */
    isStaff: boolean;
    /** True if user is Agent type */
    isAgent: boolean;
    /** True if user is Sale type */
    isSale: boolean;
    /** True if user has admin privileges */
    isAdmin: boolean;
    /** True if user is Staff AND has admin privileges */
    isStaffAdmin: boolean;
    /** True if user is Staff AND does NOT have admin privileges */
    isStaffNormal: boolean;
    /** Get the current user type */
    getRole: () => UserType | undefined;
}

/**
 * Hook that provides role-checking helper functions for use in screens/components
 * 
 * @example
 * ```tsx
 * const { isStaff, isAdmin, isSale, isAgent, getRole } = useRole();
 * 
 * if (isStaffAdmin) {
 *   // Show admin-only features
 * }
 * 
 * if (isAgent || isSale) {
 *   // Show billing-related features
 * }
 * ```
 */
export function useRole(): RoleHelpers {
    const userType = useAppSelector(selectUserType);
    const isAdmin = useAppSelector(selectIsAdmin);

    const isStaff = userType === UserType.Staff;
    const isAgent = userType === UserType.Agent;
    const isSale = userType === UserType.Sale;

    return {
        isStaff,
        isAgent,
        isSale,
        isAdmin,
        isStaffAdmin: isStaff && isAdmin,
        isStaffNormal: isStaff && !isAdmin,
        getRole: () => userType,
    };
}
