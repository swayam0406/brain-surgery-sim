import { anatomy } from '../config/anatomy';

export type ToolId =
  | 'suction'
  | 'scissors'
  | 'bipolar'
  | 'dissector'
  | 'spatula'
  | 'clip'
  | 'icg'
  | 'doppler'
  | 'endoscope'
  | 'tempclip';

/**
 * Shared, mutable simulation state. Systems read and write it; the UI reads it.
 * Anything that changes in response to the user lives here, so a debrief can
 * summarise a run from one place.
 */
export const state = {
  tool: 'suction' as ToolId,

  /** Fissure opening, 0..1 (spatulas). */
  retraction: anatomy.lobes.initialRetraction as number,

  /** CSF depth above the skull-base floor (mm). */
  csfLevel: anatomy.csf.initialDepth as number,
  csfInitial: anatomy.csf.initialDepth,
  csfMin: anatomy.csf.minDepth,
  /** 0 = tight brain, 1 = fully relaxed after CSF drainage. */
  slack: 0,

  /** Hidden 0..1. Rough handling of the dome adds to it; M4 uses it for rupture. */
  ruptureRisk: 0,

  arachnoidCut: new Set<number>(),
  adhesionsFreed: new Set<number>(),
  coagulations: 0,
  /** Count of careless events (bipolar on major vessel, rough dissection…). */
  roughEvents: 0,
};

export type SimState = typeof state;

/** The most the fissure can be opened right now: a relaxed brain opens wider. */
export function maxSafeRetraction(): number {
  return 0.5 + 0.5 * state.slack;
}
