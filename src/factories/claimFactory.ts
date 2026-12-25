export type ClaimCategory = 'Medical' | 'Dental' | 'Vision' | 'Pharmacy';

export interface NewClaimPayload {
  claimant: string;
  category: ClaimCategory;
  amount: number;
  notes?: string;
}

let counter = 1;

export function buildClaim(overrides: Partial<NewClaimPayload> = {}): NewClaimPayload {
  const id = counter++;
  return {
    claimant: overrides.claimant ?? `Synthetic Factory Member ${id}`,
    category: overrides.category ?? 'Medical',
    amount: overrides.amount ?? 150.25 + id,
    notes: overrides.notes ?? `Deterministic test fixture #${id}`
  };
}
