
import { GoogleGenAI } from "@google/genai";
import { obterFirestore } from "@/lib/firebase-admin";
import { enviarLog } from "@/lib/cloudwatch";
import { enviarArquivoS3 } from "@/lib/s3";
import {
  obterToken,
  validarSessao,
} from "@/lib/admin-auth";

// Inicialização do Gemini somente quando necessário
let ai;

function obterIA() {
  if (ai) {
    return ai;
  }

  const apiKey = process.env.GEMINI_API_KEY;

  if (!apiKey) {
    throw new Error("A chave da API do Gemini não foi configurada.");
  }

  ai = new GoogleGenAI({ apiKey });

  return ai;
}

// Tenta novamente quando ocorre uma falha temporária
async function analisarComTentativas(feedback) {
  const maxTentativas = 3;
  const modeloIA = obterIA();

  for (let tentativa = 1; tentativa <= maxTentativas; tentativa++) {
    try {
      const response = await modeloIA.models.generateContent({
        model: "gemini-3.6-flash",
        contents: `
          Analise o sentimento deste feedback de um cliente
          de um restaurante brasileiro.

          Classifique em apenas uma categoria:
          Bom, Ruim ou Neutro.

          Retorne somente um JSON neste formato:
          {
            "sentimento": "Bom",
            "justificativa": "Explicação breve da classificação."
          }

          Feedback do cliente: ${feedback}
        `,
        config: {
          responseMimeType: "application/json",
          temperature: 0.1,
        },
      });

      return JSON.parse(response.text);

    } catch (error) {
      const status = error.status || error.error?.code;
      const erroTemporario = [429, 500, 503, 504].includes(status);

      if (!erroTemporario || tentativa === maxTentativas) {
        throw error;
      }

      const espera = 1000 * Math.pow(2, tentativa - 1);

      console.log(
        `Tentativa ${tentativa} falhou. Nova tentativa em ${espera / 1000}s.`
      );

      await new Promise((resolve) => setTimeout(resolve, espera));
    }
  }
}

// POST: receber, analisar e salvar avaliações
export async function POST(request) {
  try {
    // 1. Receber os dados
    const body = await request.json();

    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return Response.json(
        { erro: "Dados inválidos." },
        { status: 400 }
      );
    }

    const { feedback } = body;

    // 2. Validar o comentário
    if (
      typeof feedback !== "string" ||
      !feedback.trim()
    ) {
      return Response.json(
        { erro: "O comentário é obrigatório." },
        { status: 400 }
      );
    }

    if (feedback.trim().length > 2000) {
      return Response.json(
        { erro: "O comentário deve ter no máximo 2000 caracteres." },
        { status: 400 }
      );
    }

    // 3. Validar o nome
    if (
      body.nome !== undefined &&
      (
        typeof body.nome !== "string" ||
        !body.nome.trim() ||
        body.nome.trim().length > 80
      )
    ) {
      return Response.json(
        { erro: "Informe um nome válido de até 80 caracteres." },
        { status: 400 }
      );
    }

    const nome = body.nome?.trim() || "Cliente";

    // 4. Registrar recebimento no CloudWatch
    await enviarLog(
      "Nova avaliação recebida para análise.",
      "INFO"
    );

    // 5. Enviar comentário ao Gemini
    const resultado = await analisarComTentativas(
      feedback.trim()
    );

    // 6. Validar o resultado da IA
    const sentimentosValidos = ["Bom", "Ruim", "Neutro"];

    if (
      !resultado ||
      !sentimentosValidos.includes(resultado.sentimento)
    ) {
      throw new Error("A IA retornou uma classificação inválida.");
    }

    if (
      typeof resultado.justificativa !== "string" ||
      !resultado.justificativa.trim()
    ) {
      throw new Error("A IA não retornou uma justificativa válida.");
    }

    // 7. Inicializar Firestore somente durante a requisição
    const db = obterFirestore();

    // Salvar avaliação no Firestore
    const dataAnalise = new Date();

    const documento = await db.collection("feedbacks").add({
      nome,
      texto: feedback.trim(),
      sentimento: resultado.sentimento,
      justificativa: resultado.justificativa,
      data: dataAnalise,
    });

    // 8. Preparar relatório para o S3
    const relatorio = {
      id: documento.id,
      nome,
      feedback: feedback.trim(),
      sentimento: resultado.sentimento,
      justificativa: resultado.justificativa,
      data: dataAnalise.toISOString(),
    };

    // 9. Enviar relatório ao Amazon S3
    let armazenamentoS3 = {
      sucesso: false,
      arquivo: null,
    };

    try {
      const envio = await enviarArquivoS3({
        nomeArquivo: `feedback-${documento.id}.json`,
        conteudo: JSON.stringify(relatorio, null, 2),
      });

      armazenamentoS3 = {
        sucesso: true,
        arquivo: envio.arquivo,
      };

      await enviarLog(
        `Relatório enviado ao S3: ${envio.arquivo}`,
        "INFO"
      );

    } catch (erroS3) {
      console.error("Erro ao enviar relatório ao S3:", erroS3);

      try {
        await enviarLog(
          "Falha ao enviar relatório ao S3.",
          "ERROR"
        );
      } catch (erroLog) {
        console.error(
          "Falha ao registrar erro no CloudWatch:",
          erroLog
        );
      }
    }

    // 10. Registrar resultado no CloudWatch
    await enviarLog(
      `Avaliação analisada e salva. Sentimento: ${resultado.sentimento}`,
      "INFO"
    );

    // 11. Retornar resultado
    return Response.json({
      mensagem: armazenamentoS3.sucesso
        ? "Avaliação analisada, salva e enviada ao S3!"
        : "Avaliação salva no Firestore, mas houve falha no envio ao S3.",
      id: documento.id,
      nome,
      feedback: feedback.trim(),
      sentimento: resultado.sentimento,
      justificativa: resultado.justificativa,
      armazenamentoS3,
    });

  } catch (error) {
    console.error("Erro ao analisar avaliação:", error);

    try {
      await enviarLog(
        `Erro ao processar avaliação. Tipo: ${error.name || "Erro desconhecido"}`,
        "ERROR"
      );
    } catch (erroLog) {
      console.error(
        "Falha ao registrar erro no CloudWatch:",
        erroLog
      );
    }

    const status = error.status || error.error?.code;

    if ([429, 500, 503, 504].includes(status)) {
      return Response.json(
        {
          erro: "O serviço de IA está temporariamente indisponível. Tente novamente mais tarde.",
        },
        { status: 503 }
      );
    }

    return Response.json(
      { erro: "Não foi possível analisar e salvar a avaliação." },
      { status: 500 }
    );
  }
}

// GET: consultar avaliações para o painel administrativo
export async function GET(request) {
  try {
    // 1. Obter o token da sessão administrativa
    const token = obterToken(request);

    // 2. Verificar se a sessão é válida
    if (!token || !validarSessao(token)) {
      return Response.json(
        { erro: "Acesso não autorizado. Faça login." },
        {
          status: 401,
          headers: {
            "Cache-Control": "no-store",
          },
        }
      );
    }

    // 3. Inicializar Firestore somente após validar a sessão
    const db = obterFirestore();

    // Consultar avaliações no Firestore
    const snapshot = await db
      .collection("feedbacks")
      .orderBy("data", "desc")
      .limit(100)
      .get();

    const avaliacoes = snapshot.docs.map((doc) => {
      const dados = doc.data();

      return {
        id: doc.id,
        nome: dados.nome || "Cliente",
        feedback: dados.texto || dados.feedback || "",
        sentimento: dados.sentimento || "Neutro",
        justificativa: dados.justificativa || "",
        data: dados.data?.toDate
          ? dados.data.toDate().toISOString()
          : dados.data || null,
      };
    });

    // 4. Retornar avaliações
    return Response.json(
      { avaliacoes },
      {
        headers: {
          "Cache-Control": "no-store",
        },
      }
    );

  } catch (error) {
    console.error("Erro ao consultar avaliações:", error);

    return Response.json(
      { erro: "Não foi possível carregar as avaliações." },
      { status: 500 }
    );
  }
}
