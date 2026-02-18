// Draft list type options
export const DRAFT_LIST_TYPES = {
    ALL: 'All',
    UNSHIPPED: 'Unshipped',
} as const;

export type DraftListType = typeof DRAFT_LIST_TYPES[keyof typeof DRAFT_LIST_TYPES];

// Default values
export const DEFAULT_DRAFT_LIST_TYPE: DraftListType = DRAFT_LIST_TYPES.UNSHIPPED;
export const DEFAULT_DRAFT_LOCATION = 'Maesot';

// Array for UI rendering
export const DRAFT_LIST_TYPE_OPTIONS: { label: string; value: DraftListType }[] = [
    { label: 'Unshipped', value: DRAFT_LIST_TYPES.UNSHIPPED },
    { label: 'All Drafts', value: DRAFT_LIST_TYPES.ALL },
];

// Draft Locations
export const DRAFT_LOCATIONS = [
    "Maesot",
    "Pha An",
    "Yangon",
    "Maw La Myine",
    "Maela Camp",
    "Other"
] as const;

