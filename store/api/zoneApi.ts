import { apiSlice } from './base';

// Types
export interface Zone {
    _id: string;
    name: string;
    zoneNumber: string;
    __v: number;
}

export type ZoneListResponse = Zone[];

export const zoneApi = apiSlice.injectEndpoints({
    endpoints: (builder) => ({
        getZoneList: builder.query<ZoneListResponse, void>({
            query: () => '/zone',
            providesTags: ['Zone'],
        }),
        deleteZone: builder.mutation<void, string>({
            query: (id) => ({
                url: `/zone/${id}`,
                method: 'DELETE',
            }),
            invalidatesTags: ['Zone'],
        }),
        createZone: builder.mutation<Zone, { zoneNum: number }>({
            query: (body) => ({
                url: '/zone',
                method: 'POST',
                body,
            }),
            invalidatesTags: ['Zone'],
        }),
    }),
});

export const {
    useGetZoneListQuery,
    useDeleteZoneMutation,
    useCreateZoneMutation,
} = zoneApi;
