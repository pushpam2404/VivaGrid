import { DemoButton } from '@/components/site/DemoButton';
import styles from './closing.module.css';
import shared from './sections.module.css';

export function Closing() {
  return (
    <section className={`${shared.section} ${shared.last}`}>
      <div className={styles.card}>
        <img
          src="/department/large/whole-evening.avif"
          srcSet="/department/small/whole-evening.avif 1600w, /department/large/whole-evening.avif 3200w"
          sizes="(max-width: 900px) 160vw, 90vw"
          width={3200}
          height={1800}
          loading="lazy"
          alt=""
        />
        <div className={styles.words}>
          <h2>Send an examiner home and see what happens</h2>
          <p>
            The demo is a made-up department with 40 students, 12 examiners and 4 rooms. You get
            your own copy, and it’s deleted after 24 hours.
          </p>
          <DemoButton variant="secondary" size="large" inlineStatus />
        </div>
      </div>
    </section>
  );
}
