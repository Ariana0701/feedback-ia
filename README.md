# Casa Brasa — Sistema de Análise de Feedbacks com IA

Projeto acadêmico de Computação em Nuvem: aplicação web para receber avaliações de clientes, analisar automaticamente o sentimento do texto com inteligência artificial e disponibilizar os resultados em um painel administrativo.

## 1. Objetivo

A Casa Brasa é um restaurante fictício utilizado como cenário para demonstrar a integração de serviços em nuvem. O sistema classifica os feedbacks em três categorias:

- **Bom:** avaliação positiva.
- **Ruim:** avaliação negativa.
- **Neutro:** avaliação sem sentimento claramente positivo ou negativo.

Além da classificação, a IA fornece uma justificativa para o resultado. Os registros são armazenados e podem ser consultados pelo administrador.

## 2. Arquitetura e serviços utilizados

| Componente | Tecnologia | Responsabilidade |
|---|---|---|
| Interface | Next.js e React | Páginas e formulários |
| Backend | Next.js Route Handlers | Receber e processar requisições |
| Hospedagem principal | Vercel | Executar e disponibilizar a aplicação |
| Execução do backend na Vercel | Serverless Functions | Executar as rotas sob demanda |
| Inteligência artificial | Google Gemini API | Classificar os feedbacks |
| Banco de dados | Firebase Firestore | Armazenar os feedbacks |
| Armazenamento de arquivos | Amazon S3 | Guardar relatórios JSON |
| Monitoramento | Amazon CloudWatch | Registrar eventos e erros |
| Containerização | Docker | Empacotar a aplicação |
| Registro de imagens | Docker Hub | Armazenar a imagem Docker |
| Versionamento | Git e GitHub | Controlar o código-fonte |

### Modelo de execução: API e Serverless

O projeto possui uma API implementada por meio dos Route Handlers do Next.js. A API define os endpoints que recebem requisições HTTP e executam as operações do sistema.

Na hospedagem pela Vercel, essas rotas são executadas como funções serverless: a infraestrutura é gerenciada pela plataforma e as funções são executadas conforme as requisições recebidas.

O Docker oferece uma segunda forma de execução. Nesse cenário, a aplicação é executada dentro de um contêiner, utilizando o servidor Node.js do Next.js.

Portanto, **API e Serverless não são conceitos concorrentes**: API é a interface de comunicação; Serverless é o modelo de execução utilizado na hospedagem principal.

## 3. Diagrama de arquitetura

```mermaid
flowchart TD
    CLIENTE["Cliente"] --> FRONT["Frontend Next.js / React"]
    FRONT --> VERCEL["Vercel"]
    VERCEL --> API["API Serverless / Route Handlers"]

    API --> RL["Rate Limiting - Controle de requisições"]
    RL --> VALID["Validação dos dados"]
    VALID --> GEMINI["Google Gemini API"]
    GEMINI --> API

    API --> DB[("Firebase Firestore - NoSQL")]
    API --> S3[("Amazon S3 - Relatórios JSON")]
    API --> CW["Amazon CloudWatch - Logs"]

    API --> RESPONSE["Resultado da análise"]
    RESPONSE --> FRONT

    ADMIN["Administrador"] --> LOGIN["Página de Login"]
    LOGIN --> AUTH["API de autenticação"]
    AUTH --> SESSION["Sessão segura / Cookie HttpOnly"]
    SESSION --> DASH["Dashboard Administrativo"]

    DASH --> ADMINAPI["API administrativa protegida"]
    ADMINAPI --> DB
    ADMINAPI --> CW

    GITHUB["GitHub - Código fonte"] --> ACTIONS["GitHub Actions - CI/CD"]
    ACTIONS --> BUILD["Build da imagem Docker"]
    BUILD --> HUB["Docker Hub"]
    HUB -.-> CONTAINER["Execução alternativa via Docker"]

    class CLIENTE,ADMIN,GITHUB fill:#e8f0fe,stroke:#4775b8
    class GEMINI,DB,S3,CW,HUB fill:#e8f5e9,stroke:#4c956c
    class RL,VALID,AUTH,SESSION,ADMINAPI fill:#fff3cd,stroke:#b08a32
```
O mecanismo de rate limiting limita a quantidade de requisições por IP, contribuindo para a proteção contra abusos e para o controle do consumo dos serviços externos. A autenticação administrativa utiliza sessão protegida por cookie HttpOnly.

O fluxo principal começa no cliente, que envia um feedback pela interface. A API recebe o texto, solicita a classificação ao Gemini e armazena o resultado no Firestore. O relatório também é enviado ao Amazon S3, enquanto eventos da aplicação são registrados no CloudWatch.

O administrador acessa uma área protegida para consultar os feedbacks armazenados.

## 4. Banco de dados e modelo de dados

O projeto utiliza exclusivamente o **Firebase Firestore, um banco de dados NoSQL orientado a documentos**.

A escolha foi feita porque os registros de feedback são independentes e não exigem relacionamentos complexos entre várias tabelas. O Firestore permite armazenar documentos com estrutura flexível e integração com o Firebase Admin SDK.

### Coleção: `feedbacks`

Cada feedback é armazenado como um documento com os seguintes campos:

| Campo | Tipo | Descrição |
|---|---|---|
| `nome` | String | Nome informado pelo cliente |
| `texto` | String | Conteúdo do feedback |
| `sentimento` | String | Bom, Ruim ou Neutro |
| `justificativa` | String | Explicação da classificação |
| `data` | Timestamp | Data do registro |

**Decisão arquitetural:** o projeto não utiliza banco relacional, DynamoDB ou outro banco de dados. O Firestore é a única solução de banco de dados da aplicação. O Amazon S3 é utilizado para armazenamento de arquivos, não como banco de dados.

## 5. Endpoints da aplicação

| Método | Endpoint | Finalidade |
|---|---|---|
| POST | `/api/analisar` | Receber e analisar um feedback |
| GET | `/api/analisar` | Consultar feedbacks, mediante autenticação |
| POST | `/api/admin/login` | Realizar login administrativo |
| POST | `/api/admin/logout` | Encerrar a sessão administrativa |

## 6. Segurança

O projeto utiliza as seguintes medidas:

- Credenciais e chaves de serviços são fornecidas por variáveis de ambiente.
- O arquivo `.env.local` não deve ser versionado.
- O arquivo `.env.example` apresenta os nomes das variáveis necessárias, sem valores secretos.
- A área administrativa exige autenticação.
- A sessão utiliza assinatura HMAC, validade limitada e cookie com atributos de segurança.
- As consultas administrativas são protegidas por validação da sessão.
- A aplicação limita o tamanho dos campos de entrada.
- O Firebase Admin SDK e as credenciais AWS são utilizados no backend, sem exposição intencional no frontend.

Em uma implantação pública, também devem ser consideradas medidas adicionais, como limitação de requisições, proteção contra abuso, HTTPS e regras de acesso na infraestrutura.

## 7. Escalabilidade e disponibilidade

A arquitetura utiliza serviços gerenciados e execução serverless, reduzindo a necessidade de administrar servidores físicos ou máquinas virtuais.

### Escalabilidade

- **Vercel:** disponibiliza a aplicação e executa funções serverless sob demanda, permitindo escalar a execução conforme a demanda, respeitando os limites do plano e da infraestrutura.
- **Firebase Firestore:** banco de dados NoSQL gerenciado, com capacidade de escalabilidade e infraestrutura mantida pelo Google.
- **Amazon S3:** armazenamento de relatórios JSON, projetado para alta durabilidade e escalabilidade.
- **Google Gemini API:** realiza a classificação dos feedbacks, sujeita às cotas, limites de requisições e disponibilidade do serviço contratado.

### Disponibilidade

A disponibilidade da aplicação depende da infraestrutura da Vercel e dos serviços externos integrados, como Gemini, Firebase e AWS.

A utilização de serviços gerenciados reduz a necessidade de manutenção de infraestrutura própria, mas não elimina possíveis indisponibilidades de provedores ou falhas de comunicação entre serviços.

### Limitações e pontos de atenção

- O processamento dos feedbacks depende da disponibilidade e das cotas da API Gemini.
- O mecanismo de rate limiting utiliza memória local da instância, não sendo compartilhado entre diferentes instâncias serverless. Portanto, não representa um controle global de requisições em ambientes distribuídos.
- O sistema possui tentativas de repetição para determinadas falhas temporárias na comunicação com a IA, utilizando espera progressiva entre as tentativas.
- O comportamento sob carga, a latência e a quantidade de requisições simultâneas ainda precisam ser avaliados por testes de desempenho.
- O monitoramento via CloudWatch registra eventos e erros da aplicação, mas não substitui testes de disponibilidade ou monitoramento completo da infraestrutura.

### Região e infraestrutura

Os serviços AWS utilizados pelo projeto estão configurados na região `us-east-2` (Ohio).

A escolha da região considera aspectos de latência, disponibilidade e custos. A aplicação também depende da infraestrutura e das regiões utilizadas pelos demais provedores.

A capacidade máxima do sistema não foi estabelecida, pois ainda não foram realizados testes específicos de carga.

## 8. Docker e DevOps

O projeto possui um Dockerfile com construção em múltiplas etapas e execução da aplicação Next.js em um contêiner Node.js.

A imagem é publicada no Docker Hub:

- Repositório: `arianacampos/casa-brasa`
- Tags utilizadas: `latest` e `1.0`

O GitHub é utilizado para versionamento do código. A imagem Docker permite reproduzir a aplicação em outro ambiente compatível, desde que as variáveis de ambiente e os serviços externos estejam configurados.

## 9. Configuração e execução local

### Pré-requisitos

- Node.js
- npm
- Git

### Instalação

```bash
npm install
```

Crie o arquivo `.env.local` com as variáveis necessárias, utilizando `.env.example` como referência.

Nunca compartilhe ou publique os valores reais dessas credenciais.

### Executar em desenvolvimento

```bash
npm run dev
```

Acesse `http://localhost:3000`.

### Verificar o projeto

```bash
npm run lint
npm run build
```

### Executar com Docker

A aplicação utiliza variáveis de ambiente para acessar os serviços externos. Elas devem ser fornecidas ao contêiner de maneira segura.

```bash
docker build -t casa-brasa .
docker run -p 3000:3000 --env-file .env.local casa-brasa
```

Acesse `http://localhost:3000`.

## 10. Diferencial do projeto

O diferencial da Casa Brasa é transformar comentários escritos livremente pelos clientes em informações organizadas para apoiar a gestão do restaurante.

Em vez de apenas armazenar avaliações, o sistema utiliza inteligência artificial para identificar sentimentos, apresentar justificativas e facilitar a visualização dos resultados em um painel administrativo.

Essa funcionalidade pode ajudar o estabelecimento a identificar problemas recorrentes, acompanhar a satisfação dos clientes e priorizar melhorias no atendimento e nos serviços.

## 11. Serviços externos e custos

O projeto foi desenvolvido priorizando o uso de serviços com cotas gratuitas, buscando reduzir os custos de infraestrutura durante o desenvolvimento e a apresentação acadêmica.

### Estimativa de custos

| Serviço | Plano ou modalidade | Custo estimado |
|---|---|---|
| Vercel | Hobby | US$ 0 |
| Google Gemini API | Free Tier, quando disponível | US$ 0 dentro das cotas |
| Firebase Firestore | Cota gratuita | US$ 0 dentro das cotas |
| Amazon S3 | Free Tier, conforme elegibilidade | US$ 0 dentro das cotas |
| Amazon CloudWatch | Cota gratuita | US$ 0 dentro das cotas |
| GitHub | Plano utilizado | US$ 0 dentro dos limites |
| Docker Hub | Plano gratuito | US$ 0 dentro dos limites |

Os valores representam uma estimativa para um projeto acadêmico de baixo volume, não uma garantia de custo zero.

### Cotas gratuitas e controle de consumo

- **Gemini API:** o modelo utilizado é o Gemini 3.6 Flash. O uso depende da disponibilidade do Free Tier, limites de requisições e cotas do modelo. No plano gratuito, os dados enviados podem ser utilizados pelo Google para melhoria de seus produtos, conforme os termos aplicáveis.
- **Firestore:** oferece cota gratuita de 1 GiB de armazenamento, 50 mil leituras diárias, 20 mil gravações diárias e 20 mil exclusões diárias, além de cota de transferência de dados.
- **Amazon S3:** possui ofertas gratuitas para clientes elegíveis, incluindo armazenamento, requisições e transferência, sujeitas ao período e às condições da oferta.
- **Amazon CloudWatch:** possui cota gratuita de ingestão, armazenamento e consulta de logs. O projeto utiliza retenção de logs de uma semana para evitar acúmulo desnecessário.
- **Vercel:** a aplicação utiliza o plano Hobby para hospedagem, adequado a projetos pessoais e acadêmicos dentro dos limites e termos do plano.
- **GitHub e Docker Hub:** utilizados para versionamento, automação de build e armazenamento da imagem Docker, respeitando os limites dos planos gratuitos utilizados.

### Controle financeiro na AWS

Foi configurado um orçamento mensal de US$ 1,00 na AWS, com alertas de acompanhamento em 50%, 80% e 100% do orçamento, correspondentes a US$ 0,50, US$ 0,80 e US$ 1,00, respectivamente.

O orçamento tem como objetivo acompanhar o consumo e alertar sobre possíveis custos. Os alertas não representam, por si só, um bloqueio automático dos serviços.

### Estratégias de redução de custos

O projeto utiliza:

- Rate limiting para limitar requisições e reduzir abusos.
- Validação de dados antes do processamento pela IA.
- Tentativas controladas de repetição para falhas temporárias.
- Armazenamento de relatórios em formato JSON.
- Retenção limitada de logs.
- Serviços gerenciados e planos gratuitos, quando elegíveis.

As cotas, preços e condições de uso podem mudar. Portanto, os custos devem ser acompanhados nos painéis de faturamento dos provedores.


## 12. Estrutura principal do projeto

```text
feedback-ia/
├── .github/
│   └── workflows/
│       └── docker-publish.yml
├── evidencias/
├── public/
├── src/
│   ├── app/
│   │   ├── api/
│   │   ├── admin/
│   │   └── ...
│   └── lib/
├── .dockerignore
├── .env.example
├── .gitignore
├── Dockerfile
├── package.json
├── package-lock.json
├── next.config.mjs
└── README.md
```

- `src/app/`: páginas e rotas da aplicação.
- `src/app/api/`: endpoints responsáveis pelo processamento dos feedbacks e operações administrativas.
- `src/app/admin/`: interface do painel administrativo.
- `src/lib/`: módulos de integração com Firebase, AWS, autenticação e controle de requisições.
- `public/`: arquivos estáticos utilizados pela interface.
- `evidencias/`: registros e evidências dos testes e funcionamento do projeto.
- `.github/workflows/docker-publish.yml`: workflow de CI/CD responsável pela construção e publicação da imagem Docker.
- `Dockerfile`: configuração para construção da imagem da aplicação.
- `.dockerignore`: arquivos e diretórios excluídos do contexto de construção Docker.
- `.env.example`: exemplo das variáveis de ambiente necessárias para configuração.
- `package.json` e `package-lock.json`: configuração do projeto e gerenciamento de dependências.
- `README.md`: documentação técnica e instruções de utilização.
