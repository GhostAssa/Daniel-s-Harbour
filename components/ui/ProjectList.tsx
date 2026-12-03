import Link from "next/link";
import { clusterLabel } from "@/lib/clusters";
import type { Project } from "@/lib/content";
import styles from "./ProjectList.module.css";

type ProjectListProps = {
  projects: readonly Project[];
  /** Heading level for project titles, so the list nests correctly under its section heading. */
  headingLevel?: 2 | 3 | 4;
};

// Plain DOM list of projects. It is the accessible and SEO equivalent of the 3D project field.
export function ProjectList({ projects, headingLevel = 3 }: ProjectListProps) {
  const Heading = `h${headingLevel}` as const;

  return (
    <ul className={styles.list}>
      {projects.map((project) => (
        <li key={project.slug} className={styles.item}>
          <Heading className={styles.title}>
            <Link href={`/projects/${project.slug}`}>{project.title}</Link>
          </Heading>
          <p className={styles.summary}>{project.summary}</p>
          <p className={styles.meta}>
            <span className={styles.cluster}>{clusterLabel(project.cluster)}</span>
            {project.headline_metric ? (
              <span className={styles.metric}>
                {project.headline_metric.label}: {project.headline_metric.value}
              </span>
            ) : null}
          </p>
        </li>
      ))}
    </ul>
  );
}
