import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { writeBatch } from 'firebase/firestore';
import { AuthService } from '../../core/auth/auth.service';
import { FIRESTORE } from '../../core/firebase/firebase';
import { TransactionInput } from '../../core/models/transaction.model';
import { ImportService } from './import.service';

vi.mock('firebase/firestore', () => ({
  collection: vi.fn(),
  doc: vi.fn(),
  writeBatch: vi.fn(),
}));

const expense: TransactionInput = {
  amount: 1000,
  date: new Date(2026, 11, 20),
  categoryId: 'c1',
  description: '',
  tags: [],
};

describe('ImportService', () => {
  const user = signal<{ uid: string } | null>({ uid: 'u1' });
  const set = vi.fn();
  const commit = vi.fn();

  beforeEach(() => {
    user.set({ uid: 'u1' });
    set.mockReset();
    commit.mockReset().mockResolvedValue(undefined);
    vi.mocked(writeBatch)
      .mockReset()
      .mockReturnValue({ set, commit } as never);
    TestBed.configureTestingModule({
      providers: [
        { provide: FIRESTORE, useValue: {} },
        { provide: AuthService, useValue: { user } },
      ],
    });
  });

  const run = (count: number) =>
    TestBed.inject(ImportService).importAll(Array.from({ length: count }, () => expense));

  it('splits a big file into batches of 500', async () => {
    await run(1001);

    expect(commit).toHaveBeenCalledTimes(3);
    expect(set).toHaveBeenCalledTimes(1001);
    expect(set.mock.calls[0][1]).toMatchObject({ source: 'csv', amount: 1000 });
  });

  it('says how many were saved when a batch fails', async () => {
    commit.mockResolvedValueOnce(undefined).mockRejectedValueOnce(new Error('x'));

    await expect(run(700)).rejects.toMatchObject({ saved: 500 });
  });

  it('refuses to import without a user', async () => {
    user.set(null);

    await expect(run(1)).rejects.toThrow('No signed-in user');
    expect(commit).not.toHaveBeenCalled();
  });
});
