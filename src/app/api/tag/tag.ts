import { TransactionType } from '../transaction/transaction.type';
import { Category } from '../category/category';

export interface Tag {
  id: number;
  tagName: string;
  budgetCap: number;
  budgetId: number;
  active: boolean;
  transactionType: TransactionType | null;
  categories?: Category[];
}
