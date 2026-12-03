import type {ReactNode} from 'react';
import styles from './deletion.module.css';

export default function DeletionLayout({children}: {children: ReactNode}) {
  return <main className={styles.page}><div className={styles.card}>{children}</div></main>;
}
