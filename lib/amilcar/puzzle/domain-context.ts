import type { Prisma, Role } from '@/generated/client';
import frameworks from '@/lib/csc/frameworks';
import type { CscStatus } from '@/lib/csc/csc-statuses';
import { getRmRisk, getTeamCscIso, getTeamCscStatuses } from '@/lib/properties';
import { isAllowed } from 'models/user';
import type { ISO } from 'types/csc';

export type Viewer = { teamId: string; userId: string; role: Role };
export type Scope = { id: string; slug: string; properties: Prisma.JsonValue };

type Navigation = {
  href: string;
  labelKey: 'open-risk-management' | 'open-cybersecurity-controls';
};

type RiskContext = {
  kind: 'RISK';
  impactDescription?: string;
  assetOwner?: string;
  likelihood: number;
  impact: number;
  treatment?: string;
  treatmentStatus: number;
};

type ControlContext = {
  kind: 'CONTROL';
  framework: ISO;
  controlId: string;
  sectionId: string;
  implementationStatus?: CscStatus;
};

export type BusinessContext = (RiskContext | ControlContext) & {
  navigation: Navigation;
};

type Resolved = {
  name: string;
  reference: string | number;
  businessContext?: BusinessContext;
};

export function controls(team: Scope) {
  return getTeamCscIso(team.properties).flatMap((framework) =>
    (frameworks[framework]?.controls ?? []).map(({ id }) => ({
      reference: JSON.stringify([framework, id]),
      name: id,
      framework,
    }))
  );
}

function resolveControl(
  viewer: Viewer,
  team: Scope,
  key: string,
  includeContext: boolean
): Resolved | null {
  if (!isAllowed(viewer.role, 'csc', 'read')) return null;
  const entry = controls(team).find((control) => control.reference === key);
  if (!entry) return null;

  const { name, reference, framework } = entry;
  if (!includeContext || !isAllowed(viewer.role, 'team', 'read'))
    return { name, reference };

  const control = frameworks[framework].controls.find(({ id }) => id === name);
  if (!control) return null;
  const statuses = getTeamCscStatuses(team.properties, framework);
  return {
    name,
    reference,
    businessContext: {
      kind: 'CONTROL',
      navigation: {
        href:
          '/teams/' +
          encodeURIComponent(team.slug) +
          '/csc?' +
          new URLSearchParams({
            framework,
            section: control.sectionId,
            control: control.id,
          }),
        labelKey: 'open-cybersecurity-controls',
      },
      framework,
      controlId: control.id,
      sectionId: control.sectionId,
      implementationStatus: Object.hasOwn(statuses, control.id)
        ? statuses[control.id]
        : undefined,
    },
  };
}

export async function resolve(
  tx: Prisma.TransactionClient,
  viewer: Viewer,
  team: Scope,
  kind: string,
  key: string,
  includeContext = false
): Promise<Resolved | null> {
  if (kind === 'CONTROL')
    return resolveControl(viewer, team, key, includeContext);

  if (kind !== 'TASK' && kind !== 'RISK') return null;
  if (!isAllowed(viewer.role, 'task', 'read')) return null;
  if (kind === 'RISK' && !isAllowed(viewer.role, 'rm', 'read')) return null;

  const id = Number(key);
  if (!Number.isInteger(id) || id < 1 || id > 2147483647) return null;
  const task = await tx.task.findFirst({
    where: { id, teamId: viewer.teamId },
    select: { title: true, properties: true, taskNumber: true },
  });
  if (!task) return null;
  const reference = task.taskNumber;
  if (kind === 'TASK') return { name: task.title, reference };

  const risk = getRmRisk(task.properties);
  if (!risk) return null;
  const [assessment, treatment] = risk;
  return {
    name: assessment.Risk,
    reference,
    businessContext: includeContext
      ? {
          kind: 'RISK',
          navigation: {
            href:
              '/teams/' +
              encodeURIComponent(team.slug) +
              '/tasks/' +
              reference +
              '?tab=risk-management',
            labelKey: 'open-risk-management',
          },
          impactDescription: assessment.Impact.trim()
            ? assessment.Impact
            : undefined,
          assetOwner: assessment.AssetOwner.trim()
            ? assessment.AssetOwner
            : undefined,
          likelihood: assessment.RawProbability,
          impact: assessment.RawImpact,
          treatment: treatment.RiskTreatment.trim()
            ? treatment.RiskTreatment
            : undefined,
          treatmentStatus: treatment.TreatmentStatus,
        }
      : undefined,
  };
}
