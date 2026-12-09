import {
  Background,
  Controls,
  Handle,
  MarkerType,
  Position,
  ReactFlow,
  useReactFlow,
  type Node,
  type NodeProps,
  type Edge,
} from '@xyflow/react';
import { useEffect } from 'react';
import { useTranslation } from 'next-i18next';
import {
  ShieldCheckIcon,
  ExclamationTriangleIcon,
} from '@heroicons/react/24/outline';

export type GraphNode = Node<
  { name: string; caption: string; risk: boolean },
  'puzzle'
>;

function ObjectNode({ data, selected }: NodeProps<GraphNode>) {
  const Icon = data.risk ? ExclamationTriangleIcon : ShieldCheckIcon;
  return (
    <div
      className="puzzle-node"
      data-kind={data.risk ? 'risk' : 'control'}
      data-selected={selected}
    >
      <Handle
        type={data.risk ? 'source' : 'target'}
        position={data.risk ? Position.Right : Position.Left}
        isConnectable={false}
      />
      <Icon aria-hidden="true" />
      <div>
        <small>{data.caption}</small>
        <strong>{data.name}</strong>
      </div>
    </div>
  );
}

const nodeTypes = { puzzle: ObjectNode };
export const arrow = { type: MarkerType.ArrowClosed, color: '#a8a0fc' };

function Fit({ revision }: { revision: string }) {
  const { fitView } = useReactFlow();
  useEffect(() => {
    const frame = requestAnimationFrame(
      () => void fitView({ padding: 0.24, maxZoom: 1, duration: 200 })
    );
    return () => cancelAnimationFrame(frame);
  }, [fitView, revision]);
  return null;
}

export default function PuzzleGraph({
  nodes,
  edges,
  revision,
  selectNode,
  selectEdge,
}: {
  nodes: GraphNode[];
  edges: Edge[];
  revision: string;
  selectNode: (id: string) => void;
  selectEdge: (id: string) => void;
}) {
  const { t } = useTranslation('puzzle');
  return (
    <ReactFlow
      nodes={nodes}
      edges={edges}
      nodeTypes={nodeTypes}
      fitView
      minZoom={0.15}
      maxZoom={2}
      nodesDraggable={false}
      nodesConnectable={false}
      ariaLabelConfig={{
        'controls.ariaLabel': t('graph'),
        'controls.zoomIn.ariaLabel': t('zoom-in'),
        'controls.zoomOut.ariaLabel': t('zoom-out'),
        'controls.fitView.ariaLabel': t('fit'),
        'node.a11yDescription.keyboardDisabled': t('select-object'),
        'edge.a11yDescription.default': t('select-object'),
      }}
      deleteKeyCode={null}
      onNodeClick={(_, node) => selectNode(node.id)}
      onEdgeClick={(_, edge) => selectEdge(edge.id)}
      onNodesChange={(changes) => {
        const selected = changes
          .getByType('select')
          .find((change) => change.selected);
        if (selected) selectNode(selected.id);
      }}
      onEdgesChange={(changes) => {
        const selected = changes
          .getByType('select')
          .find((change) => change.selected);
        if (selected) selectEdge(selected.id);
      }}
    >
      <Fit revision={revision} />
      <Background gap={22} size={1} color="#34435d" />
      <Controls showInteractive={false} showFitView={false} />
    </ReactFlow>
  );
}
