export const getArweaveUri = (cid?: string | null) => {
  if (!cid) return "";
  const hash = cid.startsWith("ar://") ? cid.split("ar://")[1] : cid;
  return `https://arweave-m.b-cdn.net/${hash}`;
};

export const getArweaveCdnUri = (uri: string): string =>
  uri.replace("arweave.net", "arweave-m.b-cdn.net");

export const getFilebaseUrl = (cid?: string | null) => {
  if (!cid) return "";
  const hash = cid.startsWith("ipfs://") ? cid.slice(7) : cid;
  return `https://catalog.myfilebase.com/ipfs/${hash}`;
};

type OptimizationOptions = {
  quality?: number;
  width?: number;
  height?: number;
  imageFit?: "cover" | "contain" | "fill" | "none";
  optimizer?: "image";
};

type GetOptimizedImageUriParams = {
  imageUri: string | undefined | null;
  options?: OptimizationOptions;
  isAvatar?: boolean;
};

export const getOptimizedImageUrl = ({
  imageUri,
  options = {},
  isAvatar = false,
}: GetOptimizedImageUriParams) => {
  if (!imageUri) return "";
  if (imageUri.includes("myfilebase.com") || imageUri.startsWith("blob:"))
    return imageUri;
  if (imageUri.startsWith("ipfs://")) return getFilebaseUrl(imageUri);

  const defaultAvatarOptions = {
    quality: 50,
    width: 32,
    height: 32,
  };

  const finalOptions = isAvatar
    ? { ...defaultAvatarOptions, ...options }
    : options;

  if (imageUri.startsWith("ar://")) {
    const hash = imageUri.split("ar://")[1];
    imageUri = getArweaveUri(hash);
  }
  const cdnImageUri = getArweaveCdnUri(imageUri);
  const isServedViaArweave =
    new URL(cdnImageUri).host === "arweave-m.b-cdn.net";

  if (isServedViaArweave) finalOptions.optimizer = "image";

  const baseUrl = isServedViaArweave ? cdnImageUri : imageUri;

  const searchParams = new URLSearchParams(
    finalOptions as URLSearchParams,
  ).toString();

  const separator = baseUrl.includes("?") ? "&" : "?";
  return `${baseUrl}${separator}${searchParams}`;
};
