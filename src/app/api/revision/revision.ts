export interface Revision {
  id: number;
  revisionDate: string;
  budgetStartDate: string;
  balance: number;
  budgetCap: number | null;
  expensesAmount: number;
  earningsAmount: number;
  debtLendedAmount: number | null;
  debtReceivedAmount: number | null;
  prepaymentsAmount: number | null;
  compensationAmount: number | null;
  autoRevise: boolean;
  comment: string | null;
  budgetId: number;
}
