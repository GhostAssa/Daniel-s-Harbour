import type { Metadata } from "next";
import { ProjectList } from "@/components/ui/ProjectList";
import { getProjects } from "@/lib/content";
import styles from "../prose.module.css";

export const metadata: Metadata = {
  title: "Projects",
  description: "Finished machine learning projects by Daniel Rotimi.",
};

export default function ProjectsPage() {
  const projects = getProjects();

  return (
    <article className={styles.page}>
      <h1>Projects</h1>
      {projects.length > 0 ? (
        <ProjectList projects={projects} headingLevel={2} />
      ) : (
        <p className={styles.quiet}>No project has docked yet.</p>
      )}
    </article>
  );
}
