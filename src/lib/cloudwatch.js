
import {
  CloudWatchLogsClient,
  CreateLogStreamCommand,
  PutLogEventsCommand,
  DescribeLogStreamsCommand
} from "@aws-sdk/client-cloudwatch-logs";

const region = process.env.AWS_REGION;
const logGroupName = process.env.AWS_CLOUDWATCH_LOG_GROUP;

const client = new CloudWatchLogsClient({
  region,
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID,
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY
  }
});

export async function enviarLog(mensagem, nivel = "INFO") {
  try {
    const logStreamName = "feedback-ia-aplicacao";

    const streams = await client.send(
      new DescribeLogStreamsCommand({
        logGroupName,
        logStreamNamePrefix: logStreamName
      })
    );

    if (!streams.logStreams?.some(
      stream => stream.logStreamName === logStreamName
    )) {
      try {
        await client.send(
          new CreateLogStreamCommand({
            logGroupName,
            logStreamName
          })
        );
      } catch (error) {
        if (error.name !== "ResourceAlreadyExistsException") {
          throw error;
        }
      }
    }

    const descricao = JSON.stringify({
      nivel,
      mensagem,
      data: new Date().toISOString()
    });

    await client.send(
      new PutLogEventsCommand({
        logGroupName,
        logStreamName,
        logEvents: [
          {
            message: descricao,
            timestamp: Date.now()
          }
        ]
      })
    );

    console.log("Log enviado ao CloudWatch!");
  } catch (error) {
    console.error("Erro ao enviar log ao CloudWatch:", error.message);
  }
}
