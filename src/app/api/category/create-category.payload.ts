import { TransactionType } from '../transaction/transaction.type';

export interface CreateCategoryPayload {
  categoryName: string;
  budgetCap: number | null;
  budgetId: number;
  transactionType: TransactionType | null;
}

export interface UpdateCategoryPayload {
  categoryName: string;
  budgetCap: number | null;
  active: boolean;
  transactionType: TransactionType | null;
}
