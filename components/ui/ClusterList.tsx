import type { ClusterId } from "@/lib/clusters";
import type { Project } from "@/lib/content";
import { ProjectList } from "./ProjectList";
import styles from "./ClusterList.module.css";

type ClusterListProps = {
  groups: { cluster: ClusterId; label: string; projects: Project[] }[];
  /** Heading level for cluster names; project titles sit one level below. */
  headingLevel?: 2 | 3;
};

// Projects grouped into their clusters: the DOM equivalent of the islands in the k-means field.
export function ClusterList({ groups, headingLevel = 3 }: ClusterListProps) {
  const Heading = `h${headingLevel}` as const;

  return (
    <div className={styles.groups}>
      {groups.map((group) => (
        <section key={group.cluster} className={styles.group} aria-labelledby={`cluster-${group.cluster}`}>
          <Heading id={`cluster-${group.cluster}`} className={styles.label}>
            {group.label}
          </Heading>
          <ProjectList projects={group.projects} headingLevel={headingLevel === 2 ? 3 : 4} />
        </section>
      ))}
    </div>
  );
}
