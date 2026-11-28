import {
  Component,
  computed,
  effect,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import { CommonModule, CurrencyPipe, DatePipe } from '@angular/common';
import {
  ActionSheetController,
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
  IonLabel,
  IonSegment,
  IonSegmentButton,
  IonTitle,
  IonToolbar,
} from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import {
  arrowBack,
  calendarOutline,
  checkmarkCircleOutline,
  ellipsisVertical,
  removeCircleOutline,
  swapHorizontalOutline,
  trashOutline,
  walletOutline,
} from 'ionicons/icons';
import { Transfer, TransferFull } from '../../../api/transfer/transfer';
import { TransferTransaction } from '../../../api/transfer/transaction/transfer-transaction';
import { BudgetStatistics } from '../../../api/budget/budget.statistics';
import { Budget } from '../../../api/budget/budget';
import { ExecutedTransactionsComponent } from '../../transaction/executed-transactions/executed-transactions.component';
import { TransactionUtils } from '../../../shared/util/transaction-utils';

@Component({
  selector: 'app-transfer-details',
  standalone: true,
  imports: [
    CommonModule,
    CurrencyPipe,
    DatePipe,
    IonHeader,
    IonToolbar,
    IonButtons,
    IonButton,
    IonIcon,
    IonTitle,
    IonContent,
    IonCard,
    IonCardHeader,
    IonCardSubtitle,
    IonCardTitle,
    IonCardContent,
    IonBadge,
    IonLabel,
    IonSegment,
    IonSegmentButton,
    ExecutedTransactionsComponent,
  ],
  templateUrl: './transfer-details.component.html',
  styleUrls: ['./transfer-details.component.scss'],
})
export class TransferDetailsComponent {
  protected readonly TransactionUtils = TransactionUtils;
  private actionSheetCtrl = inject(ActionSheetController);

  transfer = input.required<Transfer | TransferFull>();
  transferTransaction = input<TransferTransaction | null>(null);
  sourceStats = input<BudgetStatistics | null>(null);
  receiverStats = input<BudgetStatistics | null>(null);
  perspectiveBudgetId = input<number | null>(null);
  transactionsReloadTrigger = input<number>(0);

  navigateAway = output<void>();
  sendFundsTriggered = output<void>();
  archiveTriggered = output<void>();
  revertTransactionTriggered = output<void>();
  transactionsUpdated = output<void>();

  selectedTransactionsBudgetId = signal<number>(-1);

  isActive = computed(() => Boolean(this.transfer().active));

  isSourcePerspective = computed(() => {
    const pId = this.perspectiveBudgetId();
    return pId !== null && pId === this.transfer().sourceBudgetId;
  });

  isReceiverPerspective = computed(() => {
    const pId = this.perspectiveBudgetId();
    return pId !== null && pId === this.transfer().receiverBudgetId;
  });

  sourceBudgetFallback = computed<Budget | null>(() => {
    const t = this.transfer() as Partial<TransferFull>;
    return t.sourceBudget ?? null;
  });

  sourceBudgetName = computed(
    () =>
      this.sourceStats()?.budget?.budgetName ||
      this.sourceBudgetFallback()?.budgetName ||
      `Budget #${this.transfer().sourceBudgetId}`,
  );

  receiverBudgetName = computed(
    () =>
      this.receiverStats()?.budget?.budgetName ||
      this.transfer().receiverBudget?.budgetName ||
      `Budget #${this.transfer().receiverBudgetId}`,
  );

  canRevertTransferTransaction = computed(() => {
    const tx = this.transferTransaction();
    if (!tx) {
      return false;
    }
    return !tx.sourceTransaction?.revised && !tx.receiverTransaction?.revised;
  });

  heroColorClass = computed(() => {
    if (this.isReceiverPerspective()) {
      return 'income';
    }
    if (this.isSourcePerspective()) {
      return 'expense';
    }
    return '';
  });

  constructor() {
    addIcons({
      arrowBack,
      ellipsisVertical,
      swapHorizontalOutline,
      checkmarkCircleOutline,
      calendarOutline,
      walletOutline,
      removeCircleOutline,
      trashOutline,
    });

    effect(() => {
      const t = this.transfer();
      const pId = this.perspectiveBudgetId();
      const currentSelected = this.selectedTransactionsBudgetId();

      if (
        currentSelected !== t.sourceBudgetId &&
        currentSelected !== t.receiverBudgetId
      ) {
        if (pId === t.receiverBudgetId) {
          this.selectedTransactionsBudgetId.set(t.receiverBudgetId);
        } else {
          this.selectedTransactionsBudgetId.set(t.sourceBudgetId);
        }
      }
    });
  }

  onBudgetSegmentChange(event: CustomEvent): void {
    const val = Number(event.detail.value);
    if (!Number.isNaN(val) && val > 0) {
      this.selectedTransactionsBudgetId.set(val);
    }
  }

  async presentActionSheet(): Promise<void> {
    const buttons = [];

    if (this.isActive()) {
      buttons.push({
        text: 'Send Funds',
        icon: 'swap-horizontal-outline',
        handler: (): void => {
          this.sendFundsTriggered.emit();
        },
      });
    }

    if (this.canRevertTransferTransaction()) {
      buttons.push({
        text: 'Revert Transfer Transaction',
        role: 'destructive',
        icon: 'trash-outline',
        handler: (): void => {
          this.revertTransactionTriggered.emit();
        },
      });
    }

    if (this.isActive()) {
      buttons.push({
        text: 'Hide Transfer',
        role: 'destructive',
        icon: 'remove-circle-outline',
        handler: (): void => {
          this.archiveTriggered.emit();
        },
      });
    }

    buttons.push({
      text: 'Cancel',
      role: 'cancel',
    });

    const sheet = await this.actionSheetCtrl.create({
      header: `${this.sourceBudgetName()} sends to ${this.receiverBudgetName()}`,
      buttons,
    });

    await sheet.present();
  }
}
