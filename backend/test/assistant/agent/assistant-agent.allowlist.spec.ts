import {
  ASSISTANT_MEMORY_TOOL_NAMES,
  ASSISTANT_READ_TOOL_NAMES,
  ASSISTANT_TOOL_ALLOWLIST,
  ASSISTANT_WRITE_PROPOSAL_TOOL_NAMES,
  AssistantToolNotAllowedError,
  assertAssistantToolAllowed,
  isAssistantToolName,
  validateAssistantToolCall,
} from '../../../src/modules/assistant/agent/assistant-agent.allowlist';

const NON_ALLOWLISTED_TOOLS = [
  'bash',
  'shell',
  'read',
  'write',
  'edit',
  'grep',
  'glob',
  'webfetch',
  'websearch',
  'read_file',
  'write_file',
  'fetch',
  'confirm_pending_action',
  'cancel_pending_action',
  'execute_pending_action',
  'approve_pending_action',
  'confirm',
  'cancel',
  'execute',
  'approve',
  'list_assets ',
  'LIST_ASSETS',
  '',
];

describe('assistant tool allowlist', () => {
  it('is the single exact source of read, write-proposal, and memory tool names', () => {
    expect(ASSISTANT_READ_TOOL_NAMES).toEqual([
      'list_assets',
      'get_asset',
      'list_categories',
      'get_dashboard_indicators',
      'list_map_assets',
    ]);
    expect(ASSISTANT_WRITE_PROPOSAL_TOOL_NAMES).toEqual([
      'propose_asset_create',
      'propose_asset_update',
      'propose_asset_status_change',
      'propose_asset_soft_delete',
      'propose_category_create',
      'propose_category_update',
      'propose_category_delete',
    ]);
    expect(ASSISTANT_MEMORY_TOOL_NAMES).toEqual(['remember', 'forget']);
    expect(ASSISTANT_TOOL_ALLOWLIST).toEqual([
      ...ASSISTANT_READ_TOOL_NAMES,
      ...ASSISTANT_WRITE_PROPOSAL_TOOL_NAMES,
      ...ASSISTANT_MEMORY_TOOL_NAMES,
    ]);
    expect(new Set(ASSISTANT_TOOL_ALLOWLIST).size).toBe(
      ASSISTANT_TOOL_ALLOWLIST.length,
    );
    expect(ASSISTANT_TOOL_ALLOWLIST).toHaveLength(14);
    expect(Object.isFrozen(ASSISTANT_TOOL_ALLOWLIST)).toBe(true);
  });

  it('accepts every allowlisted GeoWathiq tool name', () => {
    for (const name of ASSISTANT_TOOL_ALLOWLIST) {
      expect(isAssistantToolName(name)).toBe(true);
      expect(validateAssistantToolCall(name)).toEqual({
        allowed: true,
        name,
      });
      expect(assertAssistantToolAllowed(name)).toBe(name);
    }
  });

  it('rejects any attempted tool name outside the allowlist', () => {
    for (const name of NON_ALLOWLISTED_TOOLS) {
      expect(isAssistantToolName(name)).toBe(false);
      expect(validateAssistantToolCall(name)).toEqual({
        allowed: false,
        name,
        reason: 'not_allowlisted',
      });
      expect(() => assertAssistantToolAllowed(name)).toThrow(
        AssistantToolNotAllowedError,
      );
    }
  });

  it('raises a safe fixed error without echoing the rejected name', () => {
    try {
      assertAssistantToolAllowed('bash');
      throw new Error('expected assertAssistantToolAllowed to throw');
    } catch (error) {
      expect(error).toBeInstanceOf(AssistantToolNotAllowedError);
      const notAllowed = error as AssistantToolNotAllowedError;
      expect(notAllowed.code).toBe('ASSISTANT_TOOL_NOT_ALLOWED');
      expect(notAllowed.message).toBe(
        'This tool is not available to the GeoWathiq assistant.',
      );
      expect(notAllowed.message).not.toContain('bash');
    }
  });
});
