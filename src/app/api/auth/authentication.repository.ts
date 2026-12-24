import { Injectable } from '@angular/core';
import { HttpClientService } from '../../shared/http/http-client.service';
import { HttpClientSecuredService } from '../../shared/http/http-client-secured.service';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';
import { Observable } from 'rxjs';
import { AuthTokenDto } from './dto/auth-token.dto';
import { Endpoints } from '../../shared/http/endpoints';
import { User } from '../user/user';

@Injectable({ providedIn: 'root' })
export class AuthenticationRepository {
  constructor(
    private http: HttpClientService,
    private securedHttp: HttpClientSecuredService,
  ) {}

  public login(loginDto: LoginDto): Observable<AuthTokenDto> {
    return this.http.post<null, AuthTokenDto>(Endpoints.LOGIN, null, {
      withCredentials: true,
      headers: {
        Authorization:
          'Basic ' + btoa(`${loginDto.username}:${loginDto.password}`),
      },
    });
  }

  public register(registerDto: RegisterDto): Observable<User> {
    return this.http.post<RegisterDto, User>(Endpoints.REGISTER, registerDto);
  }

  public logout(): Observable<void> {
    return this.securedHttp.post<null, void>(Endpoints.LOGOUT, null);
  }

  public logoutAll(): Observable<void> {
    return this.securedHttp.post<null, void>(Endpoints.LOGOUT_ALL, null);
  }
}
