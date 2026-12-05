import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../environments/environment';
import { Observable } from 'rxjs';
import { MunicipioDTO } from '../dtos/MunicipioDTO';

@Injectable({ providedIn: 'root' })
export class CadastrosFiscaisService {
  private readonly http = inject(HttpClient);
  private readonly url = `${environment.apiUrl}/cadastros-fiscais`;

  buscarMunicipios(): Observable<MunicipioDTO[]> {
    return this.http.get<MunicipioDTO[]>(this.url + `/municipios`);
  }
}
