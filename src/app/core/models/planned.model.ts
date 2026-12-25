// core/models/planned.model.ts
export type PlannedRecurrence = 'none' | 'monthly';
export type PlannedStatus = 'planned' | 'paid';

export interface Planned {
  readonly id: string;
  readonly label: string;
  readonly amount: number; // in millimes (integer), never a decimal
  readonly dueDate: Date;
  readonly categoryId: string;
  readonly recurrence: PlannedRecurrence;
  readonly status: PlannedStatus;
}

/** What the form produces: a new planned expense always starts as `planned`. */
export type PlannedInput = Omit<Planned, 'id' | 'status'>;
