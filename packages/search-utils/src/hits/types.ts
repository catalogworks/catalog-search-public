/**
 * Inteface representing a Release in the search index.
 */
export interface ReleaseHit {
  id: string;
  creator_id: string;
  title: string;
  description: string;
  release_date: string | Date;
  short_url: string;
  artwork_uri: string;
  is_hidden_by_catalog: boolean;
  is_hidden_by_artist: boolean;
  created_at: string | Date;
  updated_at: string | Date;
  tracks_updated_at: string | Date;
  price: number | string;
  genre: string | null;
  label: string | null;
  payout_address: string | null;
  album_id: string | null | number;
  chain_id: string | number;
  type: string | "EP" | "Album" | "Single" | "Compilation";
  creator: {
    id: string;
    name: string;
    handle: string;
    isArtist: boolean;
    is_label: boolean;
    picture_uri: string | null;
    is_c2_artist: boolean;
    background_uri: string | null;
  };
  tags: {
    id: string;
    name: string;
  }[];
  tracks: {
    id: string;
    price: number | string;
    title: string;
    duration: number | string;
    artist_id: string;
    release_date: string | Date;
    chain_id: string | number;
  }[];
  collaborators: {
    id: string;
    name: string;
    handle: string;
    isArtist: boolean;
    is_label: boolean;
    picture_uri: string | null;
    collaborator_type: string;
  }[];
}

/**
 * Interface representing a Tag in the search index.
 */
export interface TagHit {
  id: string;
  name: string;
  tracks: {
    id: string;
    title: string;
    artist_id: string;
    short_url: string;
    chain_id: string | number;
    private: boolean;
  }[];
  releases: {
    id: string;
    title: string;
    short_url: string;
    creator_id: string;
    chain_id: string | number;
    type: string | "EP" | "Album" | "Single" | "Compilation";
    is_hidden_by_catalog: boolean;
    is_hidden_by_artist: boolean;
    release_date: string | Date;
  }[];
  releases_total_count_dev: number | string;
  releases_total_count_public_dev: number | string;
  releases_total_count_private_dev: number | string;
  releases_total_count_prod: number | string;
  releases_total_count_public_prod: number | string;
  releases_total_count_private_prod: number | string;
  tracks_total_count_dev: number | string;
  tracks_total_count_public_dev: number | string;
  tracks_total_count_private_dev: number | string;
  tracks_total_count_prod: number | string;
  tracks_total_count_public_prod: number | string;
  tracks_total_count_private_prod: number | string;
}

/**
 * Interface representing a Track in the search index.
 */
export interface TrackHit {
  id: string;
  artist_id: string;
  title: string;
  created_at: string | Date;
  updated_at: string | Date;
  slug: string;
  short_url: string;
  ipfs_hash_artwork: string | null;
  nft_id: string | number | null;
  duration: number | string;
  version: string;
  ipfs_hash_lossy_artwork: string | null;
  track_number: number | string | null;
  mime_type: string;
  private: boolean;
  contract_address: string | null;
  is_hidden_by_catalog: boolean;
  price: number | string;
  release_date: string | Date;
  chain_id: string | number;
  bpm: number | string | null;
  payout_address: string | null;
  artist: {
    name: string;
    handle: string;
    is_dev: boolean;
    isArtist: boolean;
    is_label: boolean;
    picture_uri: string | null;
    is_c2_artist: boolean;
    background_uri: string | null;
  };
  tags: {
    id: string;
    name: string;
  }[];
  releases: {
    id: string;
    title: string;
    short_url: string;
    creator_id: string;
    chain_id: string | number;
    type: string | "EP" | "Album" | "Single" | "Compilation";
  }[];
  collaborators: {
    id: string;
    name: string;
    handle: string;
    isArtist: boolean;
    is_label: boolean;
    picture_uri: string | null;
    collaborator_type: string;
  }[];
  arweave_tx_id_artwork: string | null;
  arweave_tx_id_compressed_audio: string | null;
}

/**
 * Interface representing a User in the search index.
 */
export interface UserHit {
  id: string;
  name: string;
  picture_uri: string | null;
  isArtist: boolean;
  is_label: boolean;
  is_c2_artist: boolean;
  is_dev: boolean;
  handle: string;
  background_uri: string | null;
  created_at: string | Date;
  updated_at: string | Date;
  is_onboarded: boolean;
  tracks: {
    slug: string;
    price: number | string;
    title: string;
    nft_id: string | number | null;
    private: boolean;
    version: string;
    duration: number | string;
    mime_type: string;
    short_url: string;
    release_date: string | Date;
    track_number: number | string | null;
    contract_address: string | null;
    ipfs_hash_artwork: string | null;
    is_hidden_by_catalog: boolean;
    ipfs_hash_lossy_artwork: string | null;
    chain_id: string | number;
  }[];
  releases: {
    genre: string | null;
    label: string | null;
    price: number | string;
    title: string;
    album_id: string | null | number;
    chain_id: string | number;
    short_url: string;
    created_at: string | Date;
    updated_at: string | Date;
    artwork_uri: string | null;
    description: string;
    publish_date: string | Date;
    release_date: string | Date;
    payout_address: string | null;
    tracks_updated_at: string | Date;
    is_hidden_by_artist: boolean;
    is_hidden_by_catalog: boolean;
    type: string | "EP" | "Album" | "Single" | "Compilation";
  }[];
}

/**
 * Interface representing the response from a multi-search query.
 */
export interface MultiSearchResponse {
  results: Array<{
    indexUid: string;
    hits: Array<UserHit | ReleaseHit | TrackHit | TagHit>;
    query: string;
    processingTimeMs: number;
    limit: number;
    offset: number;
    estimatedTotalHits: number;
  }>;
}
