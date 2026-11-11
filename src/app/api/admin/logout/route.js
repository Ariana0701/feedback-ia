
import { cookieExpirada } from "@/lib/admin-auth";

export async function POST() {
  try {
    return Response.json(
      { mensagem: "Logout realizado com sucesso." },
      {
        headers: {
          "Set-Cookie": cookieExpirada(),
          "Cache-Control": "no-store",
        },
      }
    );
  } catch (error) {
    console.error("Erro no logout administrativo:", error);

    return Response.json(
      { erro: "Não foi possível realizar o logout." },
      { status: 500 }
    );
  }
}
