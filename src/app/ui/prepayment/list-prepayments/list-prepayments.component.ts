import {
  Component,
  effect,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  InfiniteScrollCustomEvent,
  IonBadge,
  IonButton,
  IonCard,
  IonCardContent,
  IonIcon,
  IonLabel,
  IonList,
  IonSegment,
  IonSegmentButton,
  IonSpinner,
  IonText,
  RefresherCustomEvent,
} from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import {
  add,
  addCircleOutline,
  chevronDownOutline,
  filter,
  funnel,
  layersOutline,
} from 'ionicons/icons';
import { Prepayment } from '../../../api/prepayment/prepayment';
import { PrepaymentService } from '../../../api/prepayment/prepayment.service';
import {
  PrepaymentQuery,
  PrepaymentQueryImpl,
} from '../../../api/prepayment/prepayment.query';
import { EmptyBudget } from '../../../api/budget/budget';
import { PaginatedListState } from '../../../shared/util/paginated-list.state';
import { TransactionUtils } from '../../../shared/util/transaction-utils';
import { ObjectUtils } from '../../../shared/util/object-utils';
import { ModalService } from '../../../shared/modal/modal.service';
import { ShellType } from '../../../shared/modal/shells/modal-shell.types';
import { ModalPresetsService } from '../../../shared/modal/modal-presets.service';
import { PrepaymentCardComponent } from '../prepayment-card/prepayment-card.component';
import { CreatePrepaymentModal } from '../create-prepayment-modal/create-prepayment.modal';
import { CreatePrepaymentModalPayload } from '../create-prepayment-modal/create-prepayment.modal.payload';
import { PrepaymentFilterModalComponent } from '../prepayment-filter-modal/prepayment-filter-modal.component';
import {
  PrepaymentFilterModalPayload,
  PrepaymentFilterModalResult,
} from '../prepayment-filter-modal/prepayment-filter-modal.payload';

export type PrepaymentTabStatus = 'ACTIVE' | 'COMPLETED' | 'ALL';

@Component({
  selector: 'app-list-prepayments',
  standalone: true,
  imports: [
    CommonModule,
    IonBadge,
    IonButton,
    IonCard,
    IonCardContent,
    IonIcon,
    IonLabel,
    IonList,
    IonSegment,
    IonSegmentButton,
    IonSpinner,
    IonText,
    PrepaymentCardComponent,
  ],
  templateUrl: './list-prepayments.component.html',
  styleUrls: ['./list-prepayments.component.scss'],
})
export class ListPrepaymentsComponent {
  protected readonly TransactionUtils = TransactionUtils;
  private prepaymentService = inject(PrepaymentService);
  private modalService = inject(ModalService);
  private modalPresetsService = inject(ModalPresetsService);

  budgetId = input.required<number>();
  embedded = input<boolean>(false);
  externalUpdateTrigger = input<number | null>(null);

  updateTriggered = output<void>();

  pagination = new PaginatedListState<Prepayment>();
  prepaymentsList = this.pagination.items;
  hasNextPage = this.pagination.hasNextPage;

  selectedTab = signal<PrepaymentTabStatus>('ACTIVE');
  isFiltering = signal<boolean>(false);
  isLoading = signal<boolean>(false);
  totalCount = signal<number>(0);

  query: PrepaymentQuery = new PrepaymentQueryImpl(null);

  constructor() {
    addIcons({
      add,
      addCircleOutline,
      chevronDownOutline,
      layersOutline,
      filter,
      funnel,
    });

    effect(() => {
      const trigger = this.externalUpdateTrigger();
      if (ObjectUtils.isNil(trigger)) {
        return;
      }
      void this.onFilterChange();
    });

    effect(() => {
      const bId = this.budgetId();
      if (bId === EmptyBudget.EMPTY_BUDGET_ID || bId < 0) {
        return;
      }

      this.query.budgetId = bId;
      void this.onFilterChange();
    });
  }

  async onFilterChange(): Promise<void> {
    const bId = this.budgetId();
    if (bId === EmptyBudget.EMPTY_BUDGET_ID || bId < 0) {
      return;
    }

    this.query.budgetId = bId;
    this.isLoading.set(true);
    try {
      await this.pagination.reload(this.query, () => this.fetchPrepayments());
    } finally {
      this.isLoading.set(false);
    }
  }

  async fetchPrepayments(): Promise<void> {
    const resp = await this.prepaymentService.search(this.query);

    if (resp.isSuccess && resp.response) {
      this.pagination.appendPage(resp.response, this.query);
      this.totalCount.set(resp.response.page?.totalElements ?? 0);
      this.syncFilterStatus();
    } else {
      console.error('Failed to load prepayments', resp.errors);
      void this.modalService.showDangerToast('Failed to load prepayments');
    }
  }

  private syncFilterStatus(): void {
    this.isFiltering.set(
      !!this.query.name ||
        !!this.query.amount ||
        !!this.query.remainingAmount ||
        !!this.query.paidUntil,
    );

    if (this.query.completed === false) {
      this.selectedTab.set('ACTIVE');
    } else if (this.query.completed === true) {
      this.selectedTab.set('COMPLETED');
    } else {
      this.selectedTab.set('ALL');
    }
  }

  onTabChange(event: CustomEvent): void {
    const tab = event.detail.value as PrepaymentTabStatus;
    if (!tab) {
      return;
    }
    this.selectedTab.set(tab);

    if (tab === 'ACTIVE') {
      this.query.completed = false;
    } else if (tab === 'COMPLETED') {
      this.query.completed = true;
    } else {
      this.query.completed = null;
    }

    void this.onFilterChange();
  }

  async loadMore(event?: InfiniteScrollCustomEvent): Promise<void> {
    if (event) {
      await this.pagination.loadMore(event, this.query, () =>
        this.fetchPrepayments(),
      );
      return;
    }

    if (!this.hasNextPage() || this.isLoading()) {
      return;
    }

    this.isLoading.set(true);
    try {
      this.query.page.pageNumber += 1;
      await this.fetchPrepayments();
    } finally {
      this.isLoading.set(false);
    }
  }

  async handleRefresh(event: RefresherCustomEvent): Promise<void> {
    await this.pagination.handleRefresh(event, () => this.onFilterChange());
  }

  async presentFilterModal(): Promise<void> {
    const resp = await this.modalService.openAndWait(
      PrepaymentFilterModalComponent,
      new PrepaymentFilterModalPayload(this.query),
      {
        shellType: ShellType.HEADER,
        title: 'Filter Prepayments',
      },
    );

    resp.ifConfirmed((result: PrepaymentFilterModalResult) => {
      if (result?.query) {
        Object.assign(this.query, result.query);
        void this.onFilterChange();
      }
    });
  }

  async onPrepaymentClick(prepayment: Prepayment): Promise<void> {
    const updatedPrepayment =
      await this.modalPresetsService.openPrepaymentDetails(
        prepayment.id,
        prepayment,
      );

    if (!ObjectUtils.isNil(updatedPrepayment)) {
      await this.onFilterChange();
      this.updateTriggered.emit();
    }
  }

  async onCreatePrepayment(): Promise<void> {
    const bId = this.budgetId();
    if (bId === EmptyBudget.EMPTY_BUDGET_ID || bId < 0) {
      return;
    }

    const resp = await this.modalService.openAndWait(
      CreatePrepaymentModal,
      new CreatePrepaymentModalPayload(bId),
      {
        shellType: ShellType.HEADER,
        title: 'Create Prepayment',
      },
    );

    resp.ifConfirmed(async (created) => {
      if (created?.id) {
        await this.onFilterChange();
        this.updateTriggered.emit();
      }
    });
  }
}
