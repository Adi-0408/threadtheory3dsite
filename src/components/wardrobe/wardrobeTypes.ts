import type * as THREE from 'three';
import type { WardrobeItem } from '../../data/wardrobe';

export type RailKey = `${'nocturne' | 'cote' | 'kyoto'}:${'upper' | 'lower'}`;

export interface ItemRuntimePhysics {
  id: string;
  capsule: WardrobeItem['capsule'];
  placement: WardrobeItem['placement'];
  hanger: WardrobeItem['hanger'];
  slotIndex: number;
  width: number;
  packedX: number;
  targetPackedX: number;
  collisionOffsetX: number;
  idlePhase: number;
  angle: number;
  velocity: number;
  flipAngle: number;
  hoverTurnY: number;
  hoverBright: number;
  neighborLeanZ: number;
  rotLagY: number;
  hoverLiftY: number;
  hoverScale: number;
  filterOrder: number;
  filterActive: boolean;
  filterY: number;
  filterOpacity: number;
  isPulling: boolean;
  pullY: number;
  pullZ: number;
  pullTiltX: number;
  detached: boolean;
  flyMode: 'none' | 'to-inspect' | 'to-rail';
  flyT: number;
  flyP0: THREE.Vector3;
  flyP1: THREE.Vector3;
  flyP2: THREE.Vector3;
}

export interface RailRuntimeState {
  key: RailKey;
  scrollOffset: number;
  targetOffset: number;
  velocity: number;
  isDragging: boolean;
  minOffset: number;
  maxOffset: number;
  activeCount: number;
  centeredSlotIndex: number;
  itemIds: string[];
}

export interface PullFeedbackState {
  active: boolean;
  item: WardrobeItem | null;
  progress: number;
  readyToDetach: boolean;
}
