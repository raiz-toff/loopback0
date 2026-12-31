export type PhotoExif = {
  camera?: string;
  lens?: string;
  focalLength?: string;
  aperture?: string;
  shutter?: string;
  iso?: string;
};

export type PhotoGeo = {
  lat: number;
  lng: number;
  altitude?: number;
  /** Whether coordinates came from embedded EXIF GPS or a place/coord in Drive Description. */
  approximate?: boolean;
};

export type GalleryPhoto = {
  id: string;
  /** Image URL for grid thumbnails (~800px wide for Drive, local path for seed). */
  thumbSrc: string;
  /** High-resolution URL for the darkroom lightbox (~2048px for Drive, local path for seed). */
  fullSrc: string;
  /** Intrinsic pixel width (post-EXIF rotation) so masonry never crops or shifts. */
  width: number;
  /** Intrinsic pixel height (post-EXIF rotation) so masonry never crops or shifts. */
  height: number;
  alt: string;
  caption?: string;
  location?: string;
  date?: string;
  /** Category slug (derived automatically from Google Drive subfolder name). */
  category: string;
  categoryLabel: string;
  exif?: PhotoExif;
  geo?: PhotoGeo;
};

export type GalleryCategoryTab = {
  id: string;
  label: string;
  count: number;
};

export type GalleryCatalog = {
  photos: GalleryPhoto[];
  categories: GalleryCategoryTab[];
  source: "gdrive" | "local";
  updatedAt: string;
};
