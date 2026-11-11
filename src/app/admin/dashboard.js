
"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import styles from "./admin.module.css";

export default function AdminDashboard() {
  const router = useRouter();

  const [avaliacoes, setAvaliacoes] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState("");
  const [pesquisa, setPesquisa] = useState("");
  const [filtro, setFiltro] = useState("Todas");

  // Carregar avaliações do Firebase
  useEffect(() => {
    async function carregarAvaliacoes() {
      try {
        const resposta = await fetch("/api/analisar", {
          cache: "no-store",
        });

        if (resposta.status === 401) {
          router.replace("/admin/login");
          return;
        }

        const dados = await resposta.json();

        if (!resposta.ok) {
          throw new Error(
            dados.erro || "Erro ao carregar avaliações."
          );
        }

        setAvaliacoes(dados.avaliacoes || []);
      } catch (error) {
        setErro(error.message);
      } finally {
        setCarregando(false);
      }
    }

    carregarAvaliacoes();
  }, [router]);

  // Encerrar sessão administrativa
  async function sair() {
    try {
      const resposta = await fetch("/api/admin/logout", {
        method: "POST",
      });

      if (!resposta.ok) {
        throw new Error("Não foi possível encerrar a sessão.");
      }
    } catch (error) {
      setErro(error.message);
      return;
    }

    router.replace("/admin/login");
    router.refresh();
  }

  // Calcular quantidade de avaliações por sentimento
  const quantidadeBom = avaliacoes.filter(
    (item) => item.sentimento === "Bom"
  ).length;

  const quantidadeRuim = avaliacoes.filter(
    (item) => item.sentimento === "Ruim"
  ).length;

  const quantidadeNeutro = avaliacoes.filter(
    (item) => item.sentimento === "Neutro"
  ).length;

  // Aplicar pesquisa e filtros
  const filtradas = useMemo(() => {
    return avaliacoes.filter((item) => {
      const correspondeFiltro =
        filtro === "Todas" || item.sentimento === filtro;

      const termo = pesquisa.toLowerCase();

      const correspondePesquisa =
        (item.nome || "").toLowerCase().includes(termo) ||
        (item.feedback || "").toLowerCase().includes(termo);

      return correspondeFiltro && correspondePesquisa;
    });
  }, [avaliacoes, filtro, pesquisa]);

  // Formatar data
  function formatarData(data) {
    if (!data) return "Data não informada";

    const valor = new Date(data);

    if (Number.isNaN(valor.getTime())) {
      return "Data não informada";
    }

    return valor.toLocaleString("pt-BR");
  }

  // Limitar nota entre zero e cinco estrelas
  function formatarEstrelas(nota) {
    const valor = Math.min(5, Math.max(0, Number(nota) || 0));

    return {
      preenchidas: "★".repeat(valor),
      vazias: "☆".repeat(5 - valor),
    };
  }

  return (
    <main className={styles.main}>
      <header className={styles.header}>
        <div className={styles.brand}>
          <span>🔥 CASA BRASA</span>
          <small>PAINEL ADMINISTRATIVO</small>
        </div>

        <button
          className={styles.logout}
          onClick={sair}
        >
          Sair do painel
        </button>
      </header>

      <section className={styles.container}>
        <div className={styles.heading}>
          <div>
            <span className={styles.eyebrow}>
              VISÃO GERAL
            </span>

            <h1>Dashboard de avaliações</h1>

            <p>
              Acompanhe a experiência dos clientes da Casa Brasa.
            </p>
          </div>

          <span className={styles.secure}>
            🔒 Área protegida
          </span>
        </div>

        {erro && (
          <div className={styles.error} role="alert">
            {erro}
          </div>
        )}

        {/* Indicadores gerais */}
        <section className={styles.stats}>
          <article className={styles.statCard}>
            <span>Total de avaliações</span>
            <strong>{avaliacoes.length}</strong>
            <small>Registros carregados</small>
          </article>

          <article className={styles.statCard}>
            <span>Classificações positivas</span>
            <strong className={styles.good}>
              {quantidadeBom}
            </strong>
            <small>Sentimento Bom</small>
          </article>

          <article className={styles.statCard}>
            <span>Classificações negativas</span>
            <strong className={styles.bad}>
              {quantidadeRuim}
            </strong>
            <small>Sentimento Ruim</small>
          </article>

          <article className={styles.statCard}>
            <span>Classificações neutras</span>
            <strong className={styles.neutral}>
              {quantidadeNeutro}
            </strong>
            <small>Sentimento Neutro</small>
          </article>
        </section>

        {/* Lista de avaliações */}
        <section className={styles.listSection}>
          <div className={styles.listHeading}>
            <div>
              <h2>Avaliações recebidas</h2>
              <p>
                Comentários analisados pela inteligência artificial.
              </p>
            </div>

            <span className={styles.count}>
              {filtradas.length} resultado(s)
            </span>
          </div>

          {/* Pesquisa e filtros */}
          <div className={styles.filters}>
            <input
              type="search"
              placeholder="Pesquisar por nome ou comentário..."
              value={pesquisa}
              onChange={(event) =>
                setPesquisa(event.target.value)
              }
            />

            <select
              value={filtro}
              onChange={(event) =>
                setFiltro(event.target.value)
              }
            >
              <option value="Todas">
                Todas as classificações
              </option>

              <option value="Bom">Bom</option>
              <option value="Ruim">Ruim</option>
              <option value="Neutro">Neutro</option>
            </select>
          </div>

          {carregando ? (
            <div className={styles.message}>
              Carregando avaliações...
            </div>
          ) : filtradas.length === 0 ? (
            <div className={styles.message}>
              Nenhuma avaliação encontrada.
            </div>
          ) : (
            <div className={styles.tableWrapper}>
              <table className={styles.table}>
                <thead>
                  <tr>
                    <th>Cliente</th>
                    <th>Avaliação</th>
                    <th>Comentário</th>
                    <th>Análise da IA</th>
                    <th>Data</th>
                  </tr>
                </thead>

                <tbody>
                  {filtradas.map((item) => {
                    const estrelas = formatarEstrelas(item.nota);

                    return (
                      <tr key={item.id}>
                        <td className={styles.customer}>
                          {item.nome || "Cliente"}
                        </td>

                        <td>
                          <span className={styles.stars}>
                            {estrelas.preenchidas}
                            {estrelas.vazias}
                          </span>
                        </td>

                        <td className={styles.comment}>
                          {item.feedback || "Sem comentário"}
                        </td>

                        {/* Classificação e justificativa separadas */}
                        <td>
                          <div className={styles.analysisCell}>
                            <span
                              className={`${styles.badge} ${
                                item.sentimento === "Bom"
                                  ? styles.badgeGood
                                  : item.sentimento === "Ruim"
                                  ? styles.badgeBad
                                  : styles.badgeNeutral
                              }`}
                            >
                              {item.sentimento || "Neutro"}
                            </span>

                            <small className={styles.justification}>
                              {item.justificativa ||
                                "Justificativa não disponível."}
                            </small>
                          </div>
                        </td>

                        <td className={styles.date}>
                          {formatarData(item.data)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <footer className={styles.footer}>
          CASA BRASA · SISTEMA DE ANÁLISE DE FEEDBACKS COM IA
        </footer>
      </section>
    </main>
  );
}
