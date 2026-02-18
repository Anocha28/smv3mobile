import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react';
import type { RootState } from '../index';

const defaultBaseUrl = process.env.EXPO_PUBLIC_API_URL || 'http://localhost:8000/api/mobile';

// Dynamic base query that gets URL from Redux state
const baseQuery = fetchBaseQuery({
    baseUrl: defaultBaseUrl,
    prepareHeaders: (headers, { getState }) => {
        const state = getState() as RootState;
        // Get token from auth state
        const token = state.auth.token;
        if (token) {
            headers.set('Authorization', `Bearer ${token}`);
        }
        headers.set('Content-Type', 'application/json');
        return headers;
    },
});

// Wrapper to dynamically set base URL from state
const dynamicBaseQuery: typeof baseQuery = async (args, api, extraOptions) => {
    const state = api.getState() as RootState;
    const customApiUrl = state.apiSettings.apiUrl;

    // If we have a custom URL, modify the args to use it
    if (customApiUrl) {
        const adjustedArgs = typeof args === 'string'
            ? { url: args }
            : { ...args };

        // Prepend the custom URL to the endpoint
        adjustedArgs.url = `${customApiUrl}${adjustedArgs.url}`;

        return fetchBaseQuery({
            prepareHeaders: (headers, { getState }) => {
                const currentState = getState() as RootState;
                const token = currentState.auth.token;
                if (token) {
                    headers.set('Authorization', `Bearer ${token}`);
                }
                headers.set('Content-Type', 'application/json');
                return headers;
            },
        })(adjustedArgs, api, extraOptions);
    }

    return baseQuery(args, api, extraOptions);
};

// Create the API slice
export const apiSlice = createApi({
    reducerPath: 'api',
    baseQuery: dynamicBaseQuery,
    tagTypes: ['User', 'Auth', 'Shipment', 'Draft', 'Accounting', 'Payment', 'Item', 'Country', 'Zone', 'Address', 'Charge', 'DhlAccount', 'BoxSize', 'Blacklist', 'AttachFile'],
    endpoints: () => ({}),
});
