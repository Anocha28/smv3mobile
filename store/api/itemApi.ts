import { apiSlice } from './base';

// Types
export interface Item {
    _id: string;
    brandName: string;
    name: string;
    description: string;
    thaiName: string;
    createdAt: string;
    ingredients: string;
    hsCode: string;
    manuName: string;
    manuAddress: string;
    manuCountry: string;
    price: number;
    weight: number;
    shipCount: number;
    mmName: string;
    __v: number;
}

export interface ItemListResponse {
    itemList: Item[];
    page: number;
    pageTotal: number;
    itemTotal: number;
}

interface ItemListRequest {
    page?: number;
    pageLimit?: number;
    searchKey?: string;
}

interface PreviousItemListRequest {
    agentId: string;
    searchKey?: string;
    pageNum?: number;
    pageLimit?: number;
}

export interface CreateItemRequest {
    brandName: string;
    name: string;
    description: string;
    thaiName: string;
    mmName: string;
    ingredients: string;
    hsCode: string;
    manuName: string;
    manuAddress: string;
    manuCountry: string;
}

export const itemApi = apiSlice.injectEndpoints({
    endpoints: (builder) => ({
        getItemList: builder.query<ItemListResponse, ItemListRequest>({
            query: ({ page = 1, pageLimit = 25, searchKey = '' }) => {
                let url = `/item?searchKey=${encodeURIComponent(searchKey)}&pageNum=${page}&pageLimit=${pageLimit}`
                return url;
            },
            providesTags: ['Item'],
        }),

        createItem: builder.mutation<Item, CreateItemRequest>({
            query: (body) => ({
                url: '/item',
                method: 'POST',
                body,
            }),
            invalidatesTags: ['Item'],
        }),
        updateItem: builder.mutation<Item, CreateItemRequest & { _id: string }>({
            query: ({ _id, ...body }) => ({
                url: '/item',
                method: 'PUT',
                body: { _id, ...body },
            }),
            invalidatesTags: ['Item'],
        }),

        deleteItem: builder.mutation<void, string>({
            query: (id) => ({
                url: `/item?id=${id}`,
                method: 'DELETE',
            }),
            invalidatesTags: ['Item'],
        }),

        getPreviousItems: builder.query<ItemListResponse, PreviousItemListRequest>({
            query: ({ agentId, searchKey = '', pageNum = 1, pageLimit = 25 }) => {
                return `/item/previous/${agentId}?searchKey=${encodeURIComponent(searchKey)}&pageNum=${pageNum}&pageLimit=${pageLimit}`;
            },
            providesTags: ['Item'],
        }),
    }),
});

export const {
    useGetItemListQuery,
    useCreateItemMutation,
    useUpdateItemMutation,
    useDeleteItemMutation,
    useLazyGetPreviousItemsQuery,
    useLazyGetItemListQuery,
} = itemApi;
