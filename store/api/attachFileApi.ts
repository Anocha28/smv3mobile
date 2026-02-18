import { apiSlice } from './base';

export interface AttachFile {
    _id: number;
    name: string;
}

export const attachFileApi = apiSlice.injectEndpoints({
    endpoints: (builder) => ({
        getAttachFiles: builder.query<AttachFile[], void>({
            query: () => '/attachfile',
            providesTags: ['AttachFile'],
        }),
    }),
});

export const {
    useGetAttachFilesQuery,
} = attachFileApi;
