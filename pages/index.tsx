import { useRouter } from 'next/router'
import Head from 'next/head'
import styles from './index.module.css'

export default function Home() {
  const router = useRouter()

  return (
    <>
      <Head>
        <title>Certificate Portal</title>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
      </Head>
      <div className={styles.page}>
        <div className={styles.hero}>
          <div className={styles.icon}>🎓</div>
          <h1 className={styles.title}>Certificate Portal</h1>
          <p className={styles.sub}>Bulk certificates generate చేయండి & students తో share చేయండి</p>
        </div>

        <div className={styles.cards}>
          <div className={styles.card} onClick={() => router.push('/admin')}>
            <div className={styles.cardIcon}>🛠️</div>
            <div className={styles.cardTitle}>Admin</div>
            <div className={styles.cardDesc}>
              CSV upload చేసి certificates create చేయండి, student link share చేయండి
            </div>
            <div className={styles.cardAction}>Go to Admin →</div>
          </div>

          <div className={styles.card} onClick={() => router.push('/student')}>
            <div className={styles.cardIcon}>📜</div>
            <div className={styles.cardTitle}>Student</div>
            <div className={styles.cardDesc}>
              మీ పేరు enter చేసి certificate view & download చేసుకోండి
            </div>
            <div className={styles.cardAction}>Get My Certificate →</div>
          </div>
        </div>
      </div>
    </>
  )
}
