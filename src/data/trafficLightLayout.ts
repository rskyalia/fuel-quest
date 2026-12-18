import * as THREE from 'three'
import { ROAD_LINES, CROSSING_OFFSET, LANE_OFFSET } from '../systems/roadNetwork'

export interface TrafficLightNode {
  id: string
  position: THREE.Vector3
  controlledLanes: {
    direction: 'north' | 'south' | 'east' | 'west'
    stopLine: THREE.Vector3
  }[]
}

// Place traffic lights at key intersections across the 13×13 grid
// Focus on major intersections to avoid overwhelming the city
export const TRAFFIC_LIGHTS: TrafficLightNode[] = []

// Strategic intersections for traffic lights
const keyIntersections = [
  // Central area
  { col: 6, row: 6 }, // Center (0, 0)
  { col: 5, row: 6 }, // Near SPBU Central
  { col: 6, row: 5 }, // North of center
  { col: 7, row: 6 }, // East of center
  { col: 6, row: 7 }, // South of center
  
  // Destination approaches
  { col: 4, row: 4 }, // Near School
  { col: 8, row: 5 }, // Near Library
  { col: 9, row: 7 }, // Near Science Center
  { col: 2, row: 2 }, // Near Hospital
  { col: 10, row: 2 }, // Near Museum
  
  // Major thoroughfares
  { col: 3, row: 6 },
  { col: 9, row: 6 },
  { col: 6, row: 3 },
  { col: 6, row: 9 },
]

for (const { col, row } of keyIntersections) {
  const x = ROAD_LINES[col]
  const z = ROAD_LINES[row]
  const id = `tl_${col}_${row}`
  
  TRAFFIC_LIGHTS.push({
    id,
    position: new THREE.Vector3(x, 0, z),
    controlledLanes: [
      {
        direction: 'north',
        stopLine: new THREE.Vector3(x - LANE_OFFSET, 0, z - (CROSSING_OFFSET + 0.55)),
      },
      {
        direction: 'south',
        stopLine: new THREE.Vector3(x + LANE_OFFSET, 0, z + (CROSSING_OFFSET + 0.55)),
      },
      {
        direction: 'east',
        stopLine: new THREE.Vector3(x + (CROSSING_OFFSET + 0.55), 0, z - LANE_OFFSET),
      },
      {
        direction: 'west',
        stopLine: new THREE.Vector3(x - (CROSSING_OFFSET + 0.55), 0, z + LANE_OFFSET),
      },
    ],
  })
}

export const TRAFFIC_LIGHT_COUNT = TRAFFIC_LIGHTS.length
