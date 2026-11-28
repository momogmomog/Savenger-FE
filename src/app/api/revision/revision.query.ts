import { PageRequest, PageRequestImpl } from '../../shared/util/page-request';
import { SortDirection, SortQuery } from '../../shared/util/sort.query';
import { BetweenQuery } from '../../shared/util/between-query';
import { DEFAULT_PAGE_SIZE } from '../../shared/general.constants';

export interface RevisionQuery {
  page: PageRequest;
  sort: SortQuery;
  budgetId: number;
  revisionDate: BetweenQuery<string> | null;
  budgetStartDate: BetweenQuery<string> | null;
  autoRevise: boolean | null;
  comment: string | null;
}

export class RevisionQueryImpl implements RevisionQuery {
  page: PageRequest = new PageRequestImpl(0, DEFAULT_PAGE_SIZE);
  sort: SortQuery = { field: 'revisionDate', direction: SortDirection.DESC };
  budgetId: number;
  revisionDate: BetweenQuery<string> | null = null;
  budgetStartDate: BetweenQuery<string> | null = null;
  autoRevise: boolean | null = null;
  comment: string | null = null;

  constructor(budgetId: number | null = null) {
    this.budgetId = budgetId!;
  }
}
