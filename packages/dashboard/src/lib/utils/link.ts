export interface ReleaseRequiredFields {
  short_url: string;
  creator_id: string;
  creator_handle: string;
}

export interface UserRequiredFields {
  id: string;
  handle: string;
}

export interface TagRequiredFields {
  id: string;
  name: string;
}

export interface TrackRequiredFields {
  short_url: string;
  creator_id: string;
  creator_handle: string;
  release_short_url?: string;
}

export interface CreateCatalogLink {
  documentType: "users" | "releases" | "tags" | "tracks";
  userRequiredFields?: UserRequiredFields;
  releaseRequiredFields?: ReleaseRequiredFields;
  tagRequiredFields?: TagRequiredFields;
  trackRequiredFields?: TrackRequiredFields;
  isDev?: boolean;
}

const baseURL = "catalog.works";

export const createCatalogLink = (input: CreateCatalogLink) => {
  let baseURL = "catalog.works";

  if (input.isDev) {
    baseURL = "dev.catalog.works";
  }

  baseURL = `https://${baseURL}`;

  const {
    documentType,
    userRequiredFields,
    releaseRequiredFields,
    tagRequiredFields,
    trackRequiredFields,
  } = input;

  if (documentType === "users" && userRequiredFields) {
    const { id, handle } = userRequiredFields;
    return `${baseURL}/${handle}`;
  }

  if (documentType === "releases" && releaseRequiredFields) {
    const { short_url, creator_handle } = releaseRequiredFields;
    return `${baseURL}/${creator_handle}/release/${short_url}`;
  }

  if (documentType === "tags" && tagRequiredFields) {
    const { id, name } = tagRequiredFields;
    return `${baseURL}/tags?tagId=${id}}`;
  }

  if (documentType === "tracks" && trackRequiredFields) {
    const { short_url, creator_handle, release_short_url } =
      trackRequiredFields;
    if (!release_short_url) {
      return `${baseURL}/${creator_handle}/track/${short_url}`;
    }
    return `${baseURL}/${creator_handle}/release/${release_short_url}/track/${short_url}`;
  }

  return baseURL;
};
