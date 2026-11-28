import { Component } from '@angular/core';
import {
  IonContent,
  IonRefresher,
  IonRefresherContent,
  RefresherCustomEvent,
} from '@ionic/angular/standalone';
import { ModalContentBaseComponent } from '../../../shared/modal/modals/modal-content-base.component';
import { ListDebtsComponent } from './list-debts.component';

export class ListDebtsModalPayload {
  constructor(
    public readonly budgetId: number,
    public readonly debtReceivedAmount: number | null = null,
    public readonly debtLendedAmount: number | null = null,
  ) {}
}

@Component({
  selector: 'app-list-debts-modal',
  standalone: true,
  template: `
    <ion-content [fullscreen]="true">
      <ion-refresher
        slot="fixed"
        (ionRefresh)="handleRefresh($event, listDebts)"
      >
        <ion-refresher-content></ion-refresher-content>
      </ion-refresher>

      <app-list-debts
        #listDebts
        [budgetId]="payload().budgetId"
        [debtReceivedAmount]="payload().debtReceivedAmount"
        [debtLendedAmount]="payload().debtLendedAmount"
        (updateTriggered)="setDismissalData(true)"
      >
      </app-list-debts>
    </ion-content>
  `,
  imports: [IonContent, IonRefresher, IonRefresherContent, ListDebtsComponent],
})
export class ListDebtsModal extends ModalContentBaseComponent<
  ListDebtsModalPayload,
  boolean
> {
  async handleRefresh(
    event: RefresherCustomEvent,
    listDebts: ListDebtsComponent,
  ): Promise<void> {
    await listDebts.onFilterChange();
    void event.target.complete();
  }
}
