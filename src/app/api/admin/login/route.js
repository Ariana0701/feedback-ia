
import { timingSafeEqual } from "node:crypto";
import {
  criarSessao,
  cookieSessao,
} from "@/lib/admin-auth";

export async function POST(request) {
  try {
    const senhaConfigurada = process.env.ADMIN_PASSWORD;

    if (!senhaConfigurada) {
      console.error("ADMIN_PASSWORD não configurada.");

      return Response.json(
        { erro: "Configuração do servidor incompleta." },
        { status: 500 }
      );
    }

    const body = await request.json();

    if (
      !body ||
      typeof body.senha !== "string" ||
      !body.senha
    ) {
      return Response.json(
        { erro: "Informe a senha." },
        { status: 400 }
      );
    }

    const senhaInformada = Buffer.from(body.senha);
    const senhaCorreta = Buffer.from(senhaConfigurada);

    const senhaValida =
      senhaInformada.length === senhaCorreta.length &&
      timingSafeEqual(senhaInformada, senhaCorreta);

    if (!senhaValida) {
      return Response.json(
        { erro: "Senha incorreta." },
        { status: 401 }
      );
    }

    const token = criarSessao();

    return Response.json(
      { mensagem: "Login realizado com sucesso." },
      {
        headers: {
          "Set-Cookie": cookieSessao(token),
          "Cache-Control": "no-store",
        },
      }
    );
  } catch (error) {
    console.error("Erro no login administrativo:", error);

    return Response.json(
      { erro: "Não foi possível realizar o login." },
      { status: 500 }
    );
  }
}
