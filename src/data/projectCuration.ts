/**
 * Hand-curated project layout. GitHub decides which repos exist, this file
 * decides how the site shows them. Entries are repo slugs, the lowercase
 * kebab form of the repo name (`GitHub-Stats-API` -> `github-stats-api`).
 *
 * A slug that matches no repo logs a warning at build time, so typos show up
 * in the build output instead of silently doing nothing.
 *
 * Precedence: hidden > featured > groups. A featured repo listed in a group
 * stays featured.
 */

/**
 * Your main projects, in display order. They get the pin badge and sit at
 * the top of every project grid. Leave the array empty to fall back to the
 * repos pinned on the GitHub profile.
 */
export const featured: string[] = [
	"agentic-browser",
	"jiit-time-table-website",
	"jiit-placement-alerts",
	"github-stats-api",
	"jportal",
	"sophos-auto-login",
];

/**
 * Repos that aren't projects. They are dropped from every grid, count, feed
 * and the WebMCP catalog, and no /projects/<slug> page is built for them.
 */
export const hidden: string[] = [
	"copilot-configs",
	"sketchybar-config",
	"tashifkhan",
];

export interface ProjectGroup {
	id: string;
	title: string;
	description?: string;
	/** Start folded. Search and filters open it while they're active. */
	collapsed: boolean;
	/** Display order inside the group. */
	projects: string[];
}

/**
 * Sections below the main grid. Repos not listed here or in `featured` land
 * in the main grid, sorted by stars. Listing a fork here or in `featured`
 * makes it visible, since forks are otherwise skipped.
 */
export const groups: ProjectGroup[] = [
	{
		id: "stats-apis",
		title: "Stats APIs",
		description: "Small APIs that scrape profile stats from coding platforms.",
		collapsed: false,
		projects: [
			"leetcode-stats-api",
			"codechef-stats-api",
			"codeforces-api",
			"gfg-stats-api",
			"tuf-stats-api",
			"hackerrank-stats-api",
			"githost-stats-api",
		],
	},
	{
		id: "themes",
		title: "Themes and configs",
		description: "Skins, themes and plugins for tools I self-host.",
		collapsed: true,
		projects: [
			"jellyfin-netflix-theme",
			"catppuccin-jellyfin",
			"jellyfin-plugin-skin-manager",
			"awesome-jellyfin",
			"forgejo-theme",
		],
	},
	{
		id: "learning",
		title: "Early experiments",
		description: "Coursework, tutorials and first attempts.",
		collapsed: true,
		projects: [
			"rock-paper-s-python",
			"snake-game-python",
			"todo-cli-cpp-dsa",
			"bank-management-cli",
			"password-manager-cli",
			"splitwise-cpp-ds-graphs",
			"electron-todo",
			"qrcode-generator",
			"paralax-website-demo",
			"crpytothingy-website",
		],
	},
];
