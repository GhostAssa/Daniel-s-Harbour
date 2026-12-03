import Link from "next/link";
import { ArrivalScene } from "@/components/scene/ArrivalScene";
import { InkNetwork } from "@/components/scene/InkNetwork";
import { ClusterList } from "@/components/ui/ClusterList";
import { getProjectsByCluster } from "@/lib/content";
import styles from "./page.module.css";

// DOM equivalent of the arrival and descent scenes. The 3D layers (Input, Hidden, Deeper, Output)
// map onto these sections in order, so this stays the source of truth for screen readers and SEO.
export default function Home() {
  const groups = getProjectsByCluster();

  return (
    <>
      <section className={styles.hero} aria-labelledby="name">
        <div className={styles.stage}>
          {/* The network's box. The 3D scene measures this element, so both versions share one position. */}
          <div className={styles.art} data-network-box>
            <InkNetwork />
          </div>
          <ArrivalScene />
        </div>
        <div className={styles.intro}>
          <h1 id="name" className={styles.name}>
            Daniel Rotimi
          </h1>
          <p className={styles.lede}>
            Building intelligence for Nigeria, and for people everywhere.
          </p>
          <p className={styles.place}>Daniel’s Harbour.</p>
        </div>
      </section>

      <section id="about" className={styles.layer} aria-labelledby="about-title">
        <h2 id="about-title">About</h2>
        <p>
          I study Computer Science and Artificial Intelligence at the University
          of Ibadan. Each finished project docks here as an island: a model
          that learns, groups, decides or transforms something real.
        </p>
        <p>
          <Link href="/about">More about me</Link>
        </p>
      </section>

      <section id="projects" className={styles.layer} aria-labelledby="projects-title">
        <h2 id="projects-title">Projects</h2>
        {groups.length > 0 ? (
          <ClusterList groups={groups} />
        ) : (
          <p className={styles.quiet}>
            No project has docked yet. Finished work appears here, grouped by
            what it does.
          </p>
        )}
      </section>

      <section id="research" className={styles.layer} aria-labelledby="research-title">
        <h2 id="research-title">Research</h2>
        <p>
          Work still in progress, with a dated log of results so far.{" "}
          <Link href="/research">Read the research log</Link>
        </p>
      </section>

      <section id="contact" className={styles.layer} aria-labelledby="contact-title">
        <h2 id="contact-title">Contact</h2>
        <p>
          Code, experiments and issues live on{" "}
          <a href="https://github.com/GhostAssa">GitHub as GhostAssa</a>.
        </p>
      </section>
    </>
  );
}
