import { Component, effect, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { BudgetSliderComponent } from '../../budget/budget-slider/budget-slider.component';
import {
  IonButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonIcon,
  IonRefresher,
  IonRefresherContent,
  IonText,
  IonTitle,
  IonToolbar,
  RefresherCustomEvent,
} from '@ionic/angular/standalone';
import { BudgetSliderService } from '../../budget/budget-slider/budget-slider.service';
import {
  TransactionQuery,
  TransactionQueryImpl,
} from '../../../api/transaction/transactionSearchQuery';
import { ModalService } from '../../../shared/modal/modal.service';
import { ShellType } from '../../../shared/modal/shells/modal-shell.types';
import { TransactionFilterModalComponent } from '../../transaction/transaction-filter-modal/transaction-filter-modal.component';
import { TransactionFilterModalResult } from '../../transaction/transaction-filter-modal/transaction-filter-modal.payload';
import { TransactionFilterState } from '../../transaction/transaction-filter-modal/transaction-filter.state';
import { TransactionUtils } from '../../../shared/util/transaction-utils';
import { AnalyticsBreakdownComponent } from '../analytics-breakdown/analytics-breakdown.component';

@Component({
  selector: 'app-list-analytics',
  templateUrl: './list-analytics.component.html',
  styleUrls: ['./list-analytics.component.scss'],
  imports: [
    BudgetSliderComponent,
    AnalyticsBreakdownComponent,
    IonContent,
    IonHeader,
    IonRefresher,
    IonRefresherContent,
    IonTitle,
    IonToolbar,
    IonIcon,
    IonButtons,
    IonButton,
    IonText,
    DatePipe,
  ],
})
export class ListAnalyticsComponent {
  protected readonly TransactionUtils = TransactionUtils;

  budget = this.budgetSliderService.currentBudget;
  filterState = new TransactionFilterState();
  isFiltering = this.filterState.isFiltering;

  query: TransactionQuery = new TransactionQueryImpl(null);
  activeQuery = signal<TransactionQuery | null>(null);
  reloadTrigger = signal<number>(0);

  constructor(
    private budgetSliderService: BudgetSliderService,
    private modalService: ModalService,
  ) {
    effect(() => {
      const budgetId = this.budget().id;
      if (budgetId !== BudgetSliderService.INITIAL_BUDGET.id) {
        this.filterState.clear();
        this.updateQuery(budgetId);
      }
    });
  }

  private updateQuery(budgetId: number): void {
    this.query = new TransactionQueryImpl(budgetId);
    this.query.revised = false;
    this.filterState.syncWithQuery(this.query);
    this.activeQuery.set({ ...this.query });
  }

  async handleRefresh(event: RefresherCustomEvent): Promise<void> {
    await this.budgetSliderService.refreshStatistic(this.budget().id);
    this.reloadTrigger.update((v) => v + 1);
    void event.target.complete();
  }

  async presentFilterOptions(): Promise<void> {
    const resp = await this.modalService.openAndWait(
      TransactionFilterModalComponent,
      this.filterState.toModalPayload(this.budget().id, this.query),
      {
        shellType: ShellType.HEADER,
        title: 'Filter Analytics',
      },
    );

    resp.ifConfirmed((result: TransactionFilterModalResult) => {
      this.filterState.applyFilterResult(this.query, result);
      this.activeQuery.set({ ...this.query });
    });
  }

  async onTransactionsUpdated(): Promise<void> {
    await this.budgetSliderService.refreshStatistic(this.budget().id);
  }
}
