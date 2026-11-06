
import { GoogleGenAI } from "@google/genai";
import { db } from "@/lib/firebase-admin";
import { enviarLog } from "@/lib/cloudwatch";
import { enviarArquivoS3 } from "@/lib/s3";

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
});

// Função para tentar novamente quando houver falha temporária
async function analisarComTentativas(feedback) {
  const maxTentativas = 3;

  for (let tentativa = 1; tentativa <= maxTentativas; tentativa++) {
    try {
      const response = await ai.models.generateContent({
        model: "gemini-3.6-flash",
        contents: `
          Analise o sentimento deste feedback de um cliente
          de um estabelecimento de fast food.

          Classifique o sentimento em apenas uma categoria:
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

      await new Promise(resolve => setTimeout(resolve, espera));
    }
  }
}

export async function POST(request) {
  try {
    // 1. Receber o feedback
    const body = await request.json();
    const { feedback } = body;

    // 2. Validar o texto
    if (
      !feedback ||
      typeof feedback !== "string" ||
      !feedback.trim()
    ) {
      return Response.json(
        { erro: "O feedback é obrigatório." },
        { status: 400 }
      );
    }

    if (feedback.length > 2000) {
      return Response.json(
        { erro: "O feedback deve ter no máximo 2000 caracteres." },
        { status: 400 }
      );
    }

    // 3. Registrar recebimento no CloudWatch
    await enviarLog(
      "Novo feedback recebido para análise.",
      "INFO"
    );

    // 4. Enviar para o Gemini
    const resultado = await analisarComTentativas(feedback.trim());

    // 5. Validar a classificação
    const sentimentosValidos = ["Bom", "Ruim", "Neutro"];

    if (!sentimentosValidos.includes(resultado.sentimento)) {
      throw new Error("A IA retornou uma classificação inválida.");
    }

    if (
      typeof resultado.justificativa !== "string" ||
      !resultado.justificativa.trim()
    ) {
      throw new Error("A IA não retornou uma justificativa válida.");
    }

    // 6. Salvar o feedback no Firestore
    const dataAnalise = new Date();

    const documento = await db.collection("feedbacks").add({
      texto: feedback.trim(),
      sentimento: resultado.sentimento,
      justificativa: resultado.justificativa,
      data: dataAnalise,
    });

    // 7. Preparar o relatório JSON
    const relatorio = {
      id: documento.id,
      feedback: feedback.trim(),
      sentimento: resultado.sentimento,
      justificativa: resultado.justificativa,
      data: dataAnalise.toISOString(),
    };

    // 8. Enviar relatório ao Amazon S3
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
          `Falha ao enviar relatório ao S3. Tipo: ${erroS3.name || "Erro desconhecido"}`,
          "ERROR"
        );
      } catch (erroLog) {
        console.error("Falha ao registrar erro no CloudWatch:", erroLog);
      }
    }

    // 9. Registrar resultado no CloudWatch
    await enviarLog(
      `Feedback analisado e salvo. Sentimento: ${resultado.sentimento}`,
      "INFO"
    );

    // 10. Retornar o resultado
    return Response.json({
      mensagem: armazenamentoS3.sucesso
        ? "Feedback analisado, salvo e relatório enviado ao S3!"
        : "Feedback analisado e salvo no Firestore, mas houve falha no envio ao S3.",
      id: documento.id,
      feedback: feedback.trim(),
      sentimento: resultado.sentimento,
      justificativa: resultado.justificativa,
      armazenamentoS3,
    });

  } catch (error) {
    console.error("Erro ao analisar feedback:", error);

    // Registrar erro no CloudWatch
    try {
      await enviarLog(
        `Erro ao processar feedback. Tipo: ${error.name || "Erro desconhecido"}`,
        "ERROR"
      );
    } catch (erroLog) {
      console.error("Falha ao registrar erro no CloudWatch:", erroLog);
    }

    const status = error.status || error.error?.code;

    if ([429, 500, 503, 504].includes(status)) {
      return Response.json(
        {
          erro: "O serviço de IA está temporariamente indisponível. Tente novamente mais tarde."
        },
        { status: 503 }
      );
    }

    return Response.json(
      { erro: "Não foi possível analisar e salvar o feedback." },
      { status: 500 }
    );
  }
}
