const limites = new Map();

/**
 * Identifica o IP da requisição.
 */
function obterIP(request) {
  const forwarded = request.headers.get("x-forwarded-for");

  if (forwarded) {
    return forwarded.split(",")[0].trim();
  }

  return request.headers.get("x-real-ip") || "ip-desconhecido";
}

/**
 * Limita requisições por IP e categoria.
 */
export function verificarLimite(
  request,
  categoria = "geral",
  limite = 5,
  janelaMs = 60 * 1000
) {
  const ip = obterIP(request);
  const identificador = `${categoria}:${ip}`;
  const agora = Date.now();

  const registro = limites.get(identificador);

  if (!registro || agora >= registro.expiraEm) {
    limites.set(identificador, {
      quantidade: 1,
      expiraEm: agora + janelaMs,
    });

    return {
      permitido: true,
      restante: limite - 1,
      retryAfter: 0,
    };
  }

  if (registro.quantidade >= limite) {
    return {
      permitido: false,
      restante: 0,
      retryAfter: Math.ceil(
        (registro.expiraEm - agora) / 1000
      ),
    };
  }

  registro.quantidade++;

  return {
    permitido: true,
    restante: limite - registro.quantidade,
    retryAfter: 0,
  };
}