import { Injectable } from '@angular/core';
import { BehaviorSubject, filter } from 'rxjs';
import { OtherUser, User } from './user';
import { UserRepository } from './user.repository';
import {
  FieldErrorWrapper,
  WrappedResponse,
} from '../../shared/util/field-error-wrapper';
import { ObjectUtils } from '../../shared/util/object-utils';
import {
  UpdatePasswordPayload,
  UpdateUserPayload,
} from './dto/update-user.payload';

@Injectable({ providedIn: 'root' })
export class UserService {
  private readonly currentUser: BehaviorSubject<User | undefined> =
    new BehaviorSubject<User | undefined>(undefined);
  public readonly currentUser$ = this.currentUser
    .asObservable()
    .pipe(filter((u) => !ObjectUtils.isNil(u)));

  constructor(private userRepository: UserRepository) {}

  public fetchUser(): void {
    this.userRepository
      .getUser()
      .subscribe((value) => this.currentUser.next(value));
  }

  public async updateUser(
    payload: UpdateUserPayload,
  ): Promise<WrappedResponse<User>> {
    const resp = await new FieldErrorWrapper(() =>
      this.userRepository.updateUser(payload),
    ).execute();

    if (resp.isSuccess) {
      this.currentUser.next(resp.response);
    }

    return resp;
  }

  public async updatePassword(
    payload: UpdatePasswordPayload,
  ): Promise<WrappedResponse<void>> {
    return await new FieldErrorWrapper(() =>
      this.userRepository.updatePassword(payload),
    ).execute();
  }

  public async fetchOtherUser(
    username: string,
  ): Promise<WrappedResponse<OtherUser>> {
    return await new FieldErrorWrapper(() =>
      this.userRepository.getOtherUser(username),
    ).execute();
  }

  public clearUser(): void {
    this.currentUser.next(undefined);
  }
}
