import { Component } from '@angular/core';
import {
  IonContent,
  IonFab,
  IonFabButton,
  IonIcon,
  IonInfiniteScroll,
  IonInfiniteScrollContent,
  IonRefresher,
  IonRefresherContent,
} from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { add } from 'ionicons/icons';
import { ModalContentBaseComponent } from '../../../shared/modal/modals/modal-content-base.component';
import { ListPrepaymentsComponent } from './list-prepayments.component';

export class ListPrepaymentsModalPayload {
  constructor(public readonly budgetId: number) {}
}

@Component({
  selector: 'app-list-prepayments-modal',
  templateUrl: './list-prepayments.modal.html',
  styleUrls: ['./list-prepayments.modal.scss'],
  standalone: true,
  imports: [
    IonContent,
    IonRefresher,
    IonRefresherContent,
    IonIcon,
    IonInfiniteScroll,
    IonInfiniteScrollContent,
    IonFab,
    IonFabButton,
    ListPrepaymentsComponent,
  ],
})
export class ListPrepaymentsModal extends ModalContentBaseComponent<
  ListPrepaymentsModalPayload,
  boolean
> {
  constructor() {
    super();

    addIcons({ add });
  }
}
