export interface TagMetrics {
  releases_total_count_dev: number;
  releases_total_count_public_dev: number;
  releases_total_count_private_dev: number;
  releases_total_count_prod: number;
  releases_total_count_public_prod: number;
  releases_total_count_private_prod: number;
  tracks_total_count_dev: number;
  tracks_total_count_public_dev: number;
  tracks_total_count_private_dev: number;
  tracks_total_count_prod: number;
  tracks_total_count_public_prod: number;
  tracks_total_count_private_prod: number;
}

interface MinimalRelease {
  id: string;
  chain_id: number;
  is_hidden_by_catalog: boolean;
  is_hidden_by_artist: boolean;
  release_date: string | Date;
}

interface MinimalTrack {
  id: string;
  chain_id: number;
  private: boolean;
}

interface MinimalTag {
  id: string;
  name: string;
  releases?: MinimalRelease[];
  tracks?: MinimalTrack[];
}

const releaseIsLiveCondition = (release: MinimalRelease) =>
  release.release_date &&
  new Date(release.release_date).getTime() <= Date.now();

const releasePrivateCondition = (release: MinimalRelease) =>
  release.is_hidden_by_catalog ||
  release.is_hidden_by_artist ||
  !releaseIsLiveCondition(release);

const trackPrivateCondition = (track: MinimalTrack) => track.private;

// Compute count metrics for a tag document
export const computeTagMetrics = (tag: MinimalTag): TagMetrics => {
  const metrics: TagMetrics = {
    releases_total_count_dev: 0,
    releases_total_count_public_dev: 0,
    releases_total_count_private_dev: 0,
    releases_total_count_prod: 0,
    releases_total_count_public_prod: 0,
    releases_total_count_private_prod: 0,
    tracks_total_count_dev: 0,
    tracks_total_count_public_dev: 0,
    tracks_total_count_private_dev: 0,
    tracks_total_count_prod: 0,
    tracks_total_count_public_prod: 0,
    tracks_total_count_private_prod: 0,
  };

  if (tag.releases?.length) {
    const devReleases = [];
    const prodReleases = [];

    for (const release of tag.releases) {
      if (release.chain_id === 84532) {
        devReleases.push(release);
      } else if (release.chain_id === 8453) {
        prodReleases.push(release);
      }
    }

    // calculate dev metrics in 1 pass
    metrics.releases_total_count_dev = devReleases.length;
    let publicDevCount = 0;

    for (const release of devReleases) {
      if (!releasePrivateCondition(release)) {
        publicDevCount++;
      }
    }

    metrics.releases_total_count_public_dev = publicDevCount;
    metrics.releases_total_count_private_dev =
      devReleases.length - publicDevCount;

    // calculate prod metrics in 1 pass
    metrics.releases_total_count_prod = prodReleases.length;
    let publicProdCount = 0;

    for (const release of prodReleases) {
      if (!releasePrivateCondition(release)) {
        publicProdCount++;
      }
    }

    metrics.releases_total_count_public_prod = publicProdCount;
    metrics.releases_total_count_private_prod =
      prodReleases.length - publicProdCount;
  }

  if (tag.tracks?.length) {
    const devTracks = [];
    const prodTracks = [];

    for (const track of tag.tracks) {
      if (track.chain_id === 84532) {
        devTracks.push(track);
      } else if (track.chain_id === 8453) {
        prodTracks.push(track);
      }
    }

    metrics.tracks_total_count_dev = devTracks.length;
    let publicDevCount = 0;

    for (const track of devTracks) {
      if (!trackPrivateCondition(track)) {
        publicDevCount++;
      }
    }

    metrics.tracks_total_count_public_dev = publicDevCount;
    metrics.tracks_total_count_private_dev = devTracks.length - publicDevCount;

    // calculate prod metrics in 1 pass
    let publicProdCount = 0;

    for (const track of prodTracks) {
      if (!trackPrivateCondition(track)) {
        publicProdCount++;
      }
    }

    metrics.tracks_total_count_public_prod = publicProdCount;
    metrics.tracks_total_count_private_prod =
      prodTracks.length - publicProdCount;
  }

  return metrics;
};
