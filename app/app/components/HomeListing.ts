/** Homepage listing cards — fed from `/api/v1/listings` (includes cover image URL). */
export type HomeListingCard = {
  id: string;
  slug: string;
  title: string;
  price: number;
  city: string;
  state: string;
  condition: string;
  sellerType: "individual" | "pro";
  sellerVerified: boolean;
  /** True when listing is Assured-eligible (maps to old mock “assured” flag). */
  assuredEligible: boolean;
  imageUrl: string | null;
  categoryName?: string;
  sellerRatingAvg?: number;
  sellerRatingCount?: number;
};
