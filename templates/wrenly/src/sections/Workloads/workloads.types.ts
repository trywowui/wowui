import type { ReactNode } from 'react';
import type { Tone } from '@/components/ui/tones';

// One step of a workflow card: an app tile (icon file or inline glyph), what happens and where.
export interface FlowStep {
  readonly tone: Tone;
  readonly title: string;
  readonly source: string;
  readonly app?: string;
  readonly glyph?: ReactNode;
  readonly flag?: string;
}

// The highlighted box under a panel's copy: a figure with a caption (optionally a link) or an icon note.
export interface Proof {
  readonly text: string;
  readonly value?: string;
  readonly href?: string;
  readonly icon?: ReactNode;
}

export interface Workload {
  readonly id: string;
  readonly tab: string;
  readonly tabShort: string;
  readonly title: string;
  readonly body: string;
  readonly proof: Proof;
  readonly steps: readonly FlowStep[];
}
