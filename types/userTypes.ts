/**
 * User Type definitions for role-based views
 */

export enum UserType {
    Staff = 'Staff',
    Agent = 'Agent',
    Sale = 'Sale',
}

/**
 * Check if a string is a valid UserType
 */
export function isValidUserType(type: string | undefined): type is UserType {
    return type === UserType.Staff || type === UserType.Agent || type === UserType.Sale;
}
