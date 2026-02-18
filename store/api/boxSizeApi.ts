import { apiSlice } from './base';

export interface BoxSize {
    _id: string;
    name: string;
    length: string;
    width: string;
    height: string;
    weight: string;
    usageCount?: number;
}

export interface CreateBoxSizeRequest {
    name: string;
    length: string;
    width: string;
    height: string;
    weight: string;
}

export interface UpdateBoxSizeRequest extends CreateBoxSizeRequest {
    id: string;
}

export const boxSizeApi = apiSlice.injectEndpoints({
    endpoints: (builder) => ({
        getBoxSizes: builder.query<BoxSize[], { courier?: string; dhlAccount?: string; startDate?: string; endDate?: string } | void>({
            query: (params) => {
                if (!params) return '/boxsizes';
                const { courier, dhlAccount, startDate, endDate } = params;
                const queryParams = new URLSearchParams();
                if (courier) queryParams.append('courier', courier);
                if (dhlAccount) queryParams.append('dhlAccount', dhlAccount);
                if (startDate) queryParams.append('startDate', startDate);
                if (endDate) queryParams.append('endDate', endDate);
                return `/boxsizes?${queryParams.toString()}`;
            },
            providesTags: ['BoxSize'],
        }),
        createBoxSize: builder.mutation<BoxSize, CreateBoxSizeRequest>({
            query: (body) => ({
                url: '/boxsizes',
                method: 'POST',
                body,
            }),
            invalidatesTags: ['BoxSize'],
        }),
        updateBoxSize: builder.mutation<BoxSize, UpdateBoxSizeRequest>({
            query: ({ id, ...body }) => ({
                url: '/boxsizes',
                method: 'PUT',
                body: { id, ...body },
            }),
            invalidatesTags: ['BoxSize'],
        }),
        deleteBoxSize: builder.mutation<void, string>({
            query: (id) => ({
                url: `/boxsizes?id=${id}`,
                method: 'DELETE',
            }),
            invalidatesTags: ['BoxSize'],
        }),
    }),
});

export const {
    useGetBoxSizesQuery,
    useCreateBoxSizeMutation,
    useUpdateBoxSizeMutation,
    useDeleteBoxSizeMutation,
} = boxSizeApi;
