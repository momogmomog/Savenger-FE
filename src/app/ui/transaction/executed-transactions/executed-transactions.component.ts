import {
  Component,
  computed,
  effect,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  IonBadge,
  IonButton,
  IonCard,
  IonCardContent,
  IonIcon,
  IonList,
  IonSegment,
  IonSegmentButton,
  IonSpinner,
  IonText,
} from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import {
  chevronDownOutline,
  closeCircleOutline,
  receiptOutline,
} from 'ionicons/icons';
import { Transaction } from '../../../api/transaction/transaction';
import { TransactionService } from '../../../api/transaction/transaction.service';
import {
  TransactionSearchQuery,
  TransactionSearchQueryImpl,
} from '../../../api/transaction/transactionSearchQuery';
import { PaginatedListState } from '../../../shared/util/paginated-list.state';
import { TransactionCardComponent } from '../transaction-card/transaction-card.component';
import { BudgetSliderService } from '../../budget/budget-slider/budget-slider.service';
import { ModalPresetsService } from '../../../shared/modal/modal-presets.service';
import { ModalService } from '../../../shared/modal/modal.service';
import { ShellType } from '../../../shared/modal/shells/modal-shell.types';
import { Budget } from '../../../api/budget/budget';
import { TransactionUtils } from '../../../shared/util/transaction-utils';
import { TransactionFilterModalComponent } from '../transaction-filter-modal/transaction-filter-modal.component';
import { TransactionFilterModalResult } from '../transaction-filter-modal/transaction-filter-modal.payload';
import { TransactionFilterState } from '../transaction-filter-modal/transaction-filter.state';

export enum ExecutedTransactionsRevisedFilter {
  ALL = 'ALL',
  UNREVISED = 'UNREVISED',
  REVISED = 'REVISED',
}

@Component({
  selector: 'app-executed-transactions',
  standalone: true,
  imports: [
    CommonModule,
    IonCard,
    IonCardContent,
    IonList,
    IonSegment,
    IonSegmentButton,
    IonBadge,
    IonButton,
    IonIcon,
    IonText,
    IonSpinner,
    TransactionCardComponent,
  ],
  templateUrl: './executed-transactions.component.html',
  styleUrls: ['./executed-transactions.component.scss'],
})
export class ExecutedTransactionsComponent {
  readonly ExecutedTransactionsRevisedFilter =
    ExecutedTransactionsRevisedFilter;
  protected readonly TransactionUtils = TransactionUtils;

  private transactionService = inject(TransactionService);
  protected budgetSliderService = inject(BudgetSliderService);
  private modalPresetsService = inject(ModalPresetsService);
  private modalService = inject(ModalService);

  budgetId = input.required<number>();
  recurringTransactionId = input<number | null>(null);
  prepaymentId = input<number | null>(null);
  debtId = input<number | null>(null);
  transferId = input<number | null>(null);
  revisionId = input<number | null>(null);
  unrevisedOnly = input<boolean>(false);
  enableSearchFilter = input<boolean>(false);
  hideRevisedSegment = input<boolean>(false);
  reloadTrigger = input<unknown>(null);
  sectionTitle = input<string>('Executed Transactions');

  transactionsUpdated = output<void>();

  showRevisedSegment = computed(
    () =>
      !this.hideRevisedSegment() &&
      this.revisionId() === null &&
      !this.unrevisedOnly(),
  );

  revisedFilter = signal<ExecutedTransactionsRevisedFilter>(
    ExecutedTransactionsRevisedFilter.ALL,
  );
  isLoading = signal<boolean>(false);
  totalCount = signal<number>(0);

  filterState = new TransactionFilterState();
  isFiltering = this.filterState.isFiltering;

  pagination = new PaginatedListState<Transaction>();
  transactionsList = this.pagination.items;
  hasNextPage = this.pagination.hasNextPage;

  private query: TransactionSearchQuery = new TransactionSearchQueryImpl(null);

  constructor() {
    addIcons({
      receiptOutline,
      chevronDownOutline,
      closeCircleOutline,
    });

    effect(() => {
      const bId = this.budgetId();
      const rTxId = this.recurringTransactionId();
      const prepId = this.prepaymentId();
      const dId = this.debtId();
      const tId = this.transferId();
      const revId = this.revisionId();
      const unrevised = this.unrevisedOnly();
      const revFilter = this.revisedFilter();
      this.reloadTrigger();

      if (
        bId >= 0 &&
        (rTxId !== null ||
          prepId !== null ||
          dId !== null ||
          tId !== null ||
          revId !== null ||
          unrevised)
      ) {
        this.syncQuery(
          bId,
          rTxId,
          prepId,
          dId,
          tId,
          revId,
          unrevised,
          revFilter,
        );
        void this.reloadTransactions();
      }
    });
  }

  private syncQuery(
    budgetId: number,
    recurringTransactionId: number | null,
    prepaymentId: number | null,
    debtId: number | null,
    transferId: number | null,
    revisionId: number | null,
    unrevisedOnly: boolean,
    revFilter: ExecutedTransactionsRevisedFilter,
  ): void {
    this.query.budgetId = budgetId;
    this.query.recurringTransactionId = recurringTransactionId;
    this.query.prepaymentId = prepaymentId;
    this.query.debtId = debtId;
    this.query.transferId = transferId;
    this.query.revisionId = revisionId;

    if (revisionId !== null) {
      this.query.revised = true;
    } else if (unrevisedOnly) {
      this.query.revised = false;
    } else if (revFilter === ExecutedTransactionsRevisedFilter.UNREVISED) {
      this.query.revised = false;
    } else if (revFilter === ExecutedTransactionsRevisedFilter.REVISED) {
      this.query.revised = true;
    } else {
      this.query.revised = null;
    }
  }

  async reloadTransactions(): Promise<void> {
    this.isLoading.set(true);
    try {
      await this.pagination.reload(this.query, () => this.fetchPage());
    } finally {
      this.isLoading.set(false);
    }
  }

  private async fetchPage(): Promise<void> {
    const pageData = await this.transactionService.search(this.query);
    if (pageData) {
      this.totalCount.set(pageData.page?.totalElements ?? 0);
      this.pagination.appendPage(pageData, this.query);
    }
  }

  async loadMorePage(): Promise<void> {
    if (!this.hasNextPage() || this.isLoading()) {
      return;
    }
    this.isLoading.set(true);
    try {
      this.query.page.pageNumber += 1;
      await this.fetchPage();
    } finally {
      this.isLoading.set(false);
    }
  }

  onRevisedSegmentChange(event: CustomEvent): void {
    const val = event.detail.value as ExecutedTransactionsRevisedFilter;
    if (val) {
      this.revisedFilter.set(val);
    }
  }

  async presentFilterOptions(): Promise<void> {
    const hideRevised = !this.showRevisedSegment();
    const resp = await this.modalService.openAndWait(
      TransactionFilterModalComponent,
      this.filterState.toModalPayload(this.budgetId(), this.query, hideRevised),
      {
        shellType: ShellType.HEADER,
        title: 'Filter Transactions',
      },
    );

    resp.ifConfirmed((result: TransactionFilterModalResult) => {
      this.filterState.applyFilterResult(
        this.query,
        result,
        this.query.revised,
      );
      if (!hideRevised) {
        if (result.query.revised === true) {
          this.revisedFilter.set(ExecutedTransactionsRevisedFilter.REVISED);
        } else if (result.query.revised === false) {
          this.revisedFilter.set(ExecutedTransactionsRevisedFilter.UNREVISED);
        } else {
          this.revisedFilter.set(ExecutedTransactionsRevisedFilter.ALL);
        }
      }
      void this.reloadTransactions();
    });
  }

  clearSearchFilters(): void {
    this.filterState.clear();
    const fresh = new TransactionSearchQueryImpl(this.budgetId());
    this.query.type = fresh.type;
    this.query.amount = fresh.amount;
    this.query.dateCreated = fresh.dateCreated;
    this.query.comment = fresh.comment;
    this.query.categoryIds = [];
    this.query.tagIds = [];
    this.query.userIds = [];
    void this.reloadTransactions();
  }

  private resolveBudget(): Budget {
    const bId = this.budgetId();
    const current = this.budgetSliderService.currentBudget();
    if (current.id === bId) {
      return current;
    }
    return (
      this.budgetSliderService.fetchedBudgets().find((b) => b.id === bId) ||
      current
    );
  }

  async onTransactionClick(transaction: Transaction): Promise<void> {
    const resp = await this.modalPresetsService.openTransactionDetails(
      transaction.id,
      this.resolveBudget(),
    );

    resp.ifConfirmed(async (reload) => {
      if (reload) {
        await this.reloadTransactions();
        this.transactionsUpdated.emit();
      }
    });
  }
}
