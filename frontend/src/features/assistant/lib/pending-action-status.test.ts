import { describe, expect, it } from 'vitest'
import {
  PENDING_ACTION_ACTION_TYPE_KEYS,
  PENDING_ACTION_STATUS_BADGE_VARIANTS,
  PENDING_ACTION_STATUS_DESCRIPTION_KEYS,
  PENDING_ACTION_STATUS_ICONS,
  PENDING_ACTION_STATUS_LABEL_KEYS,
  PENDING_ACTION_STATUS_SURFACE_CLASSES,
  formatPendingActionResult,
  isPendingActionActionable,
  pendingActionExpiryDelay,
  resolvePendingActionStatus,
  toPendingActionViewModel,
} from './pending-action-status'
import type {
  AssistantActionType,
  AssistantPendingAction,
  AssistantPendingActionStatus,
} from '../types/assistant.types'

const ALL_STATUSES: AssistantPendingActionStatus[] = [
  'pending',
  'executed',
  'failed',
  'cancelled',
  'superseded',
  'expired',
]

const ALL_OPERATIONS: AssistantActionType[] = [
  'asset_create',
  'asset_update',
  'asset_status_change',
  'asset_soft_delete',
  'category_create',
  'category_update',
  'category_delete',
]

describe('pending-action-status maps', () => {
  it('maps every write operation to its assistant i18n label key', () => {
    for (const operation of ALL_OPERATIONS) {
      expect(PENDING_ACTION_ACTION_TYPE_KEYS[operation]).toMatch(
        /^pendingAction\.actionTypes\./,
      )
    }
    expect(PENDING_ACTION_ACTION_TYPE_KEYS).toEqual({
      asset_create: 'pendingAction.actionTypes.assetCreate',
      asset_update: 'pendingAction.actionTypes.assetUpdate',
      asset_status_change: 'pendingAction.actionTypes.assetStatusChange',
      asset_soft_delete: 'pendingAction.actionTypes.assetDelete',
      category_create: 'pendingAction.actionTypes.categoryCreate',
      category_update: 'pendingAction.actionTypes.categoryUpdate',
      category_delete: 'pendingAction.actionTypes.categoryDelete',
    })
  })

  it('maps all six statuses to labels, descriptions, variants, icons, and surfaces', () => {
    for (const status of ALL_STATUSES) {
      expect(PENDING_ACTION_STATUS_LABEL_KEYS[status]).toBe(
        `pendingAction.statuses.${status}`,
      )
      expect(PENDING_ACTION_STATUS_DESCRIPTION_KEYS[status]).toBe(
        `pendingAction.descriptions.${status}`,
      )
      expect(PENDING_ACTION_STATUS_BADGE_VARIANTS[status]).toBeTruthy()
      expect(PENDING_ACTION_STATUS_ICONS[status]).toBeTruthy()
      expect(PENDING_ACTION_STATUS_SURFACE_CLASSES[status]).toContain(
        '--color-',
      )
    }

    expect(PENDING_ACTION_STATUS_BADGE_VARIANTS).toEqual({
      pending: 'maintenance',
      executed: 'good',
      failed: 'out',
      cancelled: 'neutral',
      superseded: 'neutral',
      expired: 'neutral',
    })
    expect(PENDING_ACTION_STATUS_ICONS).toEqual({
      pending: 'triangle-alert',
      executed: 'check',
      failed: 'circle-alert',
      cancelled: 'x',
      superseded: 'x',
      expired: 'x',
    })
    expect(PENDING_ACTION_STATUS_SURFACE_CLASSES.pending).toContain(
      '--color-status-maintenance-bg',
    )
    expect(PENDING_ACTION_STATUS_SURFACE_CLASSES.executed).toContain(
      '--color-status-good-bg',
    )
  })
})

describe('pending-action expiry resolution', () => {
  const expiresAt = '2026-12-25T12:00:00.000Z'
  const expiryMs = Date.parse(expiresAt)

  it('keeps pending before expiry and expires at or after it', () => {
    expect(resolvePendingActionStatus('pending', expiresAt, expiryMs - 1)).toBe(
      'pending',
    )
    expect(resolvePendingActionStatus('pending', expiresAt, expiryMs)).toBe(
      'expired',
    )
    expect(resolvePendingActionStatus('pending', expiresAt, expiryMs + 1)).toBe(
      'expired',
    )
  })

  it('never overrides terminal statuses', () => {
    for (const status of ALL_STATUSES.filter((value) => value !== 'pending')) {
      expect(resolvePendingActionStatus(status, expiresAt, expiryMs + 1)).toBe(
        status,
      )
    }
  })

  it('leaves pending status alone when the expiry timestamp is invalid', () => {
    expect(resolvePendingActionStatus('pending', 'not-a-date', expiryMs)).toBe(
      'pending',
    )
    expect(pendingActionExpiryDelay('not-a-date', expiryMs)).toBeNull()
  })

  it('returns the delay until expiry and null once expired', () => {
    expect(pendingActionExpiryDelay(expiresAt, expiryMs - 5000)).toBe(5000)
    expect(pendingActionExpiryDelay(expiresAt, expiryMs)).toBeNull()
    expect(isPendingActionActionable('pending', expiresAt, expiryMs - 1)).toBe(
      true,
    )
    expect(isPendingActionActionable('pending', expiresAt, expiryMs)).toBe(
      false,
    )
    expect(
      isPendingActionActionable('cancelled', expiresAt, expiryMs - 1),
    ).toBe(false)
  })
})

describe('formatPendingActionResult', () => {
  it('formats an asset result with number, name, and outcome', () => {
    expect(
      formatPendingActionResult(
        {
          entityType: 'asset',
          entityId: 'asset-1',
          outcome: 'updated',
          assetNumber: 'AST-000001',
          name: 'Street light',
          status: 'needs_maintenance',
        },
        'en',
      ),
    ).toBe('AST-000001 — Street light — updated')
  })

  it('prefers the language-appropriate category name', () => {
    const result = {
      entityType: 'category',
      entityId: 'category-1',
      outcome: 'updated',
      nameAr: 'إضاءة',
      nameEn: 'Lighting',
    }
    expect(formatPendingActionResult(result, 'ar')).toBe(
      'category-1 — إضاءة — updated',
    )
    expect(formatPendingActionResult(result, 'en-GB')).toBe(
      'category-1 — Lighting — updated',
    )
  })

  it('falls back to entity id, avoids duplicating the identifier, and handles empty results', () => {
    expect(
      formatPendingActionResult(
        {
          entityType: 'asset',
          entityId: 'asset-1',
          outcome: 'deleted',
        },
        'en',
      ),
    ).toBe('asset-1 — deleted')
    expect(
      formatPendingActionResult(
        {
          entityId: 'same-id',
          name: 'same-id',
        },
        'en',
      ),
    ).toBe('same-id')
    expect(formatPendingActionResult(null, 'en')).toBeNull()
    expect(formatPendingActionResult({}, 'en')).toBeNull()
    expect(
      formatPendingActionResult({ assetNumber: '   ', name: '' }, 'en'),
    ).toBeNull()
  })
})

describe('toPendingActionViewModel', () => {
  it('copies the authoritative pending-action fields and display extras', () => {
    const action: AssistantPendingAction = {
      id: 'pending-1',
      conversationId: 'conversation-1',
      userId: 'user-1',
      operation: 'asset_soft_delete',
      targetId: 'asset-1',
      payload: {},
      summary: 'Delete asset AST-000001',
      status: 'pending',
      result: null,
      failureReason: null,
      expiresAt: '2026-12-25T12:00:00.000Z',
      resolvedAt: null,
      createdAt: '2026-12-25T11:30:00.000Z',
      updatedAt: '2026-12-25T11:30:00.000Z',
    }

    expect(toPendingActionViewModel(action)).toEqual({
      id: 'pending-1',
      conversationId: 'conversation-1',
      operation: 'asset_soft_delete',
      targetId: 'asset-1',
      targetLabel: null,
      summary: 'Delete asset AST-000001',
      status: 'pending',
      result: null,
      failureReason: null,
      expiresAt: '2026-12-25T12:00:00.000Z',
      createdAt: '2026-12-25T11:30:00.000Z',
      messageId: undefined,
    })

    expect(
      toPendingActionViewModel(action, {
        targetLabel: 'AST-000001 — Street light',
        messageId: 'message-1',
      }),
    ).toMatchObject({
      targetLabel: 'AST-000001 — Street light',
      messageId: 'message-1',
    })
  })
})
