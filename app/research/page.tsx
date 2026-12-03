import type { Metadata } from "next";
import styles from "../prose.module.css";

export const metadata: Metadata = {
  title: "Research",
  description: "Research in progress by Daniel Rotimi, with a dated log of results so far.",
};

export default function ResearchPage() {
  return (
    <article className={styles.page}>
      <h1>Research</h1>
      <p>
        Projects still in progress, each with a dated log of what has worked
        and what hasn’t.
      </p>
      <p className={styles.quiet}>No entries yet.</p>
    </article>
  );
}
