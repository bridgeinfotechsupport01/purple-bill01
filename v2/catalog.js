/**
 * Purple Haze Beauty Lounge & Academy — Default Service Catalog
 * Prices:
 *   - regular / premium: standard two-tier pricing
 *   - sizes: { S, M, L } for length-based hair services
 */
window.DEFAULT_CATALOG = [
  // Kids Hair Cut
  { id: "k1", category: "Kids Hair Cut", name: "Kids Hair Cut (Upto 8 Years)", regular: 150, premium: 120 },
  { id: "k2", category: "Kids Hair Cut", name: "Kids Trend Cut", regular: 200, premium: 160 },

  // Hair Cut Mens
  { id: "hm1", category: "Hair Cut Mens", name: "Hair Cut (Mens)", regular: 250, premium: 200 },
  { id: "hm2", category: "Hair Cut Mens", name: "Advance Trend Cut (Mens)", regular: 350, premium: 280 },
  { id: "hm3", category: "Hair Cut Mens", name: "Full Shave", regular: 100, premium: 100 },
  { id: "hm4", category: "Hair Cut Mens", name: "Beard Trim", regular: 150, premium: 120 },
  { id: "hm5", category: "Hair Cut Mens", name: "Beard Styling", regular: 200, premium: 160 },

  // Head Massage Mens
  { id: "hmm1", category: "Head Massage Mens", name: "Coconut Oil Massage (Mens)", regular: 350, premium: 315 },
  { id: "hmm2", category: "Head Massage Mens", name: "Olive Oil Massage (Mens)", regular: 450, premium: 405 },
  { id: "hmm3", category: "Head Massage Mens", name: "Almond Oil Massage (Mens)", regular: 500, premium: 450 },
  { id: "hmm4", category: "Head Massage Mens", name: "Menthol Oil Massage (Mens)", regular: 500, premium: 450 },
  { id: "hmm5", category: "Head Massage Mens", name: "Expresso Oil Massage (Mens)", regular: 700, premium: 630 },

  // Hair Spa Mens
  { id: "hsm1", category: "Hair Spa Mens", name: "Classic Hair Spa (Mens)", regular: 850, premium: 722 },
  { id: "hsm2", category: "Hair Spa Mens", name: "Deep Conditioning Hair Spa (Mens)", regular: 950, premium: 855 },
  { id: "hsm3", category: "Hair Spa Mens", name: "Anti Dandruff Treatment (Mens)", regular: 1350, premium: 1215 },
  { id: "hsm4", category: "Hair Spa Mens", name: "Anti Hairfall Treatment (Mens)", regular: 1350, premium: 1215 },

  // Hair Coloring & Smoothening Mens
  { id: "hcm1", category: "Hair Colour Mens", name: "Moustache Colouring", regular: 150, premium: 120 },
  { id: "hcm2", category: "Hair Colour Mens", name: "Premium Moustache Colouring", regular: 200, premium: 180 },
  { id: "hcm3", category: "Hair Colour Mens", name: "Beard Colouring", regular: 325, premium: 290 },
  { id: "hcm4", category: "Hair Colour Mens", name: "Beard Colouring (Ammonia Free)", regular: 425, premium: 380 },
  { id: "hcm5", category: "Hair Colour Mens", name: "Henna Colouring (Mens)", regular: 500, premium: 450 },
  { id: "hcm6", category: "Hair Colour Mens", name: "Global Hair Colouring (Ammonia)", regular: 575, premium: 500 },
  { id: "hcm7", category: "Hair Colour Mens", name: "Premium Hair Colouring (Ammonia Free)", regular: 800, premium: 720 },
  { id: "hcm8", category: "Hair Colour Mens", name: "Streaks (Per Streak)", regular: 250, premium: 225 },
  { id: "hcm9", category: "Hair Colour Mens", name: "Advanced Streaks (Per Streak)", regular: 280, premium: 250 },
  { id: "hcm10", category: "Hair Colour Mens", name: "Smoothening (Mens)", regular: 2000, premium: 1800 },

  // Aroma or Cream Massage Mens
  { id: "amm1", category: "Body Massage Mens", name: "Neck & Back Oil Massage", regular: 650, premium: 600 },
  { id: "amm2", category: "Body Massage Mens", name: "Back Oil Massage", regular: 550, premium: 500 },
  { id: "amm3", category: "Body Massage Mens", name: "Feet Oil Massage", regular: 440, premium: 410 },
  { id: "amm4", category: "Body Massage Mens", name: "Neck & Back Cream Massage", regular: 500, premium: 450 },
  { id: "amm5", category: "Body Massage Mens", name: "Back Cream Massage", regular: 475, premium: 420 },
  { id: "amm6", category: "Body Massage Mens", name: "Feet Cream Massage", regular: 400, premium: 380 },

  // Bleach
  { id: "bl1", category: "Bleach", name: "Bleach - Face", regular: 200, premium: 180 },
  { id: "bl2", category: "Bleach", name: "Bleach - Neck", regular: 200, premium: 180 },
  { id: "bl3", category: "Bleach", name: "Bleach - Back Neck", regular: 250, premium: 225 },
  { id: "bl4", category: "Bleach", name: "Bleach - Half Arms", regular: 350, premium: 315 },
  { id: "bl5", category: "Bleach", name: "Bleach - Full Arms", regular: 550, premium: 500 },
  { id: "bl6", category: "Bleach", name: "Bleach - Feet", regular: 280, premium: 250 },
  { id: "bl7", category: "Bleach", name: "Bleach - Full Body", regular: 2000, premium: 1800 },

  // De Tan
  { id: "dt1", category: "De Tan", name: "De Tan - Face", regular: 300, premium: 270 },
  { id: "dt2", category: "De Tan", name: "De Tan - Neck", regular: 350, premium: 315 },
  { id: "dt3", category: "De Tan", name: "De Tan - Back Neck", regular: 375, premium: 340 },
  { id: "dt4", category: "De Tan", name: "De Tan - Back Neck (Mid Riff)", regular: 400, premium: 360 },
  { id: "dt5", category: "De Tan", name: "De Tan - Under Arms", regular: 250, premium: 230 },
  { id: "dt6", category: "De Tan", name: "De Tan - Half Arms", regular: 450, premium: 410 },
  { id: "dt7", category: "De Tan", name: "De Tan - Full Arms", regular: 650, premium: 600 },
  { id: "dt8", category: "De Tan", name: "De Tan - Half Arms / Legs", regular: 500, premium: 450 },
  { id: "dt9", category: "De Tan", name: "De Tan - Full Arms / Legs", regular: 800, premium: 720 },
  { id: "dt10", category: "De Tan", name: "De Tan - Feet", regular: 450, premium: 410 },
  { id: "dt11", category: "De Tan", name: "De Tan - Full Body", regular: 2550, premium: 2500 },

  // Cleanup
  { id: "cl1", category: "Cleanup", name: "Herbal Face Cleanup", regular: 700, premium: 620 },
  { id: "cl2", category: "Cleanup", name: "Aroma Skin Lightening Cleanup", regular: 850, premium: 780 },
  { id: "cl3", category: "Cleanup", name: "Acne Cleanup", regular: 1000, premium: 900 },
  { id: "cl4", category: "Cleanup", name: "Skin Brightening Cleanup", regular: 1250, premium: 1100 },
  { id: "cl5", category: "Cleanup", name: "Under Eye Treatment", regular: 1000, premium: 900 },

  // Threading
  { id: "th1", category: "Threading", name: "Eyebrow Threading", regular: 55, premium: 45 },
  { id: "th2", category: "Threading", name: "Upper Lip Threading", regular: 50, premium: 40 },
  { id: "th3", category: "Threading", name: "Chin Threading", regular: 50, premium: 40 },
  { id: "th4", category: "Threading", name: "Forehead Threading", regular: 55, premium: 45 },
  { id: "th5", category: "Threading", name: "Cheek Sides Threading", regular: 120, premium: 100 },
  { id: "th6", category: "Threading", name: "Full Face Threading", regular: 200, premium: 180 },
  { id: "th7", category: "Threading", name: "Double Chin Threading", regular: 60, premium: 50 },

  // Waxing
  { id: "wx1", category: "Waxing", name: "Waxing - Half Arms", regular: 550, premium: 400 },
  { id: "wx2", category: "Waxing", name: "Waxing - Full Arms", regular: 800, premium: 640 },
  { id: "wx3", category: "Waxing", name: "Waxing - Half Leg", regular: 650, premium: 550 },
  { id: "wx4", category: "Waxing", name: "Waxing - Full Leg", regular: 950, premium: 750 },
  { id: "wx5", category: "Waxing", name: "Waxing - Under Arm", regular: 350, premium: 225 },
  { id: "wx6", category: "Waxing", name: "Waxing - Full Back", regular: 750, premium: 625 },
  { id: "wx7", category: "Waxing", name: "Waxing - Full Body", regular: 3250, premium: 2500 },
  { id: "wx8", category: "Waxing", name: "Waxing - Full Face", regular: 575, premium: 500 },
  { id: "wx9", category: "Waxing", name: "Waxing - Upper Lip", regular: 150, premium: 95 },
  { id: "wx10", category: "Waxing", name: "Waxing - Chin", regular: 150, premium: 95 },
  { id: "wx11", category: "Waxing", name: "Waxing - Forehead", regular: 150, premium: 95 },
  { id: "wx12", category: "Waxing", name: "Waxing - Double Chin", regular: 150, premium: 110 },
  { id: "wx13", category: "Waxing", name: "Waxing - Face Side", regular: 200, premium: 175 },

  // Facials
  { id: "fc1", category: "Facials", name: "Fruit Facial", regular: 800, premium: 700 },
  { id: "fc2", category: "Facials", name: "Herbal Facial", regular: 900, premium: 800 },
  { id: "fc3", category: "Facials", name: "Aroma Skin Lightening Facial", regular: 1100, premium: 1000 },
  { id: "fc4", category: "Facials", name: "Tan Clear Facial", regular: 1300, premium: 1150 },
  { id: "fc5", category: "Facials", name: "Fair Bloom Facial", regular: 1600, premium: 1450 },
  { id: "fc6", category: "Facials", name: "Gold Facial", regular: 1850, premium: 1700 },
  { id: "fc7", category: "Facials", name: "Detan Face & Neck Vitamin Mask", regular: 1250, premium: 1100 },
  { id: "fc8", category: "Facials", name: "Detan Face & Neck Green Mask", regular: 1450, premium: 1300 },
  { id: "fc9", category: "Facials", name: "Detan Face & Neck Gold Mask", regular: 1550, premium: 1400 },
  { id: "fc10", category: "Facials", name: "Detan Face & Neck Reaffirming Mask", regular: 1650, premium: 1500 },
  { id: "fc11", category: "Facials", name: "Detan Face & Neck Goji Mask", regular: 1750, premium: 1600 },
  { id: "fc12", category: "Facials", name: "Pearl Facial", regular: 2200, premium: 2000 },
  { id: "fc13", category: "Facials", name: "Platinum Facial", regular: 2300, premium: 2100 },
  { id: "fc14", category: "Facials", name: "Skin Brightening Facial", regular: 2650, premium: 2400 },
  { id: "fc15", category: "Facials", name: "Active Charcoal Facial", regular: 2750, premium: 2500 },
  { id: "fc16", category: "Facials", name: "Acne Facial", regular: 2700, premium: 2450 },
  { id: "fc17", category: "Facials", name: "24CT Gold (Double Mask) Facial", regular: 2950, premium: 2750 },
  { id: "fc18", category: "Facials", name: "Signature Facial", regular: 2950, premium: 2750 },
  { id: "fc19", category: "Facials", name: "O3 Facial", regular: 3200, premium: 2900 },
  { id: "fc20", category: "Facials", name: "O3 Facial With Eye Treatment", regular: 3750, premium: 3300 },
  { id: "fc21", category: "Facials", name: "Vitamin C Facial", regular: 3350, premium: 3100 },
  { id: "fc22", category: "Facials", name: "Skinlifting Facial", regular: 3500, premium: 3200 },
  { id: "fc23", category: "Facials", name: "Hydra Boost Facial", regular: 4999, premium: 4200 },
  { id: "fc24", category: "Facials", name: "Add-on Vitamin Mask", regular: 950, premium: 850 },
  { id: "fc25", category: "Facials", name: "Add-on Gold Mask", regular: 1000, premium: 900 },
  { id: "fc26", category: "Facials", name: "Add-on Goji Mask", regular: 1250, premium: 1100 },

  // Nails, Manicure & Pedicure
  { id: "np1", category: "Mani & Pedi", name: "Cut & File - Finger Nails", regular: 120, premium: 120 },
  { id: "np2", category: "Mani & Pedi", name: "File & Polish - Finger Nails", regular: 175, premium: 175 },
  { id: "np3", category: "Mani & Pedi", name: "Cut & File - Toe Nails", regular: 110, premium: 110 },
  { id: "np4", category: "Mani & Pedi", name: "File & Polish - Toe Nails", regular: 145, premium: 145 },
  { id: "np5", category: "Mani & Pedi", name: "Classic Manicure", regular: 500, premium: 450 },
  { id: "np6", category: "Mani & Pedi", name: "Paraffin Manicure", regular: 700, premium: 650 },
  { id: "np7", category: "Mani & Pedi", name: "Crystal Manicure", regular: 850, premium: 750 },
  { id: "np8", category: "Mani & Pedi", name: "Classic Pedicure", regular: 550, premium: 450 },
  { id: "np9", category: "Mani & Pedi", name: "Regular Pedicure", regular: 800, premium: 700 },
  { id: "np10", category: "Mani & Pedi", name: "Paraffin Pedicure", regular: 950, premium: 850 },
  { id: "np11", category: "Mani & Pedi", name: "Crystal Pedicure", regular: 1000, premium: 900 },
  { id: "np12", category: "Mani & Pedi", name: "Café Pedicure", regular: 1250, premium: 1150 },
  { id: "np13", category: "Mani & Pedi", name: "Ice Cream Pedicure", regular: 1375, premium: 1200 },
  { id: "np14", category: "Mani & Pedi", name: "Heel Peel Pedicure", regular: 2500, premium: 2200 },

  // Head Massage Womens
  { id: "hmw1", category: "Head Massage Womens", name: "Coconut Oil Massage (Womens)", regular: 550, premium: 500 },
  { id: "hmw2", category: "Head Massage Womens", name: "Olive Oil Massage (Womens)", regular: 750, premium: 680 },
  { id: "hmw3", category: "Head Massage Womens", name: "Almond Oil Massage (Womens)", regular: 900, premium: 800 },
  { id: "hmw4", category: "Head Massage Womens", name: "Menthol Oil Massage (Womens)", regular: 900, premium: 800 },
  { id: "hmw5", category: "Head Massage Womens", name: "Expresso Oil Massage (Womens)", regular: 1200, premium: 1000 },

  // Hair Spa Womens
  { id: "hsw1", category: "Hair Spa Womens", name: "Classic Hair Spa (Womens)", regular: 1050, premium: 850 },
  { id: "hsw2", category: "Hair Spa Womens", name: "Deep Conditioning Hair Spa (Womens)", regular: 1150, premium: 950 },
  { id: "hsw3", category: "Hair Spa Womens", name: "Anti Dandruff Treatment (Womens)", regular: 1500, premium: 1300 },
  { id: "hsw4", category: "Hair Spa Womens", name: "Anti Hairfall Treatment (Womens)", regular: 1500, premium: 1300 },

  // Shampoo, Conditioner & Styling (S/M/L)
  { id: "sc1", category: "Shampoo & Styling", name: "Loreal Shampoo + Conditioner", sizes: { S: 500, M: 700, L: 950 } },
  { id: "sc2", category: "Shampoo & Styling", name: "Wella Shampoo + Conditioner", sizes: { S: 700, M: 950, L: 1150 } },
  { id: "sc3", category: "Shampoo & Styling", name: "Blowdry Hairwash + Conditioner", sizes: { S: 700, M: 950, L: 1150 } },
  { id: "sc4", category: "Shampoo & Styling", name: "Ironing Hairwash + Conditioner", sizes: { S: 1000, M: 1350, L: 1750 } },

  // Haircut Womens
  { id: "hcw1", category: "Haircut Womens", name: "Kids Cut (Upto 8 Years) (W)", regular: 250, premium: 200 },
  { id: "hcw2", category: "Haircut Womens", name: "Advance Trend Kids Cut (W)", regular: 500, premium: 450 },
  { id: "hcw3", category: "Haircut Womens", name: "Basic Cut", regular: 400, premium: 360 },
  { id: "hcw4", category: "Haircut Womens", name: "Light U Cut", regular: 550, premium: 500 },
  { id: "hcw5", category: "Haircut Womens", name: "Deep U Cut", regular: 600, premium: 550 },
  { id: "hcw6", category: "Haircut Womens", name: "Deep V Cut", regular: 675, premium: 625 },
  { id: "hcw7", category: "Haircut Womens", name: "Creative Cut", regular: 1200, premium: 1080 },
  { id: "hcw8", category: "Haircut Womens", name: "Layer Cut", regular: 1150, premium: 1050 },

  // Advance Hair Styling (S/M/L)
  { id: "ahs1", category: "Advance Hair Styling", name: "Curls", sizes: { S: 1000, M: 1250, L: 1500 } },
  { id: "ahs2", category: "Advance Hair Styling", name: "Ironing", sizes: { S: 1000, M: 1250, L: 1700 } },
  { id: "ahs3", category: "Advance Hair Styling", name: "Blowdry", sizes: { S: 1000, M: 1250, L: 1750 } },
  { id: "ahs4", category: "Advance Hair Styling", name: "Straightening", sizes: { S: 4500, M: 8000, L: 12000 } },
  { id: "ahs5", category: "Advance Hair Styling", name: "Smoothening", sizes: { S: 4500, M: 8000, L: 12000 } },
  { id: "ahs6", category: "Advance Hair Styling", name: "Keratin", sizes: { S: 4500, M: 8000, L: 12000 } },

  // Hair Colouring Womens
  { id: "hc1", category: "Hair Colour Womens", name: "Root Touch Up (Loreal)", regular: 1125, premium: 1025 },
  { id: "hc2", category: "Hair Colour Womens", name: "Root Touch Up (Wella)", regular: 1100, premium: 1000 },
  { id: "hc3", category: "Hair Colour Womens", name: "Root Touch Up (Ammonia Free - Loreal)", regular: 1350, premium: 1250 },
  { id: "hc4", category: "Hair Colour Womens", name: "Root Touch Up (Ammonia Free - Wella)", regular: 1500, premium: 1400 },
  { id: "hc5", category: "Hair Colour Womens", name: "T-Section Highlights", regular: 2750, premium: 2750 },
  { id: "hc6", category: "Hair Colour Womens", name: "Global + Highlights", regular: 1750, premium: 1750 },
  { id: "hc7", category: "Hair Colour Womens", name: "Half Head Highlights", regular: 2200, premium: 2200 },
  { id: "hc8", category: "Hair Colour Womens", name: "Full Streaking (12 Streaks)", regular: 2250, premium: 2250 },
  { id: "hc9", category: "Hair Colour Womens", name: "Hair Streaks (Per Streak)", regular: 350, premium: 350 },
  { id: "hc10", category: "Hair Colour Womens", name: "Global Colouring (Loreal)", sizes: { S: 1500, M: 1750, L: 1950 } },
  { id: "hc11", category: "Hair Colour Womens", name: "Global Colouring (Wella)", sizes: { S: 1700, M: 1850, L: 2000 } },
  { id: "hc12", category: "Hair Colour Womens", name: "Global Colouring (Ammonia Free - Loreal)", sizes: { S: 1850, M: 2050, L: 2500 } },
  { id: "hc13", category: "Hair Colour Womens", name: "Global Colouring (Ammonia Free - Wella)", sizes: { S: 2000, M: 2250, L: 2850 } },
  { id: "hc14", category: "Hair Colour Womens", name: "Powdered - Henna Black", sizes: { S: 1000, M: 1450, L: 1650 } },
  { id: "hc15", category: "Hair Colour Womens", name: "Powdered - Burgundy", sizes: { S: 1150, M: 1500, L: 2000 } },

  // Bridal & Makeup
  { id: "bm1", category: "Bridal & Makeup", name: "Trial Makeup", regular: 1500, premium: 1500 },
  { id: "bm2", category: "Bridal & Makeup", name: "Hairdo", regular: 1750, premium: 1750 },
  { id: "bm3", category: "Bridal & Makeup", name: "Party Makeup (N) Simple", regular: 4000, premium: 4000 },
  { id: "bm4", category: "Bridal & Makeup", name: "Party Makeup (Mac HD) Simple", regular: 6500, premium: 6500 },
  { id: "bm5", category: "Bridal & Makeup", name: "Krylon Makeup (Hairdo, Draping, Face)", regular: 8000, premium: 8000 },
  { id: "bm6", category: "Bridal & Makeup", name: "Mac / HD Makeup (Bridal)", regular: 9999, premium: 9999 },
  { id: "bm7", category: "Bridal & Makeup", name: "Groom Makeup Basic", regular: 2500, premium: 2500 },
  { id: "bm8", category: "Bridal & Makeup", name: "Mac-Groom Makeup", regular: 3500, premium: 3500 },

  // Mehandi
  { id: "mh1", category: "Mehandi", name: "Normal Mehandi", regular: 1000, premium: 2000 },
  { id: "mh2", category: "Mehandi", name: "Arabic Design Mehandi", regular: 900, premium: 1800 },
  { id: "mh3", category: "Mehandi", name: "Bridal Mehandi", regular: 1300, premium: 2600 },
  { id: "mh4", category: "Mehandi", name: "Theme Mehandi", regular: 1500, premium: 3000 }
];
