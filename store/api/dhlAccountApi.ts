import { apiSlice } from './base';

export interface DhlAccount {
    _id: string;
    account: string;
    name: string;
    isAllowAllCountry: boolean;
    canShipOnly30KgPlus: boolean;
    isDefault: boolean;
    allowCountryList: {
        name: string;
        code: string;
    }[];
}

export interface CreateDhlAccountRequest {
    account: string;
    name: string;
    isAllowAllCountry: boolean;
    canShipOnly30KgPlus: boolean;
    isDefault: boolean;
    allowCountryList?: {
        name: string;
        code: string;
    }[];
}

export interface UpdateDhlAccountRequest extends CreateDhlAccountRequest {
    id: string;
}

export const dhlAccountApi = apiSlice.injectEndpoints({
    endpoints: (builder) => ({
        getDhlAccountList: builder.query<DhlAccount[], void>({
            query: () => '/dhlaccount',
            providesTags: ['DhlAccount'],
        }),
        createDhlAccount: builder.mutation<DhlAccount, CreateDhlAccountRequest>({
            query: (body) => ({
                url: '/dhlaccount',
                method: 'POST',
                body,
            }),
            invalidatesTags: ['DhlAccount'],
        }),
        updateDhlAccount: builder.mutation<DhlAccount, UpdateDhlAccountRequest>({
            query: ({ id, ...body }) => ({
                url: '/dhlaccount',
                method: 'PUT',
                body: { id, ...body },
            }),
            invalidatesTags: ['DhlAccount'],
        }),
        deleteDhlAccount: builder.mutation<void, string>({
            query: (id) => ({
                url: `/dhlaccount/${id}`,
                method: 'DELETE',
            }),
            invalidatesTags: ['DhlAccount'],
        }),
    }),
});

export const {
    useGetDhlAccountListQuery,
    useCreateDhlAccountMutation,
    useUpdateDhlAccountMutation,
    useDeleteDhlAccountMutation,
} = dhlAccountApi;
