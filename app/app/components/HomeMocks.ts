export type MockListing = {
  id: string;
  title: string;
  price: number;
  city: string;
  area: string;
  condition: "refurbished" | "open_box" | "like_new" | "good" | "fair" | "parts";
  assured: boolean;
  sellerType: "individual" | "pro";
  sellerVerified: boolean;
  category: string;
};

export type MockCategory = {
  id: string;
  name: string;
  slug: string;
  emoji: string;
  comingSoon?: boolean;
};

export const topCategories: MockCategory[] = [
  { id: "phones", name: "Phones", slug: "phones", emoji: "📱" },
  { id: "laptops", name: "Laptops", slug: "laptops", emoji: "💻" },
  { id: "tvs", name: "TVs", slug: "tvs", emoji: "📺" },
  { id: "bikes", name: "Bikes & Scooters", slug: "bikes-and-scooters", emoji: "🛵" }
];

export function formatINR(amount: number) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0
  }).format(amount);
}

export function mockListings(city: string): MockListing[] {
  const c = city.toLowerCase();
  const isAssuredCity = c.includes("pune") || c.includes("mumbai");

  const assuredCities: MockListing[] = [
    {
      id: "p1",
      title: "iPhone 13 128GB (Refurbished) + invoice",
      price: 37999,
      city,
      area: "Hinjawadi",
      condition: "refurbished",
      assured: true,
      sellerType: "pro",
      sellerVerified: true,
      category: "Phones"
    },
    {
      id: "p2",
      title: "Dell Latitude i5 16GB/512GB (Open-box)",
      price: 28999,
      city,
      area: "Baner",
      condition: "open_box",
      assured: true,
      sellerType: "pro",
      sellerVerified: true,
      category: "Laptops"
    },
    {
      id: "p3",
      title: "Samsung 43-inch Smart TV (Like New) with box",
      price: 17999,
      city,
      area: "Andheri",
      condition: "like_new",
      assured: true,
      sellerType: "individual",
      sellerVerified: true,
      category: "TVs"
    },
    {
      id: "p4",
      title: "Honda Activa 5G (Good) — service record",
      price: 48999,
      city,
      area: "Kothrud",
      condition: "good",
      assured: true,
      sellerType: "individual",
      sellerVerified: false,
      category: "Bikes & Scooters"
    },
    {
      id: "p5",
      title: "iPhone 12 64GB (Good) — negotiable",
      price: 29999,
      city: "Pune",
      area: "Wakad",
      condition: "good",
      assured: false,
      sellerType: "pro",
      sellerVerified: true,
      category: "Phones"
    },
    {
      id: "p6",
      title: "Mi 32-inch LED TV (Fair) — pickup only",
      price: 5999,
      city,
      area: "Aundh",
      condition: "fair",
      assured: false,
      sellerType: "individual",
      sellerVerified: false,
      category: "TVs"
    }
  ];

  const other: MockListing[] = [
    {
      id: "o1",
      title: "Samsung Galaxy S21 FE (Good) — bill available",
      price: 21999,
      city,
      area: "Near you",
      condition: "good",
      assured: false,
      sellerType: "individual",
      sellerVerified: false,
      category: "Phones"
    },
    {
      id: "o2",
      title: "HP Pavilion Ryzen 5 (Fair) — negotiable",
      price: 19999,
      city,
      area: "Near you",
      condition: "fair",
      assured: false,
      sellerType: "individual",
      sellerVerified: true,
      category: "Laptops"
    },
    {
      id: "o3",
      title: "TV (Like New) — wall mount included",
      price: 14999,
      city,
      area: "Near you",
      condition: "like_new",
      assured: false,
      sellerType: "pro",
      sellerVerified: true,
      category: "TVs"
    },
    {
      id: "o4",
      title: "Suzuki Access 125 (Good) — single owner",
      price: 52999,
      city,
      area: "Near you",
      condition: "good",
      assured: false,
      sellerType: "individual",
      sellerVerified: false,
      category: "Bikes & Scooters"
    }
  ];

  return isAssuredCity ? assuredCities : other;
}

