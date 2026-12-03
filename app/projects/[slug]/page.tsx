import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { MDXRemote } from "next-mdx-remote/rsc";
import { clusterLabel } from "@/lib/clusters";
import { getProject, getProjects } from "@/lib/content";
import styles from "./page.module.css";

// Only visible projects get a page. With Cache Components there must be at least one,
// which the sample project guarantees until real projects dock.
export function generateStaticParams() {
  return getProjects().map((project) => ({ slug: project.slug }));
}

export async function generateMetadata({ params }: PageProps<"/projects/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const project = getProject(slug);
  if (!project) return {};
  return { title: project.title, description: project.summary };
}

const linkLabels = { code: "Code", demo: "Demo", paper: "Paper", video: "Video" } as const;

export default async function ProjectPage({ params }: PageProps<"/projects/[slug]">) {
  const { slug } = await params;
  const project = getProject(slug);
  if (!project) notFound();

  const links = Object.entries(project.links ?? {}).filter(
    (entry): entry is [keyof typeof linkLabels, string] => Boolean(entry[1]),
  );

  return (
    <article className={styles.page}>
      <header className={styles.header}>
        <p className={styles.cluster}>
          <Link href="/projects">{clusterLabel(project.cluster)}</Link>
        </p>
        <h1>{project.title}</h1>
        <p className={styles.summary}>{project.summary}</p>
        {project.headline_metric ? (
          <dl className={styles.headline}>
            <dt>{project.headline_metric.label}</dt>
            <dd>{project.headline_metric.value}</dd>
          </dl>
        ) : null}
      </header>

      <div className={styles.body}>
        <MDXRemote source={project.body} />
      </div>

      {links.length > 0 ? (
        <nav aria-label="Project links" className={styles.links}>
          <ul>
            {links.map(([key, href]) => (
              <li key={key}>
                <a href={href}>{linkLabels[key]}</a>
              </li>
            ))}
          </ul>
        </nav>
      ) : null}
    </article>
  );
}
