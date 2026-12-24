import {
  Component,
  computed,
  inject,
  model,
  OnInit,
  output,
  signal,
  viewChild,
} from '@angular/core';
import {
  CommonModule,
  CurrencyPipe,
  DatePipe,
  PercentPipe,
} from '@angular/common';
import {
  ActionSheetController,
  IonAvatar,
  IonBadge,
  IonButton,
  IonButtons,
  IonCard,
  IonCardContent,
  IonCardHeader,
  IonCardSubtitle,
  IonCardTitle,
  IonContent,
  IonHeader,
  IonIcon,
  IonItem,
  IonLabel,
  IonList,
  IonNote,
  IonProgressBar,
  IonSegment,
  IonSegmentButton,
  IonTitle,
  IonToolbar,
} from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import {
  addCircleOutline,
  alertCircleOutline,
  arrowBack,
  calendarOutline,
  createOutline,
  ellipsisVertical,
  eyeOffOutline,
  eyeOutline,
  folderOpenOutline,
  layersOutline,
  pencilOutline,
  peopleOutline,
  personAddOutline,
  pricetagsOutline,
  stopCircleOutline,
  swapHorizontalOutline,
  trashOutline,
  walletOutline,
} from 'ionicons/icons';
import { BudgetStatistics } from '../../../api/budget/budget.statistics';
import { ModalService } from '../../../shared/modal/modal.service';
import { ManageParticipantsModal } from '../manage-participants/manage-participants.modal';
import { ShellType } from '../../../shared/modal/shells/modal-shell.types';
import { Category } from '../../../api/category/category';
import { CategoryService } from '../../../api/category/category.service';
import { CreateCategoryModal } from '../../category/create-category.modal';
import { EditCategoryModal } from '../../category/edit-category.modal';
import { TagService } from '../../../api/tag/tag.service';
import { Tag } from '../../../api/tag/tag';
import { CreateTagModal } from '../../tag/create-tag.modal';
import { EditTagModal } from '../../tag/edit-tag.modal';
import { TransactionType } from '../../../api/transaction/transaction.type';
import { TransactionUtils } from '../../../shared/util/transaction-utils';
import {
  CreateDebtModal,
  CreateDebtModalPayload,
} from '../../debt/create-debt-modal/create-debt.modal';
import { ListDebtsComponent } from '../../debt/list-debts/list-debts.component';
import { ListPrepaymentsComponent } from '../../prepayment/list-prepayments/list-prepayments.component';
import { ObjectUtils } from '../../../shared/util/object-utils';
import { RRuleUtils } from '../../../shared/util/rrule-utils';

export enum BudgetDetailsSectionTab {
  CATEGORIES = 'CATEGORIES',
  TAGS = 'TAGS',
  PARTICIPANTS = 'PARTICIPANTS',
}

@Component({
  selector: 'app-budget-details',
  standalone: true,
  imports: [
    CommonModule,
    CurrencyPipe,
    DatePipe,
    PercentPipe,
    IonContent,
    IonHeader,
    IonTitle,
    IonToolbar,
    IonButtons,
    IonButton,
    IonIcon,
    IonCard,
    IonCardContent,
    IonCardHeader,
    IonCardSubtitle,
    IonCardTitle,
    IonProgressBar,
    IonNote,
    IonLabel,
    IonItem,
    IonList,
    IonBadge,
    IonAvatar,
    IonSegment,
    IonSegmentButton,
    ListDebtsComponent,
    ListPrepaymentsComponent,
  ],
  templateUrl: './budget-details.component.html',
  styleUrls: ['./budget-details.component.scss'],
})
export class BudgetDetailsPage implements OnInit {
  private actionSheetCtrl = inject(ActionSheetController);
  private modalService = inject(ModalService);
  private categoryService = inject(CategoryService);
  private tagService = inject(TagService);

  protected readonly TransactionType = TransactionType;
  protected readonly TransactionUtils = TransactionUtils;
  protected readonly BudgetDetailsSectionTab = BudgetDetailsSectionTab;

  stats = model.required<BudgetStatistics>();
  protected categories = model<Category[]>([]);
  protected tags = model<Tag[]>([]);

  selectedTab = signal<BudgetDetailsSectionTab>(
    BudgetDetailsSectionTab.CATEGORIES,
  );
  debtUpdateTrigger = signal<number | null>(null);
  private listPrepayments = viewChild(ListPrepaymentsComponent);

  navigateAway = output<void>();
  editTriggered = output<void>();
  budgetUpdated = output<void>();
  refreshRequested = output<void>();

  usagePercentage = computed(() => {
    return TransactionUtils.getUtilizationPercentage(
      this.stats().expensesAmount,
      this.stats().budget.budgetCap,
    );
  });

  healthColor = computed(() => {
    return TransactionUtils.getUtilizationGradient(
      this.stats().expensesAmount,
      this.stats().budget.budgetCap,
    );
  });

  pendingTransactions = computed(() => {
    return this.stats().balance - this.stats().realBalance;
  });

  humanReadableRule = computed(() => {
    return (
      RRuleUtils.toHumanReadableText(this.stats().budget.recurringRule) ||
      this.stats().budget.recurringRule
    );
  });

  constructor() {
    addIcons({
      arrowBack,
      ellipsisVertical,
      walletOutline,
      peopleOutline,
      pencilOutline,
      createOutline,
      eyeOutline,
      eyeOffOutline,
      stopCircleOutline,
      trashOutline,
      personAddOutline,
      folderOpenOutline,
      layersOutline,
      pricetagsOutline,
      swapHorizontalOutline,
      addCircleOutline,
      calendarOutline,
      alertCircleOutline,
    });
  }

  async ngOnInit(): Promise<void> {
    await Promise.all([this.loadCategories(), this.loadTags()]);
  }

  private async loadCategories(): Promise<void> {
    this.categories.set(
      await this.categoryService.fetchAllCategories(this.stats().budget.id),
    );
  }

  private async loadTags(): Promise<void> {
    this.tags.set(await this.tagService.fetchAllTags(this.stats().budget.id));
  }

  protected async openBorrowFundsModal(): Promise<void> {
    const resp = await this.modalService.openAndWait(
      CreateDebtModal,
      new CreateDebtModalPayload(
        this.stats().budget,
        undefined,
        this.stats().realBalance,
      ),
      {
        shellType: ShellType.HEADER,
        title: 'Borrow Funds',
        showCloseButton: true,
      },
    );

    resp.ifConfirmed((createdDebt) => {
      if (!ObjectUtils.isNil(createdDebt?.id)) {
        this.debtUpdateTrigger.update((v) => (v || 0) + 1);
        this.refreshRequested.emit();
      }
    });
  }

  protected async openManageParticipantsModal(): Promise<void> {
    const modal = await this.modalService.open(
      ManageParticipantsModal,
      this.stats().budget,
      {
        shellType: ShellType.HEADER,
        title: `Manage Participants`,
        showCloseButton: true,
      },
    );

    const { data } = await modal.onDidDismiss();
    if (data) {
      this.stats.set({
        ...this.stats(),
        budget: data,
      });
      this.budgetUpdated.emit();
    }
  }

  protected async openAddCategoryModal(): Promise<void> {
    const reload = await this.modalService.openAndWait(
      CreateCategoryModal,
      this.stats().budget,
      {
        shellType: ShellType.HEADER,
        title: `Add Category`,
        showCloseButton: true,
      },
    );

    reload.ifConfirmed((confirmed) => {
      if (confirmed) {
        void this.loadCategories();
      }
    });
  }

  protected async openEditCategoryModal(category: Category): Promise<void> {
    const reload = await this.modalService.openAndWait(
      EditCategoryModal,
      category,
      {
        shellType: ShellType.HEADER,
        title: `Edit Category`,
        showCloseButton: true,
      },
    );

    reload.ifConfirmed((confirmed) => {
      if (confirmed) {
        void this.loadCategories();
      }
    });
  }

  protected async toggleCategoryActive(
    category: Category,
    event: Event,
  ): Promise<void> {
    event.stopPropagation();
    const nextActive = !category.active;
    const resp = await this.categoryService.update(category.id, {
      categoryName: category.categoryName,
      budgetCap: category.budgetCap,
      active: nextActive,
      transactionType: category.transactionType,
    });

    if (resp.isSuccess) {
      await this.modalService.showSuccess(
        nextActive ? 'Category shown' : 'Category hidden',
      );
      await this.loadCategories();
    } else {
      await this.modalService.showValidationErrors(
        resp.errors,
        'Failed to update category',
      );
    }
  }

  protected async openAddTagModal(): Promise<void> {
    const reload = await this.modalService.openAndWait(
      CreateTagModal,
      this.stats().budget,
      {
        shellType: ShellType.HEADER,
        title: `Add Tag`,
        showCloseButton: true,
      },
    );

    reload.ifConfirmed((confirmed) => {
      if (confirmed) {
        void this.loadTags();
      }
    });
  }

  protected async openEditTagModal(tag: Tag): Promise<void> {
    const reload = await this.modalService.openAndWait(EditTagModal, tag, {
      shellType: ShellType.HEADER,
      title: `Edit Tag`,
      showCloseButton: true,
    });

    reload.ifConfirmed((confirmed) => {
      if (confirmed) {
        void this.loadTags();
      }
    });
  }

  protected async toggleTagActive(tag: Tag, event: Event): Promise<void> {
    event.stopPropagation();
    const nextActive = !tag.active;
    const resp = await this.tagService.update(tag.id, {
      tagName: tag.tagName,
      budgetCap: tag.budgetCap,
      active: nextActive,
      budgetId: tag.budgetId,
      transactionType: tag.transactionType,
      categoryIds: (tag.categories || []).map((c) => c.id),
    });

    if (resp.isSuccess) {
      await this.modalService.showSuccess(
        nextActive ? 'Tag shown' : 'Tag hidden',
      );
      await this.loadTags();
    } else {
      await this.modalService.showValidationErrors(
        resp.errors,
        'Failed to update tag',
      );
    }
  }

  protected formatTagCategories(tag: Tag): string {
    return (tag.categories || []).map((c) => c.categoryName).join(', ');
  }

  protected onTabChange(event: CustomEvent): void {
    const val = event.detail.value as BudgetDetailsSectionTab;
    if (val) {
      this.selectedTab.set(val);
    }
  }

  async presentActionSheet(): Promise<void> {
    const actionSheet = await this.actionSheetCtrl.create({
      header: this.stats().budget.budgetName,
      buttons: [
        {
          text: 'Borrow Funds',
          icon: 'swap-horizontal-outline',
          handler: (): void => {
            void this.openBorrowFundsModal();
          },
        },
        {
          text: 'New Prepayment',
          icon: 'layers-outline',
          handler: (): void => {
            void this.listPrepayments()?.onCreatePrepayment();
          },
        },
        {
          text: 'Edit Budget',
          icon: 'pencil-outline',
          handler: (): void => {
            this.editTriggered.emit();
          },
        },
        {
          text: 'Manage Participants',
          icon: 'person-add-outline',
          handler: (): void => {
            void this.openManageParticipantsModal();
          },
        },
        {
          text: 'Add Category',
          icon: 'folder-open-outline',
          handler: (): void => {
            void this.openAddCategoryModal();
          },
        },
        {
          text: 'Add Tag',
          icon: 'pricetags-outline',
          handler: (): void => {
            void this.openAddTagModal();
          },
        },
        {
          text: 'Delete',
          role: 'destructive',
          icon: 'trash-outline',
          handler: (): void => {
            alert('del');
            console.log('Delete clicked');
          },
        },
        {
          text: 'Cancel',
          role: 'cancel',
          data: { action: 'cancel' },
        },
      ],
    });
    await actionSheet.present();
  }

  protected onNavigate(): void {
    this.navigateAway.emit();
  }
}
