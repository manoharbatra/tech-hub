import { roadmapLink } from "../../config";

const LINKS: Array<[string, string, string]> = [
  ["Career Roadmaps", "explore", "Choose a path and see each level"],
  ["Certifications", "certs", "Plan and track certifications"],
  ["Practice", "projects", "Portfolio projects by level"],
  ["My Roadmap", "roadmap", "Topics you are working on"],
];

/** Links into the existing roadmap site; hidden when it is not configured. */
export function QuickAccess() {
  if (!roadmapLink("x")) return null;
  return (
    <section className="quick" aria-labelledby="qa-h">
      <h2 id="qa-h" className="sidebar-title">Quick access</h2>
      <div className="quick-grid">
        {LINKS.map(([t, hash, d]) => (
          <a key={hash} className="quick-card" href={roadmapLink(hash)}>
            <b>{t}</b>
            <span>{d}</span>
          </a>
        ))}
      </div>
    </section>
  );
}
