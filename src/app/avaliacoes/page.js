
"use client";

import { useState } from "react";
import Link from "next/link";
import styles from "./avaliacoes.module.css";

export default function Avaliacoes() {
  const [nome, setNome] = useState("");
  const [nota, setNota] = useState(0);
  const [feedback, setFeedback] = useState("");
  const [carregando, setCarregando] = useState(false);
  const [resultado, setResultado] = useState(null);
  const [erro, setErro] = useState("");

  async function enviarAvaliacao(event) {
    event.preventDefault();

    setErro("");
    setResultado(null);

    if (nota < 1 || nota > 5) {
      setErro("Selecione uma nota de 1 a 5 estrelas.");
      return;
    }

    setCarregando(true);

    try {
      const resposta = await fetch("/api/analisar", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          nome,
          nota,
          feedback,
        }),
      });

      const dados = await resposta.json();

      if (!resposta.ok) {
        throw new Error(
          dados.erro || "Não foi possível enviar sua avaliação."
        );
      }

      setResultado(dados);
      setNome("");
      setNota(0);
      setFeedback("");

    } catch (error) {
      setErro(error.message);
    } finally {
      setCarregando(false);
    }
  }

  return (
    <main className={styles.main}>
      <header className={styles.header}>
        <Link href="/" className={styles.logo}>
          🔥 CASA BRASA
          <small>GASTRONOMIA BRASILEIRA</small>
        </Link>

        <Link href="/" className={styles.backButton}>
          Voltar ao início
        </Link>
      </header>

      <section className={styles.container}>
        <div className={styles.card}>
          <span className={styles.label}>
            SUA OPINIÃO É IMPORTANTE
          </span>

          <h1>Conte como foi sua experiência!</h1>

          <p className={styles.description}>
            Queremos saber o que você achou da Casa Brasa.
            Sua avaliação nos ajuda a melhorar cada vez mais.
          </p>

          <form onSubmit={enviarAvaliacao}>
            <div className={styles.field}>
              <label htmlFor="nome">Seu nome</label>

              <input
                id="nome"
                type="text"
                placeholder="Digite seu nome"
                value={nome}
                onChange={(e) => setNome(e.target.value)}
                maxLength={80}
                required
              />
            </div>

            <div className={styles.field}>
              <label>Como você avalia nossa experiência?</label>

              <div className={styles.stars}>
                {[1, 2, 3, 4, 5].map((estrela) => (
                  <button
                    key={estrela}
                    type="button"
                    className={
                      estrela <= nota
                        ? styles.starActive
                        : styles.star
                    }
                    onClick={() => setNota(estrela)}
                    aria-label={`${estrela} estrelas`}
                    aria-pressed={nota === estrela}
                  >
                    ★
                  </button>
                ))}
              </div>

              <span className={styles.ratingText}>
                {nota === 0
                  ? "Selecione sua nota"
                  : `${nota} de 5 estrelas`}
              </span>
            </div>

            <div className={styles.field}>
              <label htmlFor="feedback">
                Conte como foi sua experiência
              </label>

              <textarea
                id="feedback"
                placeholder="Escreva seu comentário sobre a comida, atendimento e ambiente..."
                value={feedback}
                onChange={(e) => setFeedback(e.target.value)}
                maxLength={2000}
                required
                rows={6}
              />

              <span className={styles.counter}>
                {feedback.length}/2000 caracteres
              </span>
            </div>

            {erro && (
              <div className={styles.error} role="alert">
                {erro}
              </div>
            )}

            {resultado && (
              <div className={styles.success} role="status">
                <h3>Obrigado pela sua avaliação! ❤️</h3>

                <p>
                  Sua avaliação foi recebida e analisada com sucesso.
                </p>

                <strong>
                  Classificação: {resultado.sentimento}
                </strong>

                <p>{resultado.justificativa}</p>

                <small>
                  Número da avaliação: {resultado.id}
                </small>
              </div>
            )}

            <button
              type="submit"
              className={styles.submitButton}
              disabled={carregando}
            >
              {carregando
                ? "Analisando sua avaliação..."
                : "Enviar avaliação"}
            </button>
          </form>

          <p className={styles.privacy}>
            Sua opinião é importante para a evolução da Casa Brasa.
          </p>
        </div>
      </section>

      <footer className={styles.footer}>
        CASA BRASA · GASTRONOMIA BRASILEIRA
      </footer>
    </main>
  );
}
