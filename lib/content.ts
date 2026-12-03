// Reads and validates content/projects/*.mdx. The format is documented in CONTENT.md.
// Files are read synchronously at module scope so routes prerender as static (see Next's caching docs).
import fs from "node:fs";
import path from "node:path";
import matter from "gray-matter";
import { z } from "zod";
import { clusterIds, clusters, type ClusterId } from "./clusters";

const PROJECTS_DIR = path.join(process.cwd(), "content", "projects");

// YAML turns unquoted dates into Date objects; accept both and keep an ISO day string.
const isoDate = z.preprocess(
  (value) => (value instanceof Date ? value.toISOString().slice(0, 10) : value),
  z.iso.date(),
);

// Empty strings in `links` mean "not provided".
const optionalLink = z.preprocess(
  (value) => (value === "" ? undefined : value),
  z.string().optional(),
);

const metric = z.object({ label: z.string().min(1), value: z.string().min(1) });

const frontmatterSchema = z
  .object({
    title: z.string().min(1),
    slug: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "use lowercase words joined by hyphens"),
    summary: z.string().min(1).max(140),
    cluster: z.enum(clusterIds),
    status: z.enum(["live", "research-log", "hidden"]),
    date: isoDate,
    order: z.number().int().optional(),
    headline_metric: metric.optional(),
    metrics: z.array(metric).optional(),
    stack: z.array(z.string()).optional(),
    links: z
      .object({
        code: optionalLink,
        demo: optionalLink,
        paper: optionalLink,
        video: optionalLink,
      })
      .optional(),
    cover: z.string().optional(),
    visual: z.string().optional(),
    log: z.array(z.object({ date: isoDate, note: z.string().min(1) })).optional(),
  })
  .superRefine((data, ctx) => {
    if (data.status === "live" && !data.headline_metric) {
      ctx.addIssue({
        code: "custom",
        path: ["headline_metric"],
        message: "required when status is live",
      });
    }
    if (data.status === "research-log" && !data.log?.length) {
      ctx.addIssue({
        code: "custom",
        path: ["log"],
        message: "at least one entry required when status is research-log",
      });
    }
  });

export type ProjectFrontmatter = z.infer<typeof frontmatterSchema>;
export type ProjectStatus = ProjectFrontmatter["status"];

export type Project = ProjectFrontmatter & {
  status: Exclude<ProjectStatus, "hidden">;
  /** MDX body without frontmatter. */
  body: string;
};

function formatIssues(file: string, error: z.ZodError): string {
  const lines = error.issues.map((issue) => {
    const field = issue.path.length ? issue.path.join(".") : "(frontmatter)";
    return `  ${field}: ${issue.message}`;
  });
  return `Invalid project file content/projects/${file}\n${lines.join("\n")}`;
}

// In development a malformed file stops everything with the file name and field.
// In production that project is skipped with a warning, so one bad file never breaks the build.
function reject(message: string): null {
  if (process.env.NODE_ENV !== "production") {
    throw new Error(message);
  }
  console.warn(`[content] Skipping project. ${message}`);
  return null;
}

function parseFile(file: string): (ProjectFrontmatter & { body: string }) | null {
  const raw = fs.readFileSync(path.join(PROJECTS_DIR, file), "utf8");

  let parsed: matter.GrayMatterFile<string>;
  try {
    parsed = matter(raw);
  } catch (error) {
    return reject(`Could not parse frontmatter in content/projects/${file}: ${String(error)}`);
  }

  const result = frontmatterSchema.safeParse(parsed.data);
  if (!result.success) {
    return reject(formatIssues(file, result.error));
  }

  const expectedSlug = file.replace(/\.mdx$/, "");
  if (result.data.slug !== expectedSlug) {
    return reject(
      `Invalid project file content/projects/${file}\n  slug: "${result.data.slug}" must match the file name "${expectedSlug}"`,
    );
  }

  return { ...result.data, body: parsed.content };
}

function isVisible<T extends { status: ProjectStatus }>(
  project: T,
): project is T & { status: Exclude<ProjectStatus, "hidden"> } {
  return project.status !== "hidden";
}

const clusterOrder = new Map<ClusterId, number>(clusters.map((cluster, index) => [cluster.id, index]));

// Cluster order, then `order` (lower first, unset last), then most recent first.
function compareProjects(a: Project, b: Project): number {
  return (
    (clusterOrder.get(a.cluster) ?? 0) - (clusterOrder.get(b.cluster) ?? 0) ||
    (a.order ?? Infinity) - (b.order ?? Infinity) ||
    b.date.localeCompare(a.date)
  );
}

function loadProjects(): Project[] {
  if (!fs.existsSync(PROJECTS_DIR)) return [];
  return fs
    .readdirSync(PROJECTS_DIR)
    .filter((file) => file.endsWith(".mdx"))
    .map(parseFile)
    .filter((project) => project !== null)
    .filter(isVisible)
    .sort(compareProjects);
}

// Hidden projects are dropped here, so nothing downstream (pages, 3D field, nav, sitemap) can see them.
const projects: readonly Project[] = loadProjects();

/** Every project that renders on the site: `live` and `research-log`, never `hidden`. */
export function getProjects(): readonly Project[] {
  return projects;
}

export function getProject(slug: string): Project | undefined {
  return projects.find((project) => project.slug === slug);
}

export function getProjectsByStatus(status: Project["status"]): Project[] {
  return projects.filter((project) => project.status === status);
}

/** Visible projects grouped by cluster, in cluster order. Empty clusters are left out. */
export function getProjectsByCluster(): { cluster: ClusterId; label: string; projects: Project[] }[] {
  return clusters
    .map((cluster) => ({
      cluster: cluster.id,
      label: cluster.label,
      projects: projects.filter((project) => project.cluster === cluster.id),
    }))
    .filter((group) => group.projects.length > 0);
}
