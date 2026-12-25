/**
 * ANATOMY CONFIG — every size and position in the simulator lives here.
 *
 * The pterional opening is at the temple. The transsylvian corridor follows
 * the fissure between the frontal and temporal lobes. The IC-PC aneurysm is
 * a bulge at the ICA–PCom junction. Closing its neck excludes the sac from flow.
 *
 * Units: millimetres. 1 scene unit = 1 mm.
 * Orientation (right pterional view, surgeon looking down the microscope):
 *   +x = lateral (towards the right temple)     -x = medial (towards the midline)
 *   +y = superficial (towards the microscope)   -y = deep (towards the skull base)
 *   +z = anterior (frontal lobe side)           -z = posterior (temporal lobe side)
 *
 * Change a number, save, and Vite hot-reloads the scene. Rendering code never
 * hard-codes anatomy — it only reads from this file.
 *
 * Simplified for education. Proportions are plausible, not patient-accurate.
 */

export type V3 = [number, number, number];

export interface VesselDef {
  id: string;
  /** Points along the vessel centre-line (Catmull-Rom spline through them). */
  path: V3[];
  /** Outer radius in mm. */
  radius: number;
  /** Optional radius at the far end (vessels taper). */
  radiusEnd?: number;
}

export interface NerveDef {
  id: string;
  path: V3[];
  radius: number;
}

export const anatomy = {
  /** The aneurysm sits at the junction of the ICA and the PCom. */
  aneurysm: {
    /** Point on the ICA wall where the neck arises (IC-PC junction). */
    neckCenter: [-3.2, -19.1, -0.5] as V3,
    /** Dome diameter in mm. Try 10 for a large aneurysm. */
    diameter: 6.6,
    /** Neck width in mm (narrower than the dome = clippable). */
    neckWidth: 3.6,
    neckLength: 0.9,
    neckBaseOverlap: 0.7,
    clipPlaneOffset: 1.55,
    bladeDirection: [1, 0, 1] as V3,
    clipLengths: [3, 4.4, 6, 8],
    /**
     * Projection direction (not normalised): posterolateral (+x, -z) and
     * downward (-y). This is the classic IC-PC aneurysm direction, which points
     * towards the oculomotor nerve, hence eye signs when it grows.
     */
    direction: [0.55, -0.55, -0.62] as V3,
    /** Small daughter bulge on the dome: a weak spot with higher rupture risk. */
    bleb: { offset: [0.35, 0.2, -0.6] as V3, diameter: 1.4 },
  },

  /** Arteries. Red, pulsatile, centre-lines as splines. */
  vessels: [
    {
      // Internal carotid artery: comes up from the skull base and ends by
      // splitting into the MCA (M1) and ACA (A1). The aneurysm grows on it.
      id: 'ICA',
      path: [
        [-6.5, -30, 3.0],
        [-5.5, -24, 1.5],
        [-4.0, -19, 0.0],
        [-2.0, -16, 0.6],
        [0.0, -14.2, 1.6],
      ],
      radius: 2.0,
      radiusEnd: 1.8,
    },
    {
      // M1: first segment of the middle cerebral artery, running laterally
      // along the floor of the sylvian fissure. Following it inward leads you
      // to the ICA (stage 2).
      id: 'M1',
      path: [
        [0.0, -14.2, 1.6],
        [7, -13.4, 1.2],
        [15, -12.2, 0.6],
        [23, -10.8, 0.2],
      ],
      radius: 1.45,
      radiusEnd: 1.3,
    },
    {
      // M2 branches: where the MCA splits, out in the lateral fissure.
      id: 'M2sup',
      path: [
        [23, -10.8, 0.2],
        [29, -9.2, 2.6],
        [36, -7.6, 3.8],
      ],
      radius: 1.05,
      radiusEnd: 0.9,
    },
    {
      id: 'M2inf',
      path: [
        [23, -10.8, 0.2],
        [29, -9.6, -2.2],
        [36, -8.4, -3.4],
      ],
      radius: 1.0,
      radiusEnd: 0.85,
    },
    {
      // A1: first segment of the anterior cerebral artery, heading medially
      // over the optic nerve towards the midline.
      id: 'A1',
      path: [
        [0.0, -14.2, 1.6],
        [-5, -13.4, 3.6],
        [-11, -12.8, 5.4],
        [-17, -12.6, 6.4],
      ],
      radius: 1.2,
      radiusEnd: 1.05,
    },
    {
      // PCom: arises from the back wall of the ICA right at the aneurysm neck
      // and runs posteriorly. It must stay open after clipping (stage 6).
      id: 'PCom',
      path: [
        [-4.2, -19.4, -1.0],
        [-6.8, -19.9, -3.4],
        [-8.2, -20.6, -7.2],
        [-8.8, -21.2, -11.0],
      ],
      radius: 0.65,
      radiusEnd: 0.6,
    },
    {
      // Anterior choroidal artery: small branch just distal to the PCom.
      // Easy to catch with a clip blade, and important to keep open.
      id: 'AChA',
      path: [
        [-2.2, -16.6, -0.4],
        [0.5, -15.8, -3.0],
        [3.5, -15.6, -6.0],
        [6.5, -15.8, -9.0],
      ],
      radius: 0.42,
      radiusEnd: 0.38,
    },
  ] as VesselDef[],

  /** Cranial nerves used as landmarks. Cream-white, not pulsatile. */
  nerves: [
    {
      // Optic nerve: runs from the optic canal back to the chiasm. The ICA
      // sits just lateral to it, which is why it is the landmark in stage 3.
      id: 'optic',
      path: [
        [-8.6, -13.8, 17.0],
        [-9.0, -14.2, 9.0],
        [-9.6, -14.6, 3.0],
        [-11.0, -15.0, -2.0],
        [-13.5, -15.6, -7.0],
      ],
      radius: 2.0,
    },
    {
      // Oculomotor nerve (CN III): deep and posterior, right where an IC-PC
      // aneurysm points. Compression causes a droopy eyelid / dilated pupil.
      id: 'oculomotor',
      path: [
        [-9.5, -26.5, -14.0],
        [-6.4, -26.2, -9.0],
        [-3.6, -25.6, -4.5],
        [-1.6, -25.2, -0.5],
      ],
      radius: 1.1,
    },
  ] as NerveDef[],

  lobes: {
    /** Frontal lobe: anterior side of the fissure. Ellipsoid radii (x, y, z). */
    frontal: { center: [4, -1, 21] as V3, radii: [46, 12.5, 20] as V3 },
    /** Temporal lobe: posterior side of the fissure. */
    temporal: { center: [8, -2.5, -19] as V3, radii: [44, 12, 18] as V3 },
    /** Gyri bumpiness in mm. */
    gyriDepth: 1.3,
    /** How far each lobe moves away from the fissure at full retraction (mm). */
    maxRetraction: 9,
    /** Retraction at the start (0 = closed fissure, 1 = fully open). */
    initialRetraction: 0.4,
    // Pial vessels follow the upper surface of each lobe, in local x/z coordinates.
    pial: [
      [[-16, 7], [-10, 3], [-4, 1], [1, -3], [7, -4], [13, -7]],
      [[-12, -5], [-6, -7], [1, -6], [5, -2], [13, 1], [18, 7]],
    ],
    pialRadius: 0.30,
    pialLift: 0.10,
    spatulaPositions: [10, 14],
  },

  /** Arachnoid membranes bridging the fissure. Cut them with the scissors. */
  arachnoid: {
    /** Each segment: centre, size (x by z) and tilt. Superficial to deep. */
    segments: [
      { center: [14, 1.5, 0.3] as V3, size: [16, 10] as [number, number], tiltX: 0.06 },
      { center: [-1, 1.0, 0.5] as V3, size: [16, 10] as [number, number], tiltX: -0.04 },
      { center: [12, -6.0, 0.4] as V3, size: [16, 10] as [number, number], tiltX: 0.05 },
      { center: [-2, -7.0, 0.2] as V3, size: [14, 10] as [number, number], tiltX: -0.05 },
      // Carotid cistern: the membrane sitting directly over the ICA and aneurysm.
      { center: [-2, -12.2, -0.5] as V3, size: [14, 16] as [number, number], tiltX: 0.02 },
    ],
    opacity: 0.6,
  },

  /**
   * Arachnoid adhesions tethering the aneurysm neck/dome to its neighbours.
   * The dissector frees them (stage 4). Each strand runs from a point on the
   * dome (given as a direction from the dome centre, roughly towards the neck)
   * to an anchor point on a nearby structure.
   */
  adhesions: {
    radius: 0.13,
    strands: [
      // Placed on the sides of the neck reachable through the transsylvian corridor.
      { from: [0.7, 0.2, 0.7] as V3, to: [4.8, -22.0, 2.6] as V3 }, // to lateral carotid cistern
      { from: [0.8, 0.4, 0.2] as V3, to: [3.5, -14.4, 1.0] as V3 }, // to underside of M1
      { from: [0.9, 0.1, -0.3] as V3, to: [5.5, -19.0, -5.0] as V3 }, // to medial temporal pia
      { from: [0.6, 0.5, -0.6] as V3, to: [2.0, -15.7, -4.5] as V3 }, // to AChA sheath
      { from: [0.5, -0.5, 0.5] as V3, to: [3.0, -25.5, 0.5] as V3 }, // to skull-base arachnoid
      { from: [-0.3, 0.7, -0.5] as V3, to: [-4.0, -18.0, -5.5] as V3 }, // to PCom sheath
    ],
  },

  /** Skull base floor seen deep in the field. */
  floorY: -27,
  floorRadius: 60,
  dura: { y: 9, inner: 47, outer: 160 },
  csf: { initialDepth: 10, minDepth: 2.5, radius: 60 },
  camera: { homeOffset: [8, 118, 30] as V3, fov: 32, maxPolarAngle: 0.95, endoscopeOffset: [8, 4, -12] as V3 },

  /** Where the microscope looks and focuses by default. */
  focus: [-1.5, -16, 0] as V3,
} as const;

export type Anatomy = typeof anatomy;
