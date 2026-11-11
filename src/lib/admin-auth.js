
import {
  createHmac,
  timingSafeEqual,
} from "node:crypto";

const COOKIE_NAME = "admin_session";
const SESSION_DURATION = 8 * 60 * 60 * 1000;

function gerarAssinatura(payload) {
  return createHmac(
    "sha256",
    process.env.ADMIN_SESSION_SECRET
  )
    .update(payload)
    .digest("base64url");
}

export function criarSessao() {
  const expiracao = Date.now() + SESSION_DURATION;

  const payload = Buffer.from(
    JSON.stringify({ expiracao })
  ).toString("base64url");

  const assinatura = gerarAssinatura(payload);

  return `${payload}.${assinatura}`;
}

export function validarSessao(token) {
  try {
    if (
      !token ||
      !process.env.ADMIN_SESSION_SECRET
    ) {
      return false;
    }

    const partes = token.split(".");

    if (partes.length !== 2) {
      return false;
    }

    const [payload, assinatura] = partes;
    const assinaturaEsperada = gerarAssinatura(payload);

    const assinaturaBuffer = Buffer.from(assinatura);
    const esperadaBuffer = Buffer.from(assinaturaEsperada);

    if (
      assinaturaBuffer.length !== esperadaBuffer.length ||
      !timingSafeEqual(assinaturaBuffer, esperadaBuffer)
    ) {
      return false;
    }

    const dados = JSON.parse(
      Buffer.from(payload, "base64url").toString("utf8")
    );

    return (
      Number.isFinite(dados.expiracao) &&
      dados.expiracao > Date.now()
    );
  } catch {
    return false;
  }
}

export function obterToken(request) {
  return request.cookies.get(COOKIE_NAME)?.value || null;
}

export function cookieSessao(token) {
  const seguro = process.env.NODE_ENV === "production";

  return [
    `${COOKIE_NAME}=${token}`,
    "HttpOnly",
    "Path=/",
    "SameSite=Strict",
    `Max-Age=${SESSION_DURATION / 1000}`,
    ...(seguro ? ["Secure"] : []),
  ].join("; ");
}

export function cookieExpirada() {
  return [
    `${COOKIE_NAME}=`,
    "HttpOnly",
    "Path=/",
    "SameSite=Strict",
    "Max-Age=0",
    ...(process.env.NODE_ENV === "production" ? ["Secure"] : []),
  ].join("; ");
}
