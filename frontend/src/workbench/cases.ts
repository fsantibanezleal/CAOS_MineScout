import linear from '../../../data/derived/bake/linear-access/request.json';
import alternate from '../../../data/derived/bake/alternate-access/request.json';
import battery from '../../../data/derived/bake/battery-limited/request.json';
import contention from '../../../data/derived/bake/priority-contention/request.json';
import time from '../../../data/derived/bake/time-limited/request.json';
import isolated from '../../../data/derived/bake/isolated-face/request.json';
import type { RecourseRequest } from '../engine/recourse';

export const missions = {
  'linear-access': { en: 'Linear access', es: 'Acceso lineal', request: linear },
  'alternate-access': { en: 'Alternate access', es: 'Acceso alternativo', request: alternate },
  'battery-limited': { en: 'Battery limited', es: 'Batería limitada', request: battery },
  'priority-contention': { en: 'Priority contention', es: 'Tareas en competencia', request: contention },
  'time-limited': { en: 'Time limited', es: 'Tiempo limitado', request: time },
  'isolated-face': { en: 'Isolated face', es: 'Frente aislado', request: isolated },
} as const;

export type MissionId = keyof typeof missions;

export function requestFor(id: MissionId): RecourseRequest {
  return missions[id].request as RecourseRequest;
}

export function isMissionId(value: string | null): value is MissionId {
  return value !== null && Object.hasOwn(missions, value);
}
