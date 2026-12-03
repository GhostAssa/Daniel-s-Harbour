import type { Metadata } from "next";
import { ProjectList } from "@/components/ui/ProjectList";
import { getProjectsByStatus } from "@/lib/content";
import styles from "../prose.module.css";

export const metadata: Metadata = {
  title: "Research",
  description: "Research in progress by Daniel Rotimi, with a dated log of results so far.",
};

export default function ResearchPage() {
  const projects = getProjectsByStatus("research-log");

  return (
    <article className={styles.page}>
      <h1>Research</h1>
      <p>
        Projects still in progress, each with a dated log of what has worked
        and what hasn’t.
      </p>
      {projects.length > 0 ? (
        <ProjectList projects={projects} headingLevel={2} />
      ) : (
        <p className={styles.quiet}>No entries yet.</p>
      )}
    </article>
  );
}
