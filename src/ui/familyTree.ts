import { text } from '../content/text/texts.ts';
import { element } from './dom.ts';
import { treeLanes } from './treeLanes.ts';

const SVG = 'http://www.w3.org/2000/svg';
const CURVE_SHARE = 0.5;
const LABEL_RISE = 8;
const LABEL_GAP = 6;
const SIDE_REACH = 46;
const SIDE_MARGIN = 54;

export interface TreeLink {
  readonly to: string;
  readonly label: string;
}

interface TreeNode {
  readonly id: string;
  readonly rarity: number;
  readonly row: HTMLElement;
  readonly links: readonly TreeLink[];
}

function svgElement<K extends keyof SVGElementTagNameMap>(
  tag: K,
  attributes: Readonly<Record<string, string | number>>,
): SVGElementTagNameMap[K] {
  const created = document.createElementNS(SVG, tag);
  for (const [name, value] of Object.entries(attributes)) {
    created.setAttribute(name, String(value));
  }
  return created;
}

function drawLinks(tree: HTMLElement, svg: SVGSVGElement, nodes: readonly TreeNode[]): void {
  const box = tree.getBoundingClientRect();
  svg.setAttribute('width', String(box.width));
  svg.setAttribute('height', String(box.height));
  svg.replaceChildren(svgElement('defs', {}));
  const marker = svgElement('marker', {
    id: 'tree-arrow',
    viewBox: '0 0 10 10',
    refX: 9,
    refY: 5,
    markerWidth: 7,
    markerHeight: 7,
    orient: 'auto-start-reverse',
  });
  marker.append(svgElement('path', { d: 'M0,0 L10,5 L0,10 z', class: 'tree__arrow-head' }));
  svg.firstChild?.appendChild(marker);
  const byId = new Map(nodes.map((node) => [node.id, node]));
  const rows = [...new Set(nodes.map((node) => node.rarity))].sort((a, b) => a - b);
  const whole = tree.classList.contains('tree--lanes');
  const anchor = (node: TreeNode) =>
    (whole ? node.row : (node.row.firstElementChild ?? node.row)).getBoundingClientRect();
  for (const node of nodes) {
    const from = anchor(node);
    for (const link of node.links) {
      const target = byId.get(link.to);
      if (!target) {
        continue;
      }
      const to = anchor(target);
      const step = rows.indexOf(target.rarity) - rows.indexOf(node.rarity);
      const route = step === 1 ? downward(from, to, box) : aside(from, to, box);
      svg.append(
        svgElement('path', {
          d: route.path,
          class: 'tree__link',
          'marker-end': 'url(#tree-arrow)',
        }),
      );
      if (link.label) {
        const label = svgElement('text', {
          x: route.label.x,
          y: route.label.y,
          class: 'tree__label',
          'text-anchor': route.label.anchor,
        });
        label.textContent = link.label;
        svg.append(label);
      }
    }
  }
}

interface Route {
  readonly path: string;
  readonly label: { readonly x: number; readonly y: number; readonly anchor: string };
}

function downward(from: DOMRect, to: DOMRect, box: DOMRect): Route {
  const start = { x: from.left + from.width / 2 - box.left, y: from.bottom - box.top };
  const end = { x: to.left + to.width / 2 - box.left, y: to.top - box.top };
  const bend = (end.y - start.y) * CURVE_SHARE;
  return {
    path: `M${start.x},${start.y} C${start.x},${start.y + bend} ${end.x},${end.y - bend} ${end.x},${end.y}`,
    label: {
      x: end.x + LABEL_GAP,
      y: end.y - LABEL_RISE,
      anchor: 'start',
    },
  };
}

function aside(from: DOMRect, to: DOMRect, box: DOMRect): Route {
  const start = { x: from.left - box.left, y: from.top + from.height / 2 - box.top };
  const end = { x: to.left - box.left, y: to.top + to.height / 2 - box.top };
  const out = Math.max(SIDE_MARGIN, Math.min(start.x, end.x) - SIDE_REACH);
  return {
    path: `M${start.x},${start.y} C${out},${start.y} ${out},${end.y} ${end.x},${end.y}`,
    label: { x: out - LABEL_GAP, y: (start.y + end.y) / 2, anchor: 'end' },
  };
}

function laneTree(
  nodes: readonly TreeNode[],
  rarities: readonly number[],
  lanes: ReadonlyMap<string, number>,
): HTMLElement {
  const count = Math.max(...lanes.values()) + 1;
  const tree = element('div', 'tree tree--lanes');
  tree.style.gridTemplateColumns = `auto repeat(${count}, minmax(96px, 1fr))`;
  rarities.forEach((rarity, row) => {
    const label = element('span', 'tree__rarity', [text('rarity', { value: rarity })]);
    label.style.gridArea = `${row + 1} / 1`;
    tree.append(label);
  });
  for (const node of nodes) {
    node.row.style.gridArea = `${rarities.indexOf(node.rarity) + 1} / ${(lanes.get(node.id) ?? 0) + 2}`;
    tree.append(node.row);
  }
  return tree;
}

function wrappedTree(nodes: readonly TreeNode[], rarities: readonly number[]): HTMLElement {
  return element('div', 'tree', [
    ...rarities.map((rarity) =>
      element('div', 'tree__row', [
        element('span', 'tree__rarity', [text('rarity', { value: rarity })]),
        element(
          'div',
          'tree__nodes',
          nodes.filter((node) => node.rarity === rarity).map((node) => node.row),
        ),
      ]),
    ),
  ]);
}

export function familyTree(nodes: readonly TreeNode[]): HTMLElement {
  const rarities = [...new Set(nodes.map((node) => node.rarity))].sort((a, b) => a - b);
  const svg = svgElement('svg', { class: 'tree__links', 'aria-hidden': 'true' });
  const lanes = treeLanes(nodes);
  const tree = lanes ? laneTree(nodes, rarities, lanes) : wrappedTree(nodes, rarities);
  tree.prepend(svg);
  const redraw = () => drawLinks(tree, svg, nodes);
  new ResizeObserver(redraw).observe(tree);
  requestAnimationFrame(redraw);
  return lanes ? element('div', 'tree__scroll', [tree]) : tree;
}
