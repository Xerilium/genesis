export interface PageDef {
  group: "Foundations" | "Components" | "Resources";
  id: string;
  title: string;
  path: string;
  blurb: string;
  kind: "foundation" | "component" | "resource" | "mockups";
}
