/**
 * Client-side filtering for project grids rendered by ProjectGrid.astro.
 * Listens for the `project-search` event that ProjectFilters dispatches.
 *
 * Cards live in several grids (main grid plus one per curation group), so
 * matches are reordered inside their own grid. A group with no matches hides,
 * and collapsed groups open while a filter is active so results aren't
 * buried in a closed section.
 */

export interface ProjectSearchDetail {
	term?: string;
	showLiveOnly?: boolean;
	showReleasesOnly?: boolean;
	list?: string;
}

function fuzzyMatch(text: string, query: string): boolean {
	let qi = 0;
	for (let i = 0; i < text.length && qi < query.length; i++) {
		if (text[i] === query[qi]) qi++;
	}
	return qi === query.length;
}

function normalizeRepoName(value?: string | null): string {
	if (!value) return "";
	const cleaned = value
		.toLowerCase()
		.trim()
		.replace(/[?#].*$/, "")
		.replace(/\.git$/, "")
		.replace(/\/+$/, "");
	const parts = cleaned.split("/").filter(Boolean);
	return parts[parts.length - 1] || "";
}

function starListRepos(list?: string): Set<string> | null {
	if (!list || list === "all-projects") return null;
	const starLists = (window as any).__STAR_LISTS__ as
		| { name: string; repositories?: string[] }[]
		| undefined;
	const selected = starLists?.find((l) => l.name === list);
	return new Set(
		(selected?.repositories || []).map((r) => normalizeRepoName(r)).filter(Boolean)
	);
}

export function applyProjectSearch(detail: ProjectSearchDetail): void {
	const query = (detail.term || "").trim().toLowerCase();
	const listRepos = starListRepos(detail.list);
	const filtering =
		Boolean(query) || Boolean(detail.showLiveOnly) || Boolean(detail.showReleasesOnly) || listRepos !== null;
	let total = 0;

	document.querySelectorAll<HTMLElement>("[data-project-grid]").forEach((grid) => {
		const cards = Array.from(grid.querySelectorAll<HTMLElement>(":scope > [data-project-item-card]"));
		cards.forEach((c, i) => {
			c.dataset.order ??= String(i);
		});
		const exact: HTMLElement[] = [];
		const fuzzy: HTMLElement[] = [];

		for (const card of cards) {
			const fields = [
				card.querySelector("[data-project-title]")?.textContent || "",
				card.querySelector("[data-project-description]")?.textContent || "",
				...Array.from(card.querySelectorAll("[data-project-language]")).map((n) => n.textContent || ""),
				...Array.from(card.querySelectorAll("[data-project-topic]")).flatMap((n) => [
					n.getAttribute("data-project-topic") || "",
					n.textContent || "",
				]),
			].map((f) => f.toLowerCase());

			const hasLiveLink =
				card.querySelector("[data-live-link]") !== null || card.dataset.hasLiveLink === "true";
			const hasReleases =
				card.querySelector("[data-has-releases='true']") !== null || card.dataset.hasReleases === "true";
			const inList =
				listRepos === null ||
				listRepos.has(normalizeRepoName(card.querySelector("[data-github-link]")?.getAttribute("data-url")));

			const isExact = !query || fields.some((f) => f.includes(query));
			const isFuzzy = !isExact && fields.some((f) => fuzzyMatch(f, query));
			const matches =
				(isExact || isFuzzy) &&
				(!detail.showLiveOnly || hasLiveLink) &&
				(!detail.showReleasesOnly || hasReleases) &&
				inList;

			card.style.display = matches ? "" : "none";
			if (matches) (isExact ? exact : fuzzy).push(card);
		}

		total += exact.length + fuzzy.length;

		// Exact matches first, then fuzzy. With no query, go back to the curated order.
		const ordered = query
			? [...exact, ...fuzzy]
			: [...cards].sort((a, b) => Number(a.dataset.order) - Number(b.dataset.order));
		const frag = document.createDocumentFragment();
		ordered.forEach((c) => frag.appendChild(c));
		grid.prepend(frag);

		const section = grid.closest<HTMLDetailsElement>("details[data-project-group]");
		if (section) {
			const matched = exact.length + fuzzy.length;
			section.hidden = filtering && matched === 0;
			// Open while filtering, then put back whatever the visitor had before.
			if (filtering && section.dataset.filterOpen !== "true") {
				section.dataset.wasOpen = String(section.open);
				section.dataset.filterOpen = "true";
				section.open = true;
			} else if (!filtering && section.dataset.filterOpen === "true") {
				section.open = section.dataset.wasOpen === "true";
				delete section.dataset.filterOpen;
			}
			const count = section.querySelector("[data-project-group-count]");
			if (count) count.textContent = String(matched);
		}
	});

	document.querySelectorAll<HTMLElement>("[data-project-empty]").forEach((message) => {
		message.hidden = total > 0;
	});
}

export function initProjectSearch(): void {
	document.addEventListener("project-search", (e) => {
		applyProjectSearch((e as CustomEvent<ProjectSearchDetail>).detail ?? {});
	});
}
