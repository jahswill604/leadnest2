// Words people really use when they ask for something. Niche names match lib/engine/niche.ts.
// `kind` picks which intent phrases fit (you rent a flat, you hire a plumber, you buy a phone).
export type Kind = 'goods' | 'service' | 'property' | 'mixed';

export const ITEMS: Record<string, { kind: Kind; words: string[] }> = {
  'Real estate': { kind: 'property', words: [
    'apartment', 'flat', '1 bedroom', '2 bedroom', '3 bedroom', 'mini flat', 'self contain', 'room and parlour',
    'duplex', 'bungalow', 'land', 'plot of land', 'fenced land', 'shop', 'lock up shop', 'office space',
    'warehouse', 'hostel', 'boys quarters', 'studio apartment', 'penthouse', 'terrace house', 'short let',
    'serviced apartment', 'house to rent', 'house for sale', 'room for rent', 'shared apartment', 'roommate',
    'face me I face you', 'guest house', 'hotel room', 'co working space', 'land with C of O', 'estate house',
    'property agent', 'landlord', 'cheap flat', 'furnished apartment', 'new building'] },
  Cars: { kind: 'mixed', words: [
    'car', 'used car', 'tokunbo car', 'Toyota Camry', 'Toyota Corolla', 'Toyota Highlander', 'Toyota Venza',
    'Toyota Sienna', 'Toyota Hilux', 'Lexus', 'Honda Accord', 'Honda CRV', 'Mercedes Benz', 'Kia', 'Hyundai',
    'Nissan', 'Ford', 'mechanic', 'auto electrician', 'panel beater', 'car wash', 'car rental', 'car hire',
    'driver', 'chauffeur', 'vulcanizer', 'tyres', 'car battery', 'car spare parts', 'engine', 'gearbox',
    'car AC gas', 'car tracker', 'car paint', 'car dealer', 'tow truck', 'bus for hire', 'keke', 'motorcycle',
    'driving school', 'truck'] },
  'Phones and electronics': { kind: 'mixed', words: [
    'phone', 'iPhone', 'iPhone 13', 'iPhone 14', 'iPhone 15', 'Samsung phone', 'Tecno phone', 'Infinix phone',
    'laptop', 'MacBook', 'HP laptop', 'Dell laptop', 'tablet', 'iPad', 'generator', 'inverter', 'solar panel',
    'solar installer', 'power bank', 'charger', 'earbuds', 'AirPods', 'smart watch', 'smart TV', 'home theatre',
    'speaker', 'fridge', 'freezer', 'washing machine', 'microwave', 'air fryer', 'gas cooker', 'phone repair',
    'screen repair', 'laptop repair', 'CCTV installer', 'router', 'starlink', 'printer', 'PS5', 'camera',
    'drone', 'monitor', 'UPS', 'stabilizer', 'AC unit'] },
  Fashion: { kind: 'mixed', words: [
    'tailor', 'fashion designer', 'seamstress', 'wig', 'wig maker', 'hair stylist', 'braider', 'barber',
    'makeup artist', 'nail tech', 'lash tech', 'shoes', 'sneakers', 'heels', 'handbag', 'ankara', 'lace',
    'aso ebi', 'wedding gown', 'suit', 'native wear', 'senator wear', 'corporate wear', 'school uniform',
    'jewelry', 'perfume', 'thrift clothes', 'bale clothes', 'boutique', 'skincare', 'spa', 'massage',
    'waxing', 'cobbler', 'human hair', 'bridal makeup', 'gele', 'kaftan', 'abaya', 'jersey'] },
  'Home services': { kind: 'service', words: [
    'plumber', 'electrician', 'carpenter', 'painter', 'cleaner', 'cleaning service', 'fumigation',
    'pest control', 'AC technician', 'AC repair', 'AC installer', 'generator repair', 'welder', 'bricklayer',
    'tiler', 'POP ceiling', 'roofer', 'gate fabricator', 'borehole driller', 'water treatment', 'handyman',
    'house help', 'nanny', 'housekeeper', 'laundry', 'dry cleaner', 'gardener', 'landscaper',
    'interior designer', 'furniture maker', 'upholstery', 'curtains', 'security guard', 'movers',
    'house relocation', 'building contractor', 'architect', 'land surveyor', 'civil engineer', 'glass fitter',
    'aluminium windows', 'flooring', 'waterproofing', 'septic tank'] },
  Events: { kind: 'service', words: [
    'photographer', 'videographer', 'event hall', 'event centre', 'venue', 'decorator', 'event planner', 'MC',
    'DJ', 'live band', 'wedding planner', 'bouncy castle', 'canopy', 'chairs and tables', 'event rentals',
    'sound system', 'stage lighting', 'ushers', 'event security', 'wedding venue', 'birthday planner',
    'baby shower', 'photo booth', 'drone coverage', 'live streaming', 'traditional wedding', 'pre wedding shoot',
    'souvenirs', 'invitation cards', 'event hostess', 'comedian', 'singer', 'praise team', 'tent',
    'wedding car', 'red carpet', 'balloon decorator', 'backdrop', 'cameraman'] },
  'Food and catering': { kind: 'mixed', words: [
    'caterer', 'catering service', 'small chops', 'chops', 'cake', 'birthday cake', 'wedding cake', 'baker',
    'bread', 'pastries', 'cupcakes', 'jollof rice', 'party food', 'food tray', 'food delivery', 'meal prep',
    'packed lunch', 'home cooked meals', 'shawarma', 'suya', 'grilled fish', 'pepper soup', 'chef',
    'private chef', 'cook', 'barbecue', 'drinks', 'cocktails', 'bartender', 'zobo', 'smoothies', 'ice cream',
    'fruits', 'foodstuff', 'fresh fish', 'catfish', 'chicken', 'goat meat', 'crayfish', 'palm oil', 'garri',
    'bag of rice', 'provisions', 'bulk food', 'cooking gas'] },
  'Business services': { kind: 'service', words: [
    'logistics', 'dispatch rider', 'delivery', 'courier', 'website designer', 'web developer', 'app developer',
    'graphic designer', 'logo designer', 'branding', 'printing', 'banner printing', 'business cards', 'flyers',
    't-shirt printing', 'accountant', 'bookkeeper', 'tax consultant', 'CAC registration', 'lawyer',
    'legal service', 'virtual assistant', 'social media manager', 'content creator', 'copywriter',
    'video editor', 'digital marketer', 'SEO', 'consultant', 'business plan', 'POS machine', 'clearing agent',
    'freight', 'packaging', 'sourcing agent', 'tutor', 'lesson teacher', 'translator', 'data analyst',
    'recruiter', 'security company'] },
};

export const INTENTS = {
  all: ['please I need', 'looking for', 'who can recommend', 'abeg who get', 'anyone know', 'urgently need',
    'I need', 'help me find', 'in need of', 'recommend a good', 'any good'],
  goods: ['where can I get', 'who sells', 'who is selling', 'who can supply', 'I want to buy'],
  service: ['who does', 'I want to hire', 'need a reliable', 'who is good at', 'who is available'],
  property: ['I want to rent', 'I need to rent', 'who has', 'agent with', 'I want to buy'],
  web: ['wanted', 'looking for', 'need', 'needed', 'request for', 'recommendations for', 'best', 'where to find',
    'who is the best', 'urgent'],
};

export const TAILS = {
  social: ['abeg', 'urgent', 'pls dm', 'whatsapp me', 'who get', 'recommend', 'price', 'available', 'asap'],
  web: ['wanted', 'needed', 'request', 'contact number', 'recommendation', 'forum', 'review', 'urgent'],
};
