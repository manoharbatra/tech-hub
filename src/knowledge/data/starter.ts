import type { KnowledgeCategory, KnowledgeSnapshot, KnowledgeSubcategory } from "../types";

/**
 * Starter categories. This is configuration, not hard-coded UI: every
 * category and subcategory can be renamed or deleted in the app.
 */
const STARTER: Array<[string, string, string, string[]]> = [
  ["frontend", "Frontend", "Browsers, UI frameworks, styling and front-end performance.", ["HTML & CSS", "JavaScript", "TypeScript", "React", "Performance"]],
  ["backend", "Backend", "Servers, APIs, data stores and back-end runtimes.", ["Node.js", "APIs", "Databases", "Java & Spring"]],
  ["fullstack", "Full Stack", "End-to-end application patterns and projects.", ["Patterns", "Projects"]],
  ["ai", "AI / GenAI", "LLMs, retrieval, agents and applied AI engineering.", ["LLM Fundamentals", "RAG", "Agents", "Prompt Engineering"]],
  ["devops", "DevOps", "Delivery pipelines, containers, cloud and operations.", ["CI/CD", "Docker & Kubernetes", "Cloud", "Observability"]],
  ["sysdesign", "System Design", "Designing scalable, reliable systems.", ["Fundamentals", "Case Studies"]],
  ["architecture", "Architecture", "Architecture styles, patterns and decision making.", ["Patterns", "Microservices", "Decision Records"]],
  ["career", "Career & Growth", "Interviews, communication and career progression.", ["Interview Prep", "Soft Skills", "Leadership"]],
  ["certs", "Certifications", "Study material for professional certifications.", ["Cloud", "Kubernetes", "Other"]],
];

export function starterSnapshot(): KnowledgeSnapshot {
  const categories: KnowledgeCategory[] = [];
  const subcategories: KnowledgeSubcategory[] = [];
  STARTER.forEach(([id, name, description, subs], i) => {
    categories.push({ id: `cat-${id}`, name, description, order: i });
    subs.forEach((s, j) =>
      subcategories.push({
        id: `sub-${id}-${s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")}`,
        categoryId: `cat-${id}`,
        name: s,
        order: j,
      }),
    );
  });
  return { categories, subcategories, resources: [] };
}
