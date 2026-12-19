export interface PrazoPreparo {
  numeroPedido: string | number;
  alvoMs: number;
  duracaoMinutos: number;
}

export type StatusPreparo = "novo" | "pronto" | "pago";

export function normalizarMinutosPreparo(valor: unknown): number {
  if (typeof valor === "number") {
    return Number.isFinite(valor) && valor > 0 ? Math.round(valor) : 0;
  }
  if (typeof valor === "string" && valor.trim()) {
    const n = Number(valor.trim());
    return Number.isFinite(n) && n > 0 ? Math.round(n) : 0;
  }
  return 0;
}

export function extrairTimestampMs(valor: unknown): number | null {
  if (!valor) return null;
  if (typeof valor === "number" && Number.isFinite(valor)) return valor;
  if (valor instanceof Date) return valor.getTime();
  if (
    typeof valor === "object" &&
    "toMillis" in valor &&
    typeof valor.toMillis === "function"
  ) {
    return valor.toMillis();
  }
  if (
    typeof valor === "object" &&
    "seconds" in valor &&
    typeof valor.seconds === "number"
  ) {
    return valor.seconds * 1000;
  }
  if (typeof valor === "string") {
    const parsed = Date.parse(valor);
    return Number.isFinite(parsed) ? parsed : null;
  }
  return null;
}

function chaveStorage(lojaId: string): string {
  return `preparo_pedido_${lojaId}`;
}

export function lerPreparoLocal(lojaId: string): PrazoPreparo | null {
  if (typeof window === "undefined" || !lojaId) return null;
  try {
    const raw = window.localStorage.getItem(chaveStorage(lojaId));
    if (!raw) return null;
    const data = JSON.parse(raw) as Partial<PrazoPreparo>;
    if (
      data.numeroPedido !== undefined &&
      typeof data.alvoMs === "number" &&
      data.alvoMs > 0 &&
      typeof data.duracaoMinutos === "number" &&
      data.duracaoMinutos > 0
    ) {
      return {
        numeroPedido: data.numeroPedido,
        alvoMs: data.alvoMs,
        duracaoMinutos: data.duracaoMinutos,
      };
    }
  } catch {
    // Ignora storage inválido
  }
  return null;
}

export function salvarPreparoLocal(lojaId: string, prazo: PrazoPreparo): void {
  if (typeof window === "undefined" || !lojaId) return;
  try {
    window.localStorage.setItem(chaveStorage(lojaId), JSON.stringify(prazo));
  } catch {
    // Ignora falha de escrita
  }
}

export function resolverAlvoPreparo(
  entrada: {
    numeroPedido: string | number;
    status: StatusPreparo;
    preparoAteMs?: number | null;
    tempoPreparoMinutos?: number | null;
    criadoEm?: unknown;
  },
  fallbackLocal?: PrazoPreparo | null,
): PrazoPreparo | null {
  if (entrada.status === "pago") return null;

  const minutos = normalizarMinutosPreparo(entrada.tempoPreparoMinutos);

  if (typeof entrada.preparoAteMs === "number" && entrada.preparoAteMs > 0) {
    const criadoMs =
      extrairTimestampMs(entrada.criadoEm) ?? entrada.preparoAteMs;
    const duracao =
      minutos > 0
        ? minutos
        : Math.max(1, Math.round((entrada.preparoAteMs - criadoMs) / 60_000));
    return {
      numeroPedido: entrada.numeroPedido,
      alvoMs: entrada.preparoAteMs,
      duracaoMinutos: duracao,
    };
  }

  if (minutos > 0) {
    const baseMs = extrairTimestampMs(entrada.criadoEm);
    if (baseMs) {
      return {
        numeroPedido: entrada.numeroPedido,
        alvoMs: baseMs + minutos * 60_000,
        duracaoMinutos: minutos,
      };
    }
  }

  if (
    fallbackLocal &&
    String(fallbackLocal.numeroPedido) === String(entrada.numeroPedido)
  ) {
    return fallbackLocal;
  }

  return null;
}

export function segundosRestantes(alvoMs: number, agoraMs: number): number {
  return Math.max(0, Math.ceil((alvoMs - agoraMs) / 1000));
}

export function formatarTempoPreparo(totalSegundos: number): string {
  const s = Math.max(0, Math.floor(totalSegundos));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const seg = s % 60;
  const mm = String(m).padStart(2, "0");
  const ss = String(seg).padStart(2, "0");
  return h > 0 ? `${String(h).padStart(2, "0")}:${mm}:${ss}` : `${mm}:${ss}`;
}

export function frasePreparoCliente(
  status: StatusPreparo,
  restantes: number,
): string {
  if (status === "pronto") return "Pronto para retirada";
  if (restantes === 0) return "Seu pedido pode estar pronto";
  if (restantes <= 180) return "Quase pronto";
  return "Preparando seu pedido";
}

export function frasePreparoLoja(
  status: StatusPreparo,
  restantes: number,
): string {
  if (status === "pronto") return "Pronto no balcão";
  if (restantes === 0) return "Tempo estimado concluído";
  if (restantes <= 180) return "Reta final do preparo";
  return "No prazo estimado";
}
