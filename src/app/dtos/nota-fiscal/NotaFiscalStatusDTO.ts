import { StatusNotaFiscalEnum } from '../../enums/StatusNotaFiscalEnum';

export class NotaFiscalStatusDTO {
  id: number | undefined = 0;
  status: StatusNotaFiscalEnum = StatusNotaFiscalEnum.RASCUNHO;

  constructor(id: number | undefined, status: StatusNotaFiscalEnum) {
    this.id = id;
    this.status = status;
  }
}
