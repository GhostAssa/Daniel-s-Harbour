import Link from "next/link";
import styles from "./SiteHeader.module.css";

// Plain DOM navigation. DecisionTreeNav (task 10) replaces the visual, this stays as its accessible equivalent.
const links = [
  { href: "/about", label: "About" },
  { href: "/#projects", label: "Projects" },
  { href: "/research", label: "Research" },
  { href: "/#contact", label: "Contact" },
];

export function SiteHeader() {
  return (
    <header className={styles.header}>
      <Link href="/" className={styles.home}>
        Daniel’s Harbour
      </Link>
      <nav aria-label="Main">
        <ul className={styles.list}>
          {links.map((link) => (
            <li key={link.href}>
              <Link href={link.href}>{link.label}</Link>
            </li>
          ))}
        </ul>
      </nav>
    </header>
  );
}
