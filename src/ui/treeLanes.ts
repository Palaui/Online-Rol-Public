const MOST_LANES = 4;

interface LaneNode {
  readonly id: string;
  readonly rarity: number;
  readonly links: readonly { readonly to: string }[];
}

export function treeLanes(nodes: readonly LaneNode[]): ReadonlyMap<string, number> | null {
  const plainParent = new Map<string, string>();
  const luckyRank = new Map<string, number>();
  for (const node of nodes) {
    node.links.forEach((link, index) => {
      if (index === 0) {
        plainParent.set(link.to, node.id);
      } else if (!luckyRank.has(link.to)) {
        luckyRank.set(link.to, index);
      }
    });
  }
  const order = (node: LaneNode) => (plainParent.has(node.id) ? 0 : luckyRank.has(node.id) ? 1 : 2);
  const rarities = [...new Set(nodes.map((node) => node.rarity))].sort((a, b) => a - b);
  const lanes = new Map<string, number>();
  for (const rarity of rarities) {
    const taken = new Set<number>();
    const members = nodes
      .filter((node) => node.rarity === rarity)
      .map((node, index) => ({ node, index }))
      .sort(
        (a, b) =>
          order(a.node) - order(b.node) ||
          (luckyRank.get(a.node.id) ?? 0) - (luckyRank.get(b.node.id) ?? 0) ||
          a.index - b.index,
      )
      .map(({ node }) => node);
    for (const node of members) {
      const parent = plainParent.get(node.id);
      const inherited = parent === undefined ? undefined : lanes.get(parent);
      let lane = inherited !== undefined && !taken.has(inherited) ? inherited : 0;
      if (lane !== inherited) {
        while (taken.has(lane)) {
          lane += 1;
        }
      }
      if (lane >= MOST_LANES) {
        return null;
      }
      taken.add(lane);
      lanes.set(node.id, lane);
    }
  }
  return lanes;
}
