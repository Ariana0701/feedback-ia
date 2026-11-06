
"use client";

import { useState } from "react";

export default function Home() {
  const [feedback, setFeedback] = useState("");
  const [resultado, setResultado] = useState(null);
  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState("");

  async function analisarFeedback(event) {
    event.preventDefault();

    if (!feedback.trim()) {
      setErro("Digite um feedback antes de analisar.");
      return;
    }

    setCarregando(true);
    setErro("");
    setResultado(null);

    try {
      const resposta = await fetch("/api/analisar", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          feedback: feedback,
        }),
      });

      const dados = await resposta.json();

      if (!resposta.ok) {
        throw new Error(
          dados.erro || dados.mensagem || "Erro ao analisar feedback."
        );
      }

      setResultado(dados);
    } catch (error) {
      setErro(error.message || "Não foi possível conectar à API.");
    } finally {
      setCarregando(false);
    }
  }

  const cores = {
    Bom: "#16a34a",
    Ruim: "#dc2626",
    Neutro: "#ca8a04",
  };

  return (
    <main
      style={{
        minHeight: "100vh",
        background: "#f1f5f9",
        padding: "40px 20px",
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        fontFamily: "Arial, sans-serif",
      }}
    >
      <section
        style={{
          background: "#ffffff",
          width: "100%",
          maxWidth: "650px",
          padding: "35px",
          borderRadius: "16px",
          boxShadow: "0 4px 20px rgba(0,0,0,0.08)",
        }}
      >
        <h1
          style={{
            textAlign: "center",
            color: "#1e293b",
            fontSize: "32px",
            marginBottom: "10px",
          }}
        >
          Feedback IA
        </h1>

        <p
          style={{
            textAlign: "center",
            color: "#64748b",
            marginBottom: "30px",
          }}
        >
          Analise opiniões de usuários utilizando inteligência artificial.
        </p>

        <form onSubmit={analisarFeedback}>
          <label
            htmlFor="feedback"
            style={{
              display: "block",
              color: "#334155",
              fontWeight: "bold",
              marginBottom: "10px",
            }}
          >
            Escreva seu feedback:
          </label>

          <textarea
            id="feedback"
            value={feedback}
            onChange={(event) => setFeedback(event.target.value)}
            placeholder="Exemplo: O atendimento foi excelente e a comida estava deliciosa!"
            rows={6}
            style={{
              width: "100%",
              padding: "15px",
              border: "1px solid #cbd5e1",
              borderRadius: "8px",
              fontSize: "15px",
              resize: "vertical",
              boxSizing: "border-box",
              outlineColor: "#2563eb",
            }}
          />

          <button
            type="submit"
            disabled={carregando}
            style={{
              width: "100%",
              padding: "15px",
              marginTop: "18px",
              background: carregando ? "#94a3b8" : "#2563eb",
              color: "#ffffff",
              border: "none",
              borderRadius: "8px",
              fontSize: "16px",
              fontWeight: "bold",
              cursor: carregando ? "not-allowed" : "pointer",
            }}
          >
            {carregando ? "Analisando..." : "Analisar feedback"}
          </button>
        </form>

        {erro && (
          <p
            style={{
              color: "#dc2626",
              background: "#fee2e2",
              padding: "12px",
              borderRadius: "8px",
              marginTop: "20px",
            }}
          >
            {erro}
          </p>
        )}

        {resultado && (
          <div
            style={{
              marginTop: "25px",
              padding: "20px",
              background: "#f8fafc",
              borderRadius: "10px",
              border: "1px solid #e2e8f0",
            }}
          >
            <h2 style={{ color: "#1e293b", marginBottom: "15px" }}>
              Resultado da análise
            </h2>

            <p style={{ color: "#475569", marginBottom: "10px" }}>
              <strong>Feedback:</strong> {resultado.feedback || feedback}
            </p>

            <p
              style={{
                color: cores[resultado.sentimento] || "#334155",
                fontSize: "22px",
                fontWeight: "bold",
                marginBottom: "12px",
              }}
            >
              Sentimento: {resultado.sentimento || "Não identificado"}
            </p>

            <p style={{ color: "#475569", lineHeight: "1.6" }}>
              <strong>Justificativa:</strong>{" "}
              {resultado.justificativa || "Nenhuma justificativa disponível."}
            </p>
          </div>
        )}
      </section>
    </main>
  );
}
