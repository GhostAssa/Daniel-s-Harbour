import type { Metadata } from "next";
import Link from "next/link";
import styles from "../prose.module.css";

export const metadata: Metadata = {
  title: "About",
  description: "Daniel Rotimi, Computer Science and AI at the University of Ibadan.",
};

export default function AboutPage() {
  return (
    <article className={styles.page}>
      <h1>About</h1>
      <p>
        I’m Daniel Rotimi. I study Computer Science and Artificial Intelligence
        at the University of Ibadan, and I build machine learning systems for
        problems close to home: languages, health, vision and prediction.
      </p>
      <p>
        This site is the harbour where those projects dock once they’re
        finished. Work still in progress lives in the{" "}
        <Link href="/research">research log</Link>.
      </p>
      <p>
        Code is on <a href="https://github.com/GhostAssa">GitHub</a>.
      </p>
    </article>
  );
}
