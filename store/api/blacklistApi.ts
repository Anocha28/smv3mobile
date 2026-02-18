import { apiSlice } from './base';

export interface Blacklist {
    _id: string;
    name: string;
}

export interface CreateBlacklistRequest {
    name: string;
}

export interface UpdateBlacklistRequest {
    id: string;
    name: string;
}

export const blacklistApi = apiSlice.injectEndpoints({
    endpoints: (builder) => ({
        getBlacklist: builder.query<Blacklist[], void>({
            query: () => '/blacklist',
            providesTags: ['Blacklist'],
        }),
        createBlacklist: builder.mutation<Blacklist, CreateBlacklistRequest>({
            query: (body) => ({
                url: '/blacklist',
                method: 'POST',
                body,
            }),
            invalidatesTags: ['Blacklist'],
        }),
        updateBlacklist: builder.mutation<Blacklist, UpdateBlacklistRequest>({
            query: ({ id, ...body }) => ({
                url: '/blacklist',
                method: 'PUT',
                body: { id, ...body },
            }),
            invalidatesTags: ['Blacklist'],
        }),
        deleteBlacklist: builder.mutation<void, string>({
            query: (id) => ({
                url: `/blacklist?id=${id}`,
                method: 'DELETE',
            }),
            invalidatesTags: ['Blacklist'],
        }),
    }),
});

export const {
    useGetBlacklistQuery,
    useCreateBlacklistMutation,
    useUpdateBlacklistMutation,
    useDeleteBlacklistMutation,
} = blacklistApi;
