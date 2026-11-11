
import Link from "next/link";
import styles from "./page.module.css";

export default function Home() {
  return (
    <main className={styles.main} id="inicio">
      <header className={styles.header}>
        <Link href="/" className={styles.logo}>
          <span className={styles.logoIcon}>🔥</span>
          <span>
            CASA <strong>BRASA</strong>
            <small>GASTRONOMIA BRASILEIRA</small>
          </span>
        </Link>

        <nav className={styles.nav}>
          <a href="#inicio">Início</a>
          <a href="#sobre">Sobre</a>
          <a href="#cardapio">Cardápio</a>
          <Link href="/avaliacoes">Avaliações</Link>
        </nav>

        <Link href="/avaliacoes" className={styles.headerButton}>
          Avalie-nos
        </Link>
      </header>

      <section className={styles.hero}>
        <div className={styles.heroContent}>
          <span className={styles.eyebrow}>
            SABOR, TRADIÇÃO E ACOLHIMENTO
          </span>

          <h1>
            O sabor do Brasil
            <br />
            <span>acende aqui.</span>
          </h1>

          <p>
            Uma experiência gastronômica especial, com sabores
            brasileiros, ingredientes selecionados e aquele
            carinho que transforma uma refeição em memória.
          </p>

          <div className={styles.heroActions}>
            <a href="#cardapio" className={styles.primaryButton}>
              Conheça nosso cardápio
            </a>

            <Link href="/avaliacoes" className={styles.secondaryButton}>
              Deixe sua avaliação
            </Link>
          </div>
        </div>

        <div className={styles.heroDecoration}>
          <div className={styles.heroCircle}>
            <span>🍲</span>
            <small>FEITO COM SABOR BRASILEIRO</small>
          </div>
        </div>
      </section>

      <section className={styles.about} id="sobre">
        <span className={styles.sectionLabel}>NOSSA ESSÊNCIA</span>
        <h2>Mais que uma refeição, uma experiência.</h2>

        <p>
          A Casa Brasa nasceu da paixão pela gastronomia brasileira.
          Nosso propósito é valorizar sabores, proporcionar bons
          momentos e receber cada pessoa com muito carinho.
        </p>
      </section>

      <section className={styles.menuSection} id="cardapio">
        <span className={styles.sectionLabel}>SABORES DA CASA</span>
        <h2>Um convite para saborear.</h2>

        <p className={styles.menuDescription}>
          Conheça algumas das delícias que representam a nossa cozinha.
        </p>

        <div className={styles.menuGrid}>
          <article className={styles.menuCard}>
            <div className={styles.foodImage}>🍖</div>
            <h3>Costela na Brasa</h3>
            <p>Carne macia, preparada lentamente e cheia de sabor.</p>
          </article>

          <article className={styles.menuCard}>
            <div className={styles.foodImage}>🍛</div>
            <h3>Sabores Brasileiros</h3>
            <p>Uma combinação especial de ingredientes e tradição.</p>
          </article>

          <article className={styles.menuCard}>
            <div className={styles.foodImage}>🍮</div>
            <h3>Doce da Casa</h3>
            <p>Uma sobremesa deliciosa para completar a experiência.</p>
          </article>
        </div>

        <p className={styles.menuNote}>
          * Cardápio ilustrativo para apresentação do projeto.
        </p>
      </section>

      <section className={styles.reviewSection} id="avaliacoes">
        <span className={styles.sectionLabel}>SUA OPINIÃO IMPORTA</span>
        <h2>Conte como foi sua experiência!</h2>

        <p>
          Sua opinião nos ajuda a melhorar e a oferecer experiências
          cada vez melhores.
        </p>

        <Link href="/avaliacoes" className={styles.primaryButton}>
          Fazer uma avaliação
        </Link>
      </section>

      <footer className={styles.footer}>
        <Link href="/" className={styles.footerLogo}>
          CASA BRASA
        </Link>

        <p>Gastronomia brasileira com sabor e acolhimento.</p>
        <small>© 2026 Casa Brasa. Projeto acadêmico.</small>
      </footer>
    </main>
  );
}
