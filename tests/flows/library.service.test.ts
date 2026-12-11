import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  governedQuery: vi.fn(),
  order: vi.fn(),
  limit: vi.fn(),
  storeChunks: vi.fn(),
  rows: [] as unknown[],
  error: null as { message: string } | null,
}));

vi.mock('../../src/infrastructure/database', () => ({
  Database: {
    governedQuery: mocks.governedQuery,
  },
}));

vi.mock('../../lib/knowledge', () => ({
  storeChunks: mocks.storeChunks,
}));

import { importPrivateNotes, listPrivateDocuments } from '../../lib/library';

describe('private library service', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.rows = [{ id: 'doc-1', title: 'Mechanics notes', created_at: '2026-11-17T10:00:00Z' }];
    mocks.error = null;
    mocks.limit.mockImplementation(async () => ({ data: mocks.rows, error: mocks.error }));
    mocks.order.mockReturnValue({ limit: mocks.limit });
    mocks.governedQuery.mockReturnValue({ order: mocks.order });
    mocks.storeChunks.mockResolvedValue({ stored: 1, failed: 0, total: 1 });
  });

  it('lists only the authenticated user’s documents through the governed portal query', async () => {
    await expect(listPrivateDocuments('user-1', 'university')).resolves.toEqual([
      { id: 'doc-1', title: 'Mechanics notes', createdAt: '2026-11-17T10:00:00Z' },
    ]);

    expect(mocks.governedQuery).toHaveBeenCalledWith({
      table: 'documents',
      columns: 'id,title,created_at',
      userId: 'user-1',
      portalType: 'university',
    });
    expect(mocks.order).toHaveBeenCalledWith('created_at', { ascending: false });
    expect(mocks.limit).toHaveBeenCalledWith(100);
  });

  it('rejects malformed or failed reads instead of presenting a success-shaped empty library', async () => {
    mocks.rows = [{ id: 'doc-1' }];
    await expect(listPrivateDocuments('user-1', 'high_school')).rejects.toThrow('invalid document');

    mocks.rows = [];
    mocks.error = { message: 'permission denied' };
    await expect(listPrivateDocuments('user-1', 'high_school')).rejects.toThrow('permission denied');
  });

  it('stores pasted notes under the chosen subject with title metadata', async () => {
    await importPrivateNotes({
      userId: 'user-1',
      portalType: 'knowledge_explorer',
      subjectId: 'auto-eng',
      title: ' Braking notes ',
      text: 'Friction resists motion.',
    });

    expect(mocks.storeChunks).toHaveBeenCalledWith(expect.objectContaining({
      userId: 'user-1',
      portalType: 'knowledge_explorer',
      title: 'Braking notes',
      subjectId: 'auto-eng',
      chunks: [expect.objectContaining({
        content: 'Friction resists motion.',
        metadata: { source: 'Braking notes' },
      })],
    }));

    // The import is the real caller of storeChunks: a failed governed write
    // must reach the learner, and a partial result must not be reported as
    // success. No silent drop on the ingestion path.
    mocks.storeChunks.mockRejectedValueOnce(new Error('governed write failed'));
    await expect(importPrivateNotes({
      userId: 'user-1',
      portalType: 'knowledge_explorer',
      subjectId: 'auto-eng',
      title: 'Broken notes',
      text: 'Friction resists motion.',
    })).rejects.toThrow('governed write failed');

    const partial = { stored: 0, failed: 1, total: 1 };
    mocks.storeChunks.mockResolvedValueOnce(partial);
    await expect(importPrivateNotes({
      userId: 'user-1',
      portalType: 'knowledge_explorer',
      subjectId: 'auto-eng',
      title: 'Partial notes',
      text: 'Friction resists motion.',
    })).resolves.toEqual(partial);
  });

  it('stamps tier and domain node into chunk metadata when provided (Sprint D)', async () => {
    await importPrivateNotes({
      userId: 'user-1',
      portalType: 'university',
      subjectId: 'UNI-IMT-DIP-PLC',
      title: 'PLC notes',
      text: 'Ladder logic seals in.',
      tier: 'diploma',
      domainNode: 'factory_ops',
    });

    expect(mocks.storeChunks).toHaveBeenCalledWith(expect.objectContaining({
      chunks: [expect.objectContaining({
        content: 'Ladder logic seals in.',
        metadata: { source: 'PLC notes', tier: 'diploma', domainNode: 'factory_ops' },
      })],
    }));
  });

  it('fails closed on unknown tier or domain node keys (Sprint D)', async () => {
    await expect(importPrivateNotes({
      userId: 'user-1',
      portalType: 'university',
      subjectId: 'UNI-IMT-DIP-PLC',
      title: 'PLC notes',
      text: 'Ladder logic seals in.',
      tier: 'masters' as 'diploma',
    })).rejects.toThrow(/Unknown mechatronics tier/);

    await expect(importPrivateNotes({
      userId: 'user-1',
      portalType: 'university',
      subjectId: 'UNI-IMT-DIP-PLC',
      title: 'PLC notes',
      text: 'Ladder logic seals in.',
      domainNode: 'engine_room' as 'factory_ops',
    })).rejects.toThrow(/Unknown industrial domain node/);

    expect(mocks.storeChunks).not.toHaveBeenCalled();
  });
});
