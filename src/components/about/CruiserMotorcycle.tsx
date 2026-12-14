import Image from 'next/image';
import styles from './CruiserMotorcycle.module.css';

export default function CruiserMotorcycle() {
  return (
    <Image
      className={styles.cruiserIllustration}
      src="/about/motorcycle.svg"
      alt=""
      width={830}
      height={521}
      unoptimized
      draggable={false}
      aria-hidden="true"
    />
  );
}
