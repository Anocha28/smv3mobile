import { apiSlice } from './base';

// Types
export interface User {
    _id: string;
    email: string;
    name: string;
    phone: string;
    isAdmin: boolean;
    isSuspended: boolean;
    userType: string;
    createdAt: string;
    __v: number;
    mobileToken: string;
    //Agent
    code?: string,
    rateTypeName?: string,
    balance?: { amount?: number },
    location?: string,
    creditLimit?: {
        isCreditLimited?: boolean,
        amount?: number,
    },
    allowCreateShipment?: boolean,
    allowCreateTransaction?: boolean,
    viewAWB?: boolean,
    viewInvoice?: boolean,
    shipCount?: number,
    sale?: {
        _id: string;
        name: string;
        code: string;
        bankAssociate: string;
    }
}

interface LoginRequest {
    email: string;
    password: string;
}

interface ApiError {
    message: string;
    stack?: string;
}

// Login response is the User object directly
type LoginResponse = User;

export const authApi = apiSlice.injectEndpoints({
    endpoints: (builder) => ({
        // Health check endpoint
        healthCheck: builder.query<{ status: string }, void>({
            query: () => '/health',
        }),

        // Login mutation
        login: builder.mutation<LoginResponse, LoginRequest>({
            query: (credentials) => ({
                url: '/auth',
                method: 'POST',
                body: credentials,
            }),
        }),

        // Logout mutation (optional - for server-side logout)
        logout: builder.mutation<void, void>({
            query: () => ({
                url: '/auth/logout',
                method: 'POST',
            }),
        }),
    }),
});

export const {
    useHealthCheckQuery,
    useLoginMutation,
    useLogoutMutation,
} = authApi;
