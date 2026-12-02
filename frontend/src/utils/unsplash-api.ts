import { api } from "./api";
import { UnsplashImage } from "../../types/types";

interface UnsplashImageRequest {
  query: string;
  orientation?: "landscape" | "portrait" | "squarish";
}

/**
 * Random Unsplash photo via the backend proxy (the access key stays on the
 * server). Rejects when the image service is unavailable or rate-limited.
 */
const getUnsplashImage = async ({
  query,
  orientation,
}: UnsplashImageRequest): Promise<UnsplashImage> => {
  const response = await api.get<UnsplashImage>("/data/images/random", {
    params: { query, orientation },
  });
  return response.data;
};

export default getUnsplashImage;
