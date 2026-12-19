import type { ReactNode } from 'react';

export type ProductId = 'answer' | 'loom';

export interface Product {
  readonly id: ProductId;
  readonly name: string;
  readonly tagline: string;
  readonly title: string;
  readonly intro: string;
  readonly points: readonly string[];
  readonly cta: string;
}

export interface RunStep {
  readonly label: string;
  readonly system: string;
  readonly icon?: string;
  readonly logo?: string;
}

export interface FlowNode {
  readonly title: string;
  readonly detail: string;
  readonly icon?: string;
  readonly logo?: string;
  readonly badge?: 'code' | 'ai' | 'person';
}

export interface Pillar {
  readonly icon: ReactNode;
  readonly title: string;
  readonly text: string;
}
