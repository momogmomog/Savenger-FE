import { TransactionType } from '../transaction/transaction.type';

export interface Category {
  id: number;
  categoryName: string;
  budgetCap: number;
  budgetId: number;
  active: boolean;
  transactionType: TransactionType | null;
}
