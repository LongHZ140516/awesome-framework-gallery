// Read only by Astro during the build. Public deployments never expose the local inbox.
export const localReview = process.env.PG_LOCAL_REVIEW === '1' && process.env.GITHUB_ACTIONS !== 'true'
