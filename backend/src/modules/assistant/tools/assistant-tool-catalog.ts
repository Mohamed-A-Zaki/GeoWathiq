export const ASSISTANT_TOOL_GROUPS = Object.freeze([
  'read',
  'write-proposal',
  'memory',
] as const);

export type AssistantToolGroup = (typeof ASSISTANT_TOOL_GROUPS)[number];

export interface AssistantToolCatalogEntry {
  readonly name: string;
  readonly group: AssistantToolGroup;
  readonly description: string;
  readonly inputSchema: Readonly<Record<string, unknown>>;
  readonly handlerKey: string;
}

const ASSET_STATUS_VALUES = [
  'good',
  'needs_maintenance',
  'out_of_service',
] as const;

const ASSET_LIST_SORT_VALUES = [
  'asset_number',
  'name',
  'created_at',
  'relevance',
] as const;

const ASSET_LIST_ORDER_VALUES = ['asc', 'desc'] as const;

const LOCATION_SCHEMA = Object.freeze({
  type: 'object',
  additionalProperties: false,
  properties: {
    latitude: {
      type: 'number',
      description: 'WGS 84 latitude inside the Saudi Arabia boundary.',
    },
    longitude: {
      type: 'number',
      description: 'WGS 84 longitude inside the Saudi Arabia boundary.',
    },
  },
  required: ['latitude', 'longitude'],
});

const ASSET_STATUS_SCHEMA = Object.freeze({
  type: 'string',
  enum: [...ASSET_STATUS_VALUES],
});

const NOTES_SCHEMA = Object.freeze({
  type: ['string', 'null'],
  description:
    'Optional notes, at most 1,000 code points; null or omitted means none and null clears existing notes on update.',
});

const DESCRIPTION_SCHEMA = Object.freeze({
  type: ['string', 'null'],
  description:
    'Optional category description, at most 500 code points; null or blank clears it.',
});

const SEARCH_DESCRIPTION =
  'Partial case-insensitive asset name or asset-number search; Arabic/English normalization and matching are applied by the existing asset service.';

const CATEGORY_ID_FILTER_SCHEMA = Object.freeze({
  type: 'string',
  format: 'uuid',
  description: 'Category id filter.',
});

const STATUS_FILTER_SCHEMA = Object.freeze({
  type: 'string',
  enum: [...ASSET_STATUS_VALUES],
  description: 'Asset status filter.',
});

const FROM_FILTER_SCHEMA = Object.freeze({
  type: 'string',
  description:
    'Inclusive start registration date as YYYY-MM-DD in Asia/Riyadh time (UTC+3).',
});

const TO_FILTER_SCHEMA = Object.freeze({
  type: 'string',
  description:
    'Inclusive end registration date as YYYY-MM-DD in Asia/Riyadh time (UTC+3).',
});

const MEMORY_ITEM_MAX_LENGTH = 500;

export const ASSISTANT_TOOL_CATALOG = Object.freeze([
  Object.freeze({
    name: 'list_assets',
    group: 'read',
    handlerKey: 'list_assets',
    description:
      'Search and list non-deleted GeoWathiq assets with the registry rules: partial case-insensitive name or asset-number search with Arabic/English normalization, category/status/inclusive Asia/Riyadh registration-date filters combined with AND, sorting, and fixed 10-row pagination. Out-of-range pages clamp to the last page; results include meta.page, meta.pageSize, meta.total, and meta.totalPages, and isEmpty with a message when zero assets match.',
    inputSchema: Object.freeze({
      type: 'object',
      additionalProperties: false,
      properties: {
        search: { type: 'string', description: SEARCH_DESCRIPTION },
        categoryId: CATEGORY_ID_FILTER_SCHEMA,
        status: STATUS_FILTER_SCHEMA,
        from: FROM_FILTER_SCHEMA,
        to: TO_FILTER_SCHEMA,
        sort: {
          type: 'string',
          enum: [...ASSET_LIST_SORT_VALUES],
          description:
            'Sort column or relevance (default created_at). Explicit column sorts override relevance; relevance matches exact, then prefix, then partial.',
        },
        order: {
          type: 'string',
          enum: [...ASSET_LIST_ORDER_VALUES],
          description: 'Sort direction (default desc); ignored for relevance.',
        },
        page: {
          type: 'integer',
          minimum: 1,
          description:
            '1-based page number; page size is fixed at 10 and an out-of-range page clamps to the last page.',
        },
      },
    }),
  }),
  Object.freeze({
    name: 'get_asset',
    group: 'read',
    handlerKey: 'get_asset',
    description:
      'Get one non-deleted GeoWathiq asset by UUID id or exact asset number (provide exactly one). Returns the asset name, asset number, category, status, location, photo URL, notes, and timestamps.',
    inputSchema: Object.freeze({
      type: 'object',
      additionalProperties: false,
      properties: {
        id: {
          type: 'string',
          format: 'uuid',
          description:
            'Asset id (UUID). Provide exactly one of id or assetNumber.',
        },
        assetNumber: {
          type: 'string',
          description:
            'Exact asset number such as AST-000001. Provide exactly one of id or assetNumber.',
        },
      },
    }),
  }),
  Object.freeze({
    name: 'list_categories',
    group: 'read',
    handlerKey: 'list_categories',
    description:
      'List every GeoWathiq asset category with its asset count, bilingual names, description, and timestamps using the complete unpaginated category options feed. isEmpty and a message are returned when no categories exist.',
    inputSchema: Object.freeze({
      type: 'object',
      additionalProperties: false,
      properties: {},
    }),
  }),
  Object.freeze({
    name: 'get_dashboard_indicators',
    group: 'read',
    handlerKey: 'get_dashboard_indicators',
    description:
      'Get live non-deleted GeoWathiq dashboard indicators: total assets, per-category counts for every category in deterministic order, and per-status counts for good, needs_maintenance, and out_of_service in fixed order with zeros included. isEmpty and a message are returned when the total is zero.',
    inputSchema: Object.freeze({
      type: 'object',
      additionalProperties: false,
      properties: {},
    }),
  }),
  Object.freeze({
    name: 'list_map_assets',
    group: 'read',
    handlerKey: 'list_map_assets',
    description:
      'List every non-deleted GeoWathiq asset matching map search and category/status/inclusive Asia/Riyadh registration-date filters using the shared asset search rules, returned as minimal map marker fields (id, assetNumber, name, status, categoryId, latitude, longitude). Unpaginated; isEmpty and a message are returned when no assets match.',
    inputSchema: Object.freeze({
      type: 'object',
      additionalProperties: false,
      properties: {
        search: { type: 'string', description: SEARCH_DESCRIPTION },
        categoryId: CATEGORY_ID_FILTER_SCHEMA,
        status: STATUS_FILTER_SCHEMA,
        from: FROM_FILTER_SCHEMA,
        to: TO_FILTER_SCHEMA,
      },
    }),
  }),
  Object.freeze({
    name: 'propose_asset_create',
    group: 'write-proposal',
    handlerKey: 'propose_asset_create',
    description:
      'Validate a request to create an asset and prepare a pending-action proposal for explicit user confirmation. No asset is created until the user confirms outside the model.',
    inputSchema: Object.freeze({
      type: 'object',
      additionalProperties: false,
      properties: {
        name: {
          type: 'string',
          description: 'Asset name, trimmed, 1-100 code points.',
        },
        categoryId: {
          type: 'string',
          format: 'uuid',
          description: 'Existing asset category id.',
        },
        status: ASSET_STATUS_SCHEMA,
        location: LOCATION_SCHEMA,
        notes: NOTES_SCHEMA,
      },
      required: ['name', 'categoryId', 'location'],
    }),
  }),
  Object.freeze({
    name: 'propose_asset_update',
    group: 'write-proposal',
    handlerKey: 'propose_asset_update',
    description:
      'Validate a request to edit an existing asset and prepare a pending-action proposal for explicit user confirmation. No asset data changes until the user confirms outside the model.',
    inputSchema: Object.freeze({
      type: 'object',
      additionalProperties: false,
      properties: {
        assetId: {
          type: 'string',
          format: 'uuid',
          description: 'Existing non-deleted asset id to update.',
        },
        name: {
          type: 'string',
          description: 'New asset name, trimmed, 1-100 code points.',
        },
        categoryId: {
          type: 'string',
          format: 'uuid',
          description: 'Existing asset category id.',
        },
        status: ASSET_STATUS_SCHEMA,
        location: LOCATION_SCHEMA,
        notes: NOTES_SCHEMA,
      },
      required: ['assetId'],
    }),
  }),
  Object.freeze({
    name: 'propose_asset_status_change',
    group: 'write-proposal',
    handlerKey: 'propose_asset_status_change',
    description:
      'Validate a request to change an existing asset status and prepare a pending-action proposal for explicit user confirmation. No asset data changes until the user confirms outside the model.',
    inputSchema: Object.freeze({
      type: 'object',
      additionalProperties: false,
      properties: {
        assetId: {
          type: 'string',
          format: 'uuid',
          description: 'Existing non-deleted asset id.',
        },
        status: ASSET_STATUS_SCHEMA,
      },
      required: ['assetId', 'status'],
    }),
  }),
  Object.freeze({
    name: 'propose_asset_soft_delete',
    group: 'write-proposal',
    handlerKey: 'propose_asset_soft_delete',
    description:
      'Validate a request to soft-delete an existing asset and prepare a pending-action proposal for explicit user confirmation. No asset data changes until the user confirms outside the model.',
    inputSchema: Object.freeze({
      type: 'object',
      additionalProperties: false,
      properties: {
        assetId: {
          type: 'string',
          format: 'uuid',
          description: 'Existing non-deleted asset id to soft-delete.',
        },
      },
      required: ['assetId'],
    }),
  }),
  Object.freeze({
    name: 'propose_category_create',
    group: 'write-proposal',
    handlerKey: 'propose_category_create',
    description:
      'Validate a request to create a category and prepare a pending-action proposal for explicit user confirmation. No category is created until the user confirms outside the model.',
    inputSchema: Object.freeze({
      type: 'object',
      additionalProperties: false,
      properties: {
        nameAr: {
          type: 'string',
          description: 'Arabic category name, trimmed, 1-100 code points.',
        },
        nameEn: {
          type: 'string',
          description: 'English category name, trimmed, 1-100 code points.',
        },
        description: DESCRIPTION_SCHEMA,
      },
      required: ['nameAr', 'nameEn'],
    }),
  }),
  Object.freeze({
    name: 'propose_category_update',
    group: 'write-proposal',
    handlerKey: 'propose_category_update',
    description:
      'Validate a request to edit an existing category and prepare a pending-action proposal for explicit user confirmation. No category data changes until the user confirms outside the model.',
    inputSchema: Object.freeze({
      type: 'object',
      additionalProperties: false,
      properties: {
        categoryId: {
          type: 'string',
          format: 'uuid',
          description: 'Existing category id to update.',
        },
        nameAr: {
          type: 'string',
          description: 'New Arabic category name, trimmed, 1-100 code points.',
        },
        nameEn: {
          type: 'string',
          description: 'New English category name, trimmed, 1-100 code points.',
        },
        description: DESCRIPTION_SCHEMA,
      },
      required: ['categoryId'],
    }),
  }),
  Object.freeze({
    name: 'propose_category_delete',
    group: 'write-proposal',
    handlerKey: 'propose_category_delete',
    description:
      'Validate a request to delete an unused category and prepare a pending-action proposal for explicit user confirmation. No category data changes until the user confirms outside the model.',
    inputSchema: Object.freeze({
      type: 'object',
      additionalProperties: false,
      properties: {
        categoryId: {
          type: 'string',
          format: 'uuid',
          description: 'Existing unused category id to delete.',
        },
      },
      required: ['categoryId'],
    }),
  }),
  Object.freeze({
    name: 'remember',
    group: 'memory',
    handlerKey: 'remember',
    description:
      'Save one short durable fact or preference the user explicitly asked you to remember in their shared assistant memory. Credential-like values are stripped by the server.',
    inputSchema: Object.freeze({
      type: 'object',
      properties: {
        fact: {
          type: 'string',
          description:
            'One short durable fact or preference the user stated or confirmed.',
          minLength: 1,
          maxLength: MEMORY_ITEM_MAX_LENGTH,
        },
      },
      required: ['fact'],
    }),
  }),
  Object.freeze({
    name: 'forget',
    group: 'memory',
    handlerKey: 'forget',
    description:
      "Remove one remembered item from the user's shared assistant memory by matching its text, and report whether an item was removed.",
    inputSchema: Object.freeze({
      type: 'object',
      properties: {
        item: {
          type: 'string',
          description:
            'Exact text of one saved fact from the current memory summary. Preserve its wording and language.',
          minLength: 1,
          maxLength: MEMORY_ITEM_MAX_LENGTH,
        },
      },
      required: ['item'],
    }),
  }),
] as const satisfies readonly AssistantToolCatalogEntry[]);

export type AssistantCatalogToolName =
  (typeof ASSISTANT_TOOL_CATALOG)[number]['name'];

const catalogByName: ReadonlyMap<string, AssistantToolCatalogEntry> = new Map(
  ASSISTANT_TOOL_CATALOG.map((entry) => [entry.name, entry]),
);

export function isAssistantCatalogToolName(
  name: string,
): name is AssistantCatalogToolName {
  return catalogByName.has(name);
}

export function getAssistantToolCatalogEntry(
  name: string,
): AssistantToolCatalogEntry | undefined {
  return catalogByName.get(name);
}

export const ASSISTANT_TOOL_CATALOG_BY_NAME = catalogByName;
