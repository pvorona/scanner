import styles from './Skeleton.module.scss';
import clsx from 'clsx';

export function Skeleton({ className }: { className?: string | undefined }) {
  return <div className={clsx(styles.Skeleton, className)} />;
}
