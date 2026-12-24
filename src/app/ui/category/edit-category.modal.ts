import { Component, signal } from '@angular/core';
import { ModalContentBaseComponent } from '../../shared/modal/modals/modal-content-base.component';
import { Category } from '../../api/category/category';
import { CategoryService } from '../../api/category/category.service';
import { LoaderComponent } from '../../shared/loader/loader.component';
import { ShowLoader } from '../../shared/loader/show.loader.decorator';
import { FieldError } from '../../shared/field-error/field-error';
import {
  CategoryFormComponent,
  CategoryFormValue,
} from './category-form/category-form.component';
import { ModalService } from '../../shared/modal/modal.service';

@Component({
  template: ` <app-loader loaderName="editCatLoader"></app-loader>
    <app-category-form
      [budgetId]="payload().budgetId"
      [category]="payload()"
      [errors]="errors()"
      (formSubmitted)="onFormSubmit($event)"
    ></app-category-form>`,
  imports: [LoaderComponent, CategoryFormComponent],
})
export class EditCategoryModal extends ModalContentBaseComponent<
  Category,
  boolean
> {
  errors = signal<FieldError[]>([]);

  constructor(
    private categoryService: CategoryService,
    private modalService: ModalService,
  ) {
    super();
  }

  @ShowLoader({ name: 'editCatLoader' })
  async onFormSubmit(payload: CategoryFormValue): Promise<void> {
    this.errors.set([]);

    const resp = await this.categoryService.update(this.payload().id, {
      categoryName: payload.categoryName,
      budgetCap: payload.budgetCap,
      active: payload.active,
      transactionType: payload.transactionType,
    });

    if (resp.isSuccess) {
      await this.modalService.showSuccess('Category updated');
      void this.close(true);
      return;
    }

    this.errors.set(resp.errors);
  }
}
