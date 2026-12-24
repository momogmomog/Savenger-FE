import { TransactionType } from '../transaction/transaction.type';

export interface CreateTagPayload {
  tagName: string;
  budgetCap: number | null;
  budgetId: number;
  transactionType: TransactionType | null;
  categoryIds: number[];
}

export interface UpdateTagPayload {
  tagName: string;
  budgetCap: number | null;
  active: boolean;
  budgetId: number;
  transactionType: TransactionType | null;
  categoryIds: number[];
}
