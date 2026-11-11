"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import styles from "./login.module.css";

export default function AdminLogin() {
  const router = useRouter();
  const [senha, setSenha] = useState("");
  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState("");

  async function entrar(event) {
    event.preventDefault();
    setErro("");
    setCarregando(true);

    try {
      const resposta = await fetch("/api/admin/login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ senha }),
        cache: "no-store",
      });

      const dados = await resposta.json();

      if (!resposta.ok) {
        throw new Error(dados.erro || "Não foi possível entrar.");
      }

      router.replace("/admin");
      router.refresh();
    } catch (error) {
      setErro(error.message);
    } finally {
      setCarregando(false);
    }
  }

  return (
    <main className={styles.main}>
      <section className={styles.card}>
        <Link href="/" className={styles.logo}>
          🔥 CASA BRASA
          <small>GASTRONOMIA BRASILEIRA</small>
        </Link>

        <div className={styles.icon}>♨</div>

        <span className={styles.label}>ÁREA RESTRITA</span>
        <h1>Painel administrativo</h1>

        <p className={styles.description}>
          Entre com sua senha administrativa para acompanhar
          as avaliações dos clientes da Casa Brasa.
        </p>

        <form onSubmit={entrar}>
          <label htmlFor="senha">Senha de administrador</label>

          <input
            id="senha"
            type="password"
            value={senha}
            onChange={(event) => setSenha(event.target.value)}
            placeholder="Digite sua senha"
            required
            autoComplete="current-password"
          />

          {erro && (
            <p className={styles.error} role="alert">
              {erro}
            </p>
          )}

          <button type="submit" disabled={carregando}>
            {carregando ? "Verificando..." : "Entrar no painel"}
          </button>
        </form>

        <Link href="/" className={styles.back}>
          Voltar para o site
        </Link>
      </section>

      <footer className={styles.footer}>
        CASA BRASA · ACESSO ADMINISTRATIVO
      </footer>
    </main>
  );
}