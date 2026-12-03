// The clusters a project can belong to. Order here is the order clusters are listed on the site.
// `anchor` seeds the k-means centroids in ClusterField (task 9) so the final grouping is deterministic.
export const clusters = [
  { id: "languages", label: "Languages", anchor: [-0.6, 0.45] },
  { id: "healthcare", label: "Healthcare", anchor: [0.1, 0.7] },
  { id: "vision", label: "Vision", anchor: [0.7, 0.35] },
  { id: "prediction", label: "Prediction", anchor: [0.65, -0.45] },
  { id: "neurotech", label: "Neurotech", anchor: [-0.05, -0.7] },
  { id: "engineering", label: "Engineering", anchor: [-0.7, -0.3] },
  { id: "products", label: "Products", anchor: [0, 0] },
] as const satisfies readonly { id: string; label: string; anchor: readonly [number, number] }[];

export type ClusterId = (typeof clusters)[number]["id"];

export const clusterIds = clusters.map((cluster) => cluster.id) as [ClusterId, ...ClusterId[]];

export function clusterLabel(id: ClusterId): string {
  return clusters.find((cluster) => cluster.id === id)?.label ?? id;
}
