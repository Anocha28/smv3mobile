import { apiSlice } from './base';

// Draft Image type
export interface DraftImage {
    id: string;
    name: string;
    image: string;
    file?: string;
}

// Draft type
export interface Draft {
    _id: string;
    code: string;
    imageList: DraftImage[];
    note: string;
    location: string;
    createdBy: string;
    updatedBy?: string;
    createdEmail: string;
    createdAt: string;
    shipmentCode?: string;
}

export interface DraftListResponse {
    countsByLocation: Array<{
        totalDraft: number;
        location: string;
    }>;
    shipmentList: Draft[];
    page: number;
    pageTotal: number;
    shipmentTotal: number;
}

interface DraftListRequest {
    page?: number;
    searchKey?: string;
    listType?: string;
    draftLocation?: string;
}

export const draftApi = apiSlice.injectEndpoints({
    endpoints: (builder) => ({
        // Draft list query with pagination and search
        getDraftList: builder.query<DraftListResponse, DraftListRequest>({
            query: ({ page = 1, searchKey, listType = 'All', draftLocation = 'Maesot' }) => {
                let url = `/draft?pageNum=${page}&listType=${listType}&draftLocation=${draftLocation}`;
                if (searchKey) {
                    url += `&searchKey=${encodeURIComponent(searchKey)}`;
                }
                return url;
            },
            providesTags: ['Draft'],
        }),

        // Delete draft mutation
        deleteDraft: builder.mutation<void, string>({
            query: (code) => ({
                url: `/draft?id=${code}`,
                method: 'DELETE',
            }),
            invalidatesTags: ['Draft'],
        }),
        // Create draft mutation
        createDraft: builder.mutation<Draft, Partial<Draft>>({
            query: (draft) => ({
                url: '/draft',
                method: 'POST',
                body: draft,
            }),
            invalidatesTags: ['Draft'],
        }),
    }),
});

export const {
    useGetDraftListQuery,
    useDeleteDraftMutation,
    useCreateDraftMutation,
} = draftApi;
