import { Vector3, Color } from 'three';

export enum TreeState {
  COLLAPSED = 'COLLAPSED', // The Tree Form
  EXPLODED = 'EXPLODED',   // The Chaos Form
  PHOTO_ZOOM = 'PHOTO_ZOOM' // Viewing a specific photo
}

export enum HandGesture {
  UNKNOWN = 'UNKNOWN',
  CLOSED_FIST = 'Closed_Fist',
  OPEN_PALM = 'Open_Palm',
  POINTING_UP = 'Pointing_Up',
  VICTORY = 'Victory',
  THUMB_UP = 'Thumb_Up',
  THUMB_DOWN = 'Thumb_Down',
  PINCH = 'Pinch' // Custom detection for grabbing
}

export type OrnamentType = 'box' | 'sphere' | 'light' | 'stick' | 'snow_globe';

export interface OrnamentData {
  id: number;
  treePos: Vector3;
  chaosPos: Vector3;
  color: Color;
  scale: Vector3; // Changed to Vector3 for non-uniform scaling (sticks/boxes)
  type: OrnamentType;
  rotationSpeed: Vector3;
}

export interface PhotoData {
  id: string;
  url: string;
  treePos: Vector3;
  chaosPos: Vector3;
  aspectRatio: number;
}
