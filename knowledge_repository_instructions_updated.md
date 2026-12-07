# BUILD INSTRUCTIONS — MB MENTORS KNOWLEDGE REPOSITORY

## 1. Product goal

Build a **shared Central Knowledge Repository** inside the existing MB Mentors career-roadmap website.

The repository is a central place to collect useful learning resources under categories and subcategories. Anyone who can access the website can view, add, edit, and delete resources.

Users should be able to save a resource with a title and one rich-text-like content area containing ordinary text, multiple URLs, explanations, and line breaks. The full content must be visible directly inside each resource card so users do not need to open a separate details page just to read it.

Build this as a feature in the existing React application. Reuse the current project structure, routing, visual style, and persistence integration. Do not replace or disrupt existing career-path and roadmap features.

## 2. Important product decisions

These requirements are intentional and must be followed:

- **No authentication:** do not build login, signup, user profiles, permissions, or user-specific ownership.
- **Open shared access:** anyone who can access the website can view, add, edit, and delete repository resources.
- **No status field:** do not add Pending, In Progress, Completed, or any other learning status.
- **No tags:** do not add tags, tag chips, tag filters, or tag management.
- **One content field:** use one large content editor/textarea for mixed notes and links. Do not split content into separate URL and Notes fields.
- **Expanded resource cards:** display the complete saved content under the resource title, including all paragraphs, line breaks, lists, and links.
- **Automatic hyperlinks:** whenever a user enters a valid web URL in the content field, automatically recognize it and render it as a clickable hyperlink when previewing and displaying the saved resource.
- Keep the overall MB Mentors dashboard style: dark navy top navigation, category sidebar, search, resource cards, and purple/blue accent actions.

## 3. Navigation and page layout

Add or retain a **Knowledge Repository** section in the main navigation.

The repository page should contain:

### Header
- MB Mentors branding and main navigation.
- Search input with placeholder such as “Search topics or resources...”.
- Keep the header visually consistent with the rest of the website.

### Left category sidebar
- List top-level categories with resource counts.
- Selecting a category filters the resources in the main area.
- Include an **Add Category** action.
- Categories should be configurable, not hard-coded across components.

Suggested initial categories:
- Frontend
- Backend
- Full Stack
- AI / GenAI
- DevOps
- System Design
- Architecture
- Career & Growth
- Certifications

### Main content area
- Breadcrumb showing selected category and subcategory.
- Category/subcategory heading and short description.
- Search field for resources in the selected area.
- **Add Resource** button.
- List/grid view toggle if it fits the existing UI.
- Expanded resource cards (see Section 6).

### Quick access
Optionally show quick-access cards for Career Roadmaps, Certifications, Tech Stack, Practice, and Interview Prep, linking to existing website sections where available.

## 4. Category and subcategory structure

Organize resources using:

`Category → Subcategory → Resource`

Examples:
- Frontend → React → React Official Documentation
- Frontend → JavaScript → Closures
- Backend → Node.js → Node.js Streams
- AI / GenAI → RAG → Retrieval Strategies

Requirements:
- Category is required.
- Subcategory is required.
- Users can add, rename, and delete categories and subcategories.
- When deleting a category or subcategory that contains resources, do not silently delete those resources. Ask the user to move them elsewhere or explicitly confirm the deletion policy.
- Display resource counts beside categories/subcategories where useful.

## 5. Add Resource modal

When the user clicks **Add Resource**, open a centered modal over the repository page. Dim the background with a subtle overlay.

The modal should include:

1. **Category** — required dropdown.
2. **Subcategory** — required dropdown, filtered by selected category.
3. **Title** — required single-line input.
4. **Content** — one large multiline editor/textarea, required.

The content field must support:
- Ordinary text.
- Multiple URLs.
- Text before and after URLs.
- Multiple paragraphs and preserved line breaks.
- Simple bullet/numbered lists typed by the user.
- Mixed text and URLs in the same content.

Example content:

```text
Key techniques to improve React app performance:

- Use React.memo for component memoization.
- Optimize re-renders with useCallback and useMemo.
- Use code splitting with React.lazy and Suspense.

Useful links:
- Official Guide – https://react.dev/learn
- React memo – https://react.dev/reference/react/memo
- React lazy – https://react.dev/reference/react/lazy
```

Modal actions:
- **Cancel** — close the modal without saving.
- **Add Resource** — validate and save the new resource.
- Close (X) button.
- Show validation messages beside missing required fields.
- Prevent duplicate submissions while saving.

Use the same modal for editing, with existing values prefilled and the primary action changed to **Save Changes** or **Update Resource**.

## 6. Resource cards — show all content inline

Use expanded cards rather than a dense table as the default view.

Each card should show:
- Resource title prominently.
- The complete content directly below the title.
- Created or last-updated date in a subtle footer.
- Edit and Delete actions aligned to the right.
- Optional drag handle only if drag-and-drop ordering is implemented reliably.

Do not truncate the full content by default. If a resource is very long, an optional “Show more / Show less” control may be used, but the default should make it easy to read the content without opening another screen.

Preserve paragraph breaks, line breaks, and simple list formatting. Wrap long URLs so they do not overflow the card.

## 7. Automatic URL detection and hyperlink rendering

This is a critical requirement.

**Whenever a user enters a valid URL anywhere in the Content field, automatically convert that URL into a clickable hyperlink in the content preview and saved resource display.** The user should not need to select text, press a link button, or manually format the URL.

Requirements:
- Detect multiple URLs within the same content.
- Recognize `https://` and `http://` URLs.
- Keep all surrounding text exactly as ordinary text.
- Render only the detected URL substring as an anchor; do not convert the entire paragraph into a link.
- Preserve the original content order, whitespace, and line breaks.
- Open external links in a new tab using `target="_blank"` and `rel="noopener noreferrer"`.
- Long URLs must wrap within the card.
- Do not prepend `https://` automatically to text that is not a URL.
- Do not create links for unsafe schemes such as `javascript:`, `data:`, or `file:`.
- Validate the URL protocol before rendering it as a clickable link.
- Avoid using `dangerouslySetInnerHTML` with raw user content. Parse the content into safe text and anchor segments and render them as React elements.

Examples:

| Content entered | Expected display |
|---|---|
| `https://react.dev` | Clickable hyperlink |
| `Read the docs: https://react.dev` | “Read the docs:” as text, URL as clickable hyperlink |
| `Chrome - https://chromewebstore.google.com/...` | “Chrome -” as text, URL as clickable hyperlink |
| Two or more URLs in one note | Each valid URL becomes clickable |
| `Learn React hooks and closures` | Entire content remains ordinary text |
| `javascript:alert(1)` | Plain text; never a clickable link |

Implement a reusable function/component, for example:
- `parseTextWithUrls(content: string)`
- `LinkifiedContent`

The parser should return safe text and URL segments. Render the segments with React fragments, text nodes, and anchors. Preserve newlines using CSS such as `white-space: pre-wrap`.

## 8. Search and browsing

- Search resource title and full content.
- Search should match text and URLs.
- Filter by category and subcategory.
- Allow sorting by newest, oldest, title, and recently updated.
- Provide a clear-search action and a helpful empty state.
- Search should update results without a full page reload.
- Do not add status or tag filters.

## 9. Edit and delete behaviour

- Every resource card must have Edit and Delete actions.
- Edit opens the same Add Resource modal with the existing category, subcategory, title, and content prefilled.
- Saving an edit updates the resource and its last-updated timestamp.
- Delete must ask for confirmation before removing a resource.
- After add, edit, or delete, refresh the visible list and category counts without requiring a manual browser refresh.

## 10. Persistence and data access

Use the application's existing persistence and backend integration approach. If the existing project uses Google Sheets as its data store, continue using that existing integration.

Do not introduce a new database or backend architecture unless the project genuinely has no persistence mechanism and implementation cannot proceed without one. Keep data-access code separate from UI components.

Because the repository is shared and has no authentication:
- Do not add `userId`, account ownership, login checks, or per-user access restrictions.
- All visitors use the same shared resource collection.
- Anyone with access to the site can add, edit, and delete records.
- Do not claim that data is permanently saved if persistence is not configured.
- Do not expose privileged credentials or private API secrets in browser-side code.

## 11. Suggested React implementation

Use the existing React + TypeScript + Vite setup and current UI conventions.

Suggested components (adapt names to the existing codebase):
- `KnowledgeRepositoryPage`
- `CategorySidebar`
- `SubcategoryNavigation`
- `ResourceSearch`
- `ResourceList`
- `ResourceCard`
- `ResourceModal`
- `CategoryManager`
- `LinkifiedContent`

Suggested frontend model:

```ts
export interface KnowledgeResource {
  id: string;
  categoryId: string;
  subcategoryId: string;
  title: string;
  content: string;
  createdAt: string;
  updatedAt: string;
}

export interface KnowledgeCategory {
  id: string;
  name: string;
}

export interface KnowledgeSubcategory {
  id: string;
  categoryId: string;
  name: string;
}
```

Adapt this model to the existing data layer. It is a frontend contract, not a request to create a new database schema.

Implementation guidance:
- Keep data fetching and persistence separate from presentation components.
- Use stable IDs.
- Centralize URL parsing and hyperlink rendering in one reusable utility/component.
- Preserve line breaks and whitespace.
- Validate required fields.
- Handle loading, success, and error states.
- Make the modal keyboard accessible, with a visible focus state and sensible focus handling.
- Support desktop, tablet, and mobile layouts.

## 12. Acceptance criteria

The feature is complete when:

1. Anyone can view the shared repository without signing in.
2. Anyone can add, edit, and delete resources.
3. Every resource belongs to a category and subcategory.
4. Add Resource opens a modal with Category, Subcategory, Title, and one large Content field.
5. The same modal supports editing with fields prefilled.
6. Full resource content is visible inside expanded cards.
7. Every valid HTTP/HTTPS URL typed into Content automatically becomes a clickable hyperlink.
8. Multiple URLs in one content field are all converted into separate clickable hyperlinks.
9. Text around URLs remains ordinary text.
10. Plain text without a URL is never turned into a hyperlink.
11. Line breaks, paragraphs, and simple lists remain readable.
12. Unsafe URL schemes are never clickable.
13. Search works across titles and full content, including URLs.
14. Category and subcategory filters work.
15. Add, edit, and delete update the visible list and counts.
16. No authentication, user ownership, status, or tags are present anywhere in the feature.
17. Existing career-path and roadmap functionality continues to work.

## 13. Implementation sequence

1. Inspect the existing application structure, routes, styling, and persistence integration.
2. Add the Knowledge Repository navigation/page without disturbing existing features.
3. Build category and subcategory navigation.
4. Build expanded resource cards that display complete content.
5. Implement the Add/Edit Resource modal with one large content field.
6. Implement safe automatic URL detection and hyperlink rendering.
7. Connect create, read, update, and delete operations to the existing persistence layer.
8. Add search, category/subcategory filters, sorting, and category management.
9. Add responsive and accessible modal/card behaviour.
10. Test all acceptance criteria, especially multiple URLs, mixed text and links, line breaks, unsafe schemes, and shared edit/delete access.

## 14. Final product guidance

The repository should feel like a shared, well-organized knowledge notebook for developers. A resource title groups related information, and the entire body of notes and links is readable directly on the page.

Keep the overall MB Mentors UI concept: dark navy navigation, category sidebar, search bar, purple/blue accent buttons, expanded white resource cards, and a centered Add/Edit Resource modal.

Do not implement authentication, user-specific ownership, learning statuses, tags, or separate URL and Notes fields. Prioritize fast content entry, automatic hyperlink conversion, readable inline content, and reliable shared persistence.
