
import {
  S3Client,
  PutObjectCommand,
} from "@aws-sdk/client-s3";

// Configuração do cliente S3
const s3 = new S3Client({
  region: process.env.AWS_REGION || "us-east-2",
});

// Nome do bucket
const bucket = process.env.AWS_S3_BUCKET;

// Função para enviar arquivos ao S3
export async function enviarArquivoS3({
  nomeArquivo,
  conteudo,
  contentType = "application/json",
  pasta = "relatorios",
}) {
  if (!bucket) {
    throw new Error("Nome do bucket S3 não configurado.");
  }

  if (!nomeArquivo || conteudo === undefined || conteudo === null) {
    throw new Error("Nome do arquivo e conteúdo são obrigatórios.");
  }

  const comando = new PutObjectCommand({
    Bucket: bucket,
    Key: `${pasta}/${nomeArquivo}`,
    Body: conteudo,
    ContentType: contentType,
    ServerSideEncryption: "AES256",
  });

  const resultado = await s3.send(comando);

  console.log("Arquivo enviado ao S3:", nomeArquivo);

  return {
    mensagem: "Arquivo enviado ao S3 com sucesso!",
    bucket,
    arquivo: `${pasta}/${nomeArquivo}`,
    etag: resultado.ETag,
  };
}
