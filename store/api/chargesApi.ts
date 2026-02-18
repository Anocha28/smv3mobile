import { apiSlice } from './base';

export interface Charge {
    _id: string;
    name: string;
    amount: number;
    isFixed: boolean;
}

export interface CreateChargeRequest {
    name: string;
    amount: number;
    isFixed: boolean;
}

export interface UpdateChargeRequest {
    id: string;
    name: string;
    amount: number;
    isFixed: boolean;
}

export const chargesApi = apiSlice.injectEndpoints({
    endpoints: (builder) => ({
        getCharges: builder.query<Charge[], void>({
            query: () => '/charges',
            providesTags: ['Charge'],
        }),
        createCharge: builder.mutation<Charge, CreateChargeRequest>({
            query: (body) => ({
                url: '/charges',
                method: 'POST',
                body,
            }),
            invalidatesTags: ['Charge'],
        }),
        updateCharge: builder.mutation<Charge, UpdateChargeRequest>({
            query: ({ id, ...body }) => ({
                url: '/charges',
                method: 'PUT',
                body: { id, ...body },
            }),
            invalidatesTags: ['Charge'],
        }),
        deleteCharge: builder.mutation<void, string>({
            query: (id) => ({
                url: `/charges?id=${id}`,
                method: 'DELETE',
            }),
            invalidatesTags: ['Charge'],
        }),
    }),
});

export const {
    useGetChargesQuery,
    useCreateChargeMutation,
    useUpdateChargeMutation,
    useDeleteChargeMutation,
} = chargesApi;
