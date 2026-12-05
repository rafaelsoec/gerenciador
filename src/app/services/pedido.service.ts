import { inject, Injectable } from '@angular/core';
import { HttpClient, HttpErrorResponse, HttpParams, HttpResponse } from '@angular/common/http';
import { catchError, from, mergeMap, Observable, throwError } from 'rxjs';
import { PedidoDTO } from '../dtos/pedido/PedidoDTO';
import { RespostaPaginada } from '../dtos/RespostaPaginada';
import { PaginacaoParams } from './produto.service';
import { environment } from '../../environments/environment';

@Injectable({ providedIn: 'root' })
export class PedidoService {
  private readonly http = inject(HttpClient);
  private readonly url = `${environment.apiUrl}/pedidos`;

  gerarPdf(id: number): Observable<HttpResponse<Blob>> {
    return this.http
      .get(`${this.url}/${id}/pdf`, {
        responseType: 'blob',
        observe: 'response',
      })
      .pipe(
        catchError((erro: HttpErrorResponse) => {
          if (erro.error instanceof Blob) {
            return from(erro.error.text()).pipe(
              mergeMap((texto) => {
                let detalhe: any = texto;

                try {
                  detalhe = JSON.parse(texto);
                } catch {
                  // Resposta não é JSON: mantém o texto original.
                }

                return throwError(
                  () =>
                    new HttpErrorResponse({
                      error: detalhe,
                      status: erro.status,
                      statusText: erro.statusText,
                      headers: erro.headers,
                      url: erro.url ?? '',
                    }),
                );
              }),
            );
          }

          return throwError(() => erro);
        }),
      );
  }
  // ── Read ──────────────────────────────────────────────────────────────────

  /** GET /pedidos  →  lista paginada */
  listar(params: PaginacaoParams = {}): Observable<RespostaPaginada<PedidoDTO>> {
    const {
      page = 0,
      size = 20,
      sort = 'id,asc',
      texto = '',
      dataFim = '',
      dataInicio = '',
    } = params;
    const httpParams = new HttpParams()
      .set('page', page)
      .set('size', size)
      .set('texto', texto)
      .set('dataInicio', dataInicio)
      .set('dataFim', dataFim)
      .set('sort', sort);
    return this.http.get<RespostaPaginada<PedidoDTO>>(this.url, { params: httpParams });
  }

  listarPendentes(): Observable<Array<PedidoDTO>> {
    return this.http.get<Array<PedidoDTO>>(this.url + "/pendentes");
  }

  /** GET /pedidos/:id */
  buscarPorId(id: number): Observable<PedidoDTO> {
    return this.http.get<PedidoDTO>(`${this.url}/${id}`);
  }

  // ── Create ────────────────────────────────────────────────────────────────

  /** POST /pedidos  →  201 Created */
  criar(dados: Omit<PedidoDTO, 'id'>): Observable<PedidoDTO> {
    return this.http.post<PedidoDTO>(this.url, dados);
  }

  // ── Update ────────────────────────────────────────────────────────────────

  /** PUT /pedidos/:id */
  atualizar(id: number, dados: Partial<Omit<PedidoDTO, 'id'>>): Observable<PedidoDTO> {
    return this.http.put<PedidoDTO>(`${this.url}/${id}`, dados);
  }

  // ── Delete ────────────────────────────────────────────────────────────────

  /** DELETE /pedidos/:id  →  204 No Content */
  remover(id: number): Observable<void> {
    return this.http.delete<void>(`${this.url}/${id}`);
  }
}
