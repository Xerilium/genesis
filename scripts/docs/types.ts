export interface PageDef {
  group: "Foundations" | "Components" | "Resources";
  id: string;
  title: string;
  path: string;
  blurb: string;
  kind: "foundation" | "component" | "resource" | "mockups";
}

export interface Pair {
  title: string;
  do: string;
  dont: string;
  dc: string;
  nc: string;
}

/** Page content for one component page or one component group page. */
export interface Cfg {
  /** Design direction file. Component pages leave it out and give `guide` and `a11y`. */
  file?: string;
  hero: () => string;
  pg: string[];
  states: [string, string, string, Record<string, string>?][];
  embeds: [string, string][];
  anat: string[];
  pairs: Pair[];
  keys: [string, string][];
  classes: string[];
  related: string[];
  /** Guidance sections: title and one paragraph each. */
  guide?: [string, string][];
  /** Accessibility requirements, one sentence each. */
  a11y?: string[];
}
