import { randomBytes, scryptSync } from 'crypto';
import * as path from 'path';
import { fileURLToPath } from 'url';
import * as dotenv from 'dotenv';
import mongoose from 'mongoose';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.resolve(__dirname, '../.env') });
dotenv.config();

function hashPassword(plainPassword) {
  const salt = randomBytes(16).toString('hex');
  const derivedKey = scryptSync(plainPassword, salt, 64).toString('hex');
  return `${salt}:${derivedKey}`;
}

function daysFromNowIsoDate(offsetDays) {
  const d = new Date(Date.now() + offsetDays * 86_400_000);
  return d.toISOString().slice(0, 10);
}

function buildCuratedHomestays(now) {
  return [
    {
      id: 'hst_dalat_01',
      slug: 'nha-go-thong-reo-da-lat',
      hostId: 'usr_seed_host_01',
      hostName: 'Trần Quốc Bảo',
      title: 'Nhà Gỗ Thông Reo',
      subtitle: 'Căn gỗ ấm cúng giữa đồi thông yên tĩnh, ban công săn mây sáng sớm',
      description:
        'Ẩn mình trên triền đồi thông phường 3 Đà Lạt, Nhà Gỗ Thông Reo được thiết kế theo phong cách tối giản với chất liệu gỗ thông tự nhiên, cửa kính lớn đón trọn ánh nắng sớm và thung lũng sương mù. Có sẵn sân vườn BBQ và bếp đầy đủ dụng cụ.',
      city: 'Đà Lạt',
      address: '24 Đống Đa, Phường 3, TP. Đà Lạt, Lâm Đồng',
      location: { lat: 11.9288, lng: 108.4452 },
      category: 'cabin',
      pricePerNight: 950000,
      cleaningFee: 120000,
      maxGuests: 4,
      bedrooms: 2,
      bathrooms: 2,
      amenities: ['wifi', 'kitchen', 'parking', 'bbq', 'mountain_view', 'workspace'],
      rating: 4.9,
      reviewCount: 2,
      highlightTag: 'Săn mây đẹp nhất',
      coverGradient: 'from-emerald-800 via-teal-700 to-emerald-600',
      coverImageUrl:
        'https://images.unsplash.com/photo-1510798831971-661eb04b3739?auto=format&fit=crop&w=1200&q=80',
      images: [
        'https://images.unsplash.com/photo-1510798831971-661eb04b3739?auto=format&fit=crop&w=1200&q=80',
        'https://images.unsplash.com/photo-1542718610-a1d656d1884c?auto=format&fit=crop&w=1200&q=80',
        'https://images.unsplash.com/photo-1505691938895-1758d7feb511?auto=format&fit=crop&w=1200&q=80',
      ],
      houseRules: [
        'Nhận phòng từ 14:00, trả phòng trước 12:00',
        'Giữ yên tĩnh sau 22:00 để tôn trọng không gian rừng thông',
        'Không hút thuốc trong phòng ngủ',
      ],
      active: true,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'hst_hoian_02',
      slug: 'an-nhien-riverside-villa-hoi-an',
      hostId: 'usr_seed_host_01',
      hostName: 'Trần Quốc Bảo',
      title: 'An Nhiên Riverside Villa',
      subtitle: 'Biệt thự vườn ven sông Thu Bồn có hồ bơi riêng, cách phố cổ 7 phút đi xe đạp',
      description:
        'An Nhiên Riverside Villa mang nét kiến trúc Indochine pha chút hiện đại với tường vàng nắng Hội An, hồ bơi nước mặn riêng tư và khu vườn nhiệt đới xanh mát. Tặng sẵn xe đạp để gia đình thong thả dạo phố cổ.',
      city: 'Hội An',
      address: '88 Nguyễn Tri Phương, Cẩm Nam, Hội An, Quảng Nam',
      location: { lat: 15.8758, lng: 108.3348 },
      category: 'villa',
      pricePerNight: 1850000,
      cleaningFee: 200000,
      maxGuests: 6,
      bedrooms: 3,
      bathrooms: 3,
      amenities: ['wifi', 'pool', 'kitchen', 'ac', 'parking', 'bbq', 'workspace'],
      rating: 5.0,
      reviewCount: 2,
      highlightTag: 'Hồ bơi riêng',
      coverGradient: 'from-amber-700 via-orange-600 to-rose-500',
      coverImageUrl:
        'https://images.unsplash.com/photo-1613490493576-7fde63acd811?auto=format&fit=crop&w=1200&q=80',
      images: [
        'https://images.unsplash.com/photo-1613490493576-7fde63acd811?auto=format&fit=crop&w=1200&q=80',
        'https://images.unsplash.com/photo-1582268611958-ebfd161ef9cf?auto=format&fit=crop&w=1200&q=80',
      ],
      houseRules: [
        'Nhận phòng từ 14:00, trả phòng trước 12:00',
        'Trẻ em sử dụng hồ bơi cần có người lớn giám sát',
      ],
      active: true,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'hst_sapa_03',
      slug: 'may-trang-cloud-house-sapa',
      hostId: 'usr_seed_host_02',
      hostName: 'Lý Thị Mai',
      title: 'Mây Trắng Cloud House',
      subtitle: 'Bungalow kính toàn cảnh thung lũng Mường Hoa & ruộng bậc thang',
      description:
        'Nằm tại bản Tả Van yên bình, Mây Trắng Cloud House có ban công gỗ rộng hướng thẳng thung lũng Mường Hoa. Phòng có hệ thống sưởi ấm, bồn tắm gỗ lá thuốc người Dao Đỏ và phục vụ bữa sáng địa phương.',
      city: 'Sa Pa',
      address: 'Thôn Tả Van Giáy, Xã Tả Van, Thị xã Sa Pa, Lào Cai',
      location: { lat: 22.3016, lng: 103.8931 },
      category: 'bungalow',
      pricePerNight: 1250000,
      cleaningFee: 100000,
      maxGuests: 3,
      bedrooms: 1,
      bathrooms: 1,
      amenities: ['wifi', 'mountain_view', 'parking', 'bbq', 'pet_friendly'],
      rating: 4.8,
      reviewCount: 1,
      highlightTag: 'View ruộng bậc thang',
      coverGradient: 'from-slate-700 via-sky-700 to-cyan-600',
      coverImageUrl:
        'https://images.unsplash.com/photo-1449158743715-0a90ebb6d2d8?auto=format&fit=crop&w=1200&q=80',
      images: [
        'https://images.unsplash.com/photo-1449158743715-0a90ebb6d2d8?auto=format&fit=crop&w=1200&q=80',
        'https://images.unsplash.com/photo-1518780664697-55e3ad937233?auto=format&fit=crop&w=1200&q=80',
      ],
      houseRules: [
        'Nhận phòng từ 14:00, trả phòng trước 12:00',
        'Chào đón thú cưng nhỏ dưới 10kg',
      ],
      active: true,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'hst_phuquoc_04',
      slug: 'gio-bien-sunset-bungalow-phu-quoc',
      hostId: 'usr_seed_host_02',
      hostName: 'Lý Thị Mai',
      title: 'Gió Biển Sunset Bungalow',
      subtitle: 'Bungalow sát biển Ông Lang, ngắm hoàng hôn tím rực ngay từ hiên nhà',
      description:
        'Chỉ cách bãi cát trắng Ông Lang 50 bước chân, Gió Biển Sunset Bungalow mang đến trải nghiệm nghỉ dưỡng nhiệt đới nhẹ nhàng với võng đan tay, hồ bơi vô cực mini và bếp nướng hải sản ngoài trời.',
      city: 'Phú Quốc',
      address: 'Tổ 3, Ấp Ông Lang, Xã Cửa Dương, Phú Quốc, Kiên Giang',
      location: { lat: 10.2698, lng: 103.9277 },
      category: 'bungalow',
      pricePerNight: 1600000,
      cleaningFee: 150000,
      maxGuests: 4,
      bedrooms: 2,
      bathrooms: 2,
      amenities: ['wifi', 'pool', 'ac', 'sea_view', 'bbq', 'parking'],
      rating: 4.9,
      reviewCount: 1,
      highlightTag: 'Sát biển ngắm hoàng hôn',
      coverGradient: 'from-cyan-800 via-teal-600 to-amber-500',
      coverImageUrl:
        'https://images.unsplash.com/photo-1499793983690-e29da59ef1c2?auto=format&fit=crop&w=1200&q=80',
      images: [
        'https://images.unsplash.com/photo-1499793983690-e29da59ef1c2?auto=format&fit=crop&w=1200&q=80',
        'https://images.unsplash.com/photo-1520250497591-112f2f40a3f4?auto=format&fit=crop&w=1200&q=80',
      ],
      houseRules: [
        'Nhận phòng từ 14:00, trả phòng trước 12:00',
        'Không mang cát biển vào phòng ngủ',
      ],
      active: true,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'hst_ninhbinh_05',
      slug: 'tam-coc-lotus-farmstay-ninh-binh',
      hostId: 'usr_seed_host_03',
      hostName: 'Phạm Hoàng Nam',
      title: 'Tam Cốc Lotus Farmstay',
      subtitle: 'Nhà vườn mái lá giữa hồ sen và dãy núi đá vôi Tràng An',
      description:
        'Tam Cốc Lotus Farmstay nằm gọn giữa cánh đồng lúa và đầm sen thơm ngát, cách bến thuyền Tam Cốc 5 phút đạp xe. Không gian mộc mạc với hồ bơi ngoài trời, vườn rau hữu cơ và trà chiều miễn phí.',
      city: 'Ninh Bình',
      address: 'Thôn Văn Lâm, Xã Ninh Hải, Hoa Lư, Ninh Bình',
      location: { lat: 20.2156, lng: 105.9367 },
      category: 'farmstay',
      pricePerNight: 780000,
      cleaningFee: 80000,
      maxGuests: 4,
      bedrooms: 2,
      bathrooms: 1,
      amenities: ['wifi', 'pool', 'ac', 'parking', 'mountain_view', 'pet_friendly'],
      rating: 4.8,
      reviewCount: 1,
      highlightTag: 'Giữa đầm sen Tam Cốc',
      coverGradient: 'from-lime-800 via-emerald-700 to-teal-600',
      coverImageUrl:
        'https://images.unsplash.com/photo-1564013799919-ab600027ffc6?auto=format&fit=crop&w=1200&q=80',
      images: [
        'https://images.unsplash.com/photo-1564013799919-ab600027ffc6?auto=format&fit=crop&w=1200&q=80',
      ],
      houseRules: [
        'Nhận phòng từ 14:00, trả phòng trước 12:00',
        'Miễn phí xe đạp tham quan khu vực Tam Cốc',
      ],
      active: true,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'hst_danang_06',
      slug: 'my-khe-coastal-loft-da-nang',
      hostId: 'usr_seed_host_03',
      hostName: 'Phạm Hoàng Nam',
      title: 'Mỹ Khê Coastal Loft',
      subtitle: 'Căn hộ duplex view biển Mỹ Khê, ban công rộng và bàn làm việc chuẩn Workation',
      description:
        'Nằm trên cung đường Võ Nguyên Giáp sôi động, Mỹ Khê Coastal Loft kết hợp thiết kế Địa Trung Hải tươi sáng với Wi-Fi cáp quang tốc độ cao và bếp đảo tiện nghi — cực kỳ lý tưởng cho nhóm bạn hoặc khách làm việc từ xa.',
      city: 'Đà Nẵng',
      address: '156 Võ Nguyên Giáp, Phước Mỹ, Sơn Trà, Đà Nẵng',
      location: { lat: 16.0604, lng: 108.2463 },
      category: 'apartment',
      pricePerNight: 1100000,
      cleaningFee: 120000,
      maxGuests: 4,
      bedrooms: 2,
      bathrooms: 2,
      amenities: ['wifi', 'kitchen', 'ac', 'sea_view', 'workspace', 'parking'],
      rating: 4.9,
      reviewCount: 1,
      highlightTag: 'Workation view biển',
      coverGradient: 'from-indigo-800 via-slate-700 to-sky-600',
      coverImageUrl:
        'https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?auto=format&fit=crop&w=1200&q=80',
      images: [
        'https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?auto=format&fit=crop&w=1200&q=80',
      ],
      houseRules: [
        'Nhận phòng tự động bằng khóa mật mã 24/7',
        'Không tổ chức tiệc ồn ào sau 22:00',
      ],
      active: true,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'hst_vungtau_07',
      slug: 'hai-au-cliff-villa-vung-tau',
      hostId: 'usr_seed_host_01',
      hostName: 'Trần Quốc Bảo',
      title: 'Hải Âu Cliff Villa',
      subtitle: 'Biệt thự trắng phong cách Santorini trên sườn Núi Nhỏ, hồ bơi tràn bờ ngắm biển',
      description:
        'Hải Âu Cliff Villa sở hữu sân thượng BBQ rộng 80m² nhìn thẳng ra Bãi Trước, 4 phòng ngủ khép kín rộng rãi và phòng khách có bàn bida cùng dàn karaoke gia đình.',
      city: 'Vũng Tàu',
      address: '18 Hải Đăng, Phường 2, TP. Vũng Tàu, Bà Rịa - Vũng Tàu',
      location: { lat: 10.3364, lng: 107.0764 },
      category: 'villa',
      pricePerNight: 3200000,
      cleaningFee: 300000,
      maxGuests: 10,
      bedrooms: 4,
      bathrooms: 4,
      amenities: ['wifi', 'pool', 'kitchen', 'ac', 'parking', 'bbq', 'sea_view'],
      rating: 4.9,
      reviewCount: 0,
      highlightTag: 'Phù hợp nhóm đông',
      coverGradient: 'from-sky-800 via-blue-700 to-indigo-600',
      coverImageUrl:
        'https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?auto=format&fit=crop&w=1200&q=80',
      images: [
        'https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?auto=format&fit=crop&w=1200&q=80',
      ],
      houseRules: [
        'Nhận phòng từ 14:00, trả phòng trước 12:00',
        'Hỗ trợ đặt hải sản tươi sống giao tận nơi',
      ],
      active: true,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'hst_mocchau_08',
      slug: 'doi-che-wooden-house-moc-chau',
      hostId: 'usr_seed_host_02',
      hostName: 'Lý Thị Mai',
      title: 'Đồi Chè Wooden House',
      subtitle: 'Nhà nguyên căn gỗ pơ-mu ấm áp giữa thung lũng mận và đồi chè xanh ngắt',
      description:
        'Thức giấc trong làn sương mỏng cao nguyên Mộc Châu, nhâm nhi ấm trà shan tuyết nóng và ngắm hoa mận nở trắng sân vườn. Nhà có bếp lửa ấm cúng, khu vui chơi trẻ em và bãi đậu ô tô rộng rãi.',
      city: 'Mộc Châu',
      address: 'Tiểu khu Chè Đen, Thị trấn Nông trường Mộc Châu, Sơn La',
      location: { lat: 20.8442, lng: 104.6774 },
      category: 'house',
      pricePerNight: 850000,
      cleaningFee: 100000,
      maxGuests: 5,
      bedrooms: 2,
      bathrooms: 2,
      amenities: ['wifi', 'kitchen', 'parking', 'bbq', 'mountain_view', 'pet_friendly'],
      rating: 4.7,
      reviewCount: 0,
      highlightTag: 'Giữa đồi chè xanh',
      coverGradient: 'from-emerald-900 via-green-700 to-lime-600',
      coverImageUrl:
        'https://images.unsplash.com/photo-1587061949409-02df41d5e562?auto=format&fit=crop&w=1200&q=80',
      images: [
        'https://images.unsplash.com/photo-1587061949409-02df41d5e562?auto=format&fit=crop&w=1200&q=80',
      ],
      houseRules: [
        'Nhận phòng từ 14:00, trả phòng trước 12:00',
        'Hỗ trợ đốt lửa trại sân vườn theo yêu cầu',
      ],
      active: true,
      createdAt: now,
      updatedAt: now,
    },
  ];
}

function buildCatalogHomestays(count, baseTimeMs) {
  const cities = [
    { name: 'Đà Lạt', lat: 11.9404, lng: 108.4583, street: 'Đường Hùng Vương' },
    { name: 'Hội An', lat: 15.8801, lng: 108.338, street: 'Đường Trần Nhân Tông' },
    { name: 'Sa Pa', lat: 22.3364, lng: 103.8438, street: 'Đường Mường Hoa' },
    { name: 'Phú Quốc', lat: 10.2899, lng: 103.984, street: 'Đường Trần Hưng Đạo' },
    { name: 'Ninh Bình', lat: 20.2506, lng: 105.9745, street: 'Khu sinh thái Tràng An' },
    { name: 'Đà Nẵng', lat: 16.0544, lng: 108.2022, street: 'Đường An Thượng' },
    { name: 'Vũng Tàu', lat: 10.346, lng: 107.0843, street: 'Đường Thùy Vân' },
    { name: 'Mộc Châu', lat: 20.8468, lng: 104.642, street: 'Bản Áng' },
    { name: 'Nha Trang', lat: 12.2388, lng: 109.1967, street: 'Đường Phạm Văn Đồng' },
    { name: 'Hạ Long', lat: 20.9599, lng: 107.0425, street: 'Đường Hạ Long' },
  ];
  const categories = ['cabin', 'villa', 'bungalow', 'apartment', 'farmstay', 'house'];
  const prefixes = [
    'Tổ Ấm',
    'Góc Bình Yên',
    'Nhà Vườn',
    'Mộc Miên',
    'Sương Mai',
    'Nắng Sớm',
    'Lá Xanh',
    'Cỏ May',
    'Hương Quế',
    'An Lành',
  ];
  const gradients = [
    'from-emerald-800 via-teal-700 to-emerald-600',
    'from-amber-700 via-orange-600 to-rose-500',
    'from-slate-700 via-sky-700 to-cyan-600',
    'from-cyan-800 via-teal-600 to-amber-500',
    'from-lime-800 via-emerald-700 to-teal-600',
    'from-indigo-800 via-slate-700 to-sky-600',
  ];
  const hosts = [
    { id: 'usr_seed_host_01', name: 'Trần Quốc Bảo' },
    { id: 'usr_seed_host_02', name: 'Lý Thị Mai' },
    { id: 'usr_seed_host_03', name: 'Phạm Hoàng Nam' },
  ];
  const tags = [
    'Yêu thích',
    'Mới nâng cấp',
    'Giá tốt cuối tuần',
    'Yên tĩnh',
    'View đẹp',
  ];

  const list = [];
  for (let i = 1; i <= count; i++) {
    const city = cities[(i - 1) % cities.length];
    const category = categories[(i - 1) % categories.length];
    const prefix = prefixes[(i - 1) % prefixes.length];
    const host = hosts[(i - 1) % hosts.length];
    const code = String(i).padStart(3, '0');
    const createdAt = new Date(baseTimeMs - i * 3600_000).toISOString();
    const jitterLat = (((i * 17) % 40) - 20) * 0.0012;
    const jitterLng = (((i * 23) % 40) - 20) * 0.0012;
    const isCoastal = ['Phú Quốc', 'Đà Nẵng', 'Vũng Tàu', 'Nha Trang', 'Hạ Long'].includes(
      city.name
    );

    list.push({
      id: `hst_cat_${code}`,
      slug: `anstay-${category}-${code}`,
      hostId: host.id,
      hostName: host.name,
      title: `${prefix} ${city.name} #${code}`,
      subtitle: `Không gian nghỉ dưỡng ${category} ấm cúng, đầy đủ tiện nghi tại ${city.name}`,
      description: `Căn ${category} được chăm chút tỉ mỉ theo phong cách nghỉ dưỡng bản địa tại ${city.name}. Không gian thoáng sáng, sạch sẽ, thuận tiện di chuyển tới các điểm tham quan nổi tiếng và khu ẩm thực địa phương.`,
      city: city.name,
      address: `${10 + (i % 180)} ${city.street}, ${city.name}`,
      location: {
        lat: Number((city.lat + jitterLat).toFixed(5)),
        lng: Number((city.lng + jitterLng).toFixed(5)),
      },
      category,
      pricePerNight: 550000 + ((i * 75000) % 2400000),
      cleaningFee: 80000 + (i % 3) * 40000,
      maxGuests: 2 + (i % 7),
      bedrooms: 1 + (i % 4),
      bathrooms: 1 + (i % 3),
      amenities: [
        'wifi',
        'ac',
        'kitchen',
        ...(i % 2 === 0 ? ['parking', 'bbq'] : ['workspace']),
        ...(isCoastal ? ['sea_view'] : ['mountain_view']),
        ...(i % 4 === 0 ? ['pool'] : []),
      ],
      rating: Number((4.4 + ((i % 7) * 0.1)).toFixed(1)),
      reviewCount: (i % 18) + 1,
      highlightTag: tags[i % tags.length],
      coverGradient: gradients[i % gradients.length],
      images: [],
      houseRules: [
        'Nhận phòng từ 14:00, trả phòng trước 12:00',
        'Không hút thuốc trong phòng ngủ',
      ],
      active: true,
      createdAt,
      updatedAt: createdAt,
    });
  }
  return list;
}

async function upsertMany(collection, docs, keyField = 'id') {
  if (!docs.length) return 0;
  const ops = docs.map((doc) => ({
    updateOne: {
      filter: { [keyField]: doc[keyField] },
      update: { $set: doc },
      upsert: true,
    },
  }));
  await collection.bulkWrite(ops, { ordered: false });
  return docs.length;
}

async function main() {
  const mongoUri =
    process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/anstay';

  const conn = await mongoose
    .createConnection(mongoUri, { serverSelectionTimeoutMS: 10000 })
    .asPromise();

  try {
    const now = new Date().toISOString();
    const nowMs = Date.now();
    const seedPassHash = hashPassword('AnStay@2026');

    // 1. Sample non-admin Users (Hosts & Guests only — never touches any ADMIN account)
    const users = [
      {
        id: 'usr_seed_host_01',
        username: 'baotran_host',
        normalizedUsername: 'baotran_host',
        fullName: 'Trần Quốc Bảo',
        email: 'baotran.host@anstay.vn',
        normalizedEmail: 'baotran.host@anstay.vn',
        passwordHash: seedPassHash,
        role: 'HOST',
        oauthAccounts: [],
        createdAt: now,
        updatedAt: now,
      },
      {
        id: 'usr_seed_host_02',
        username: 'maile_host',
        normalizedUsername: 'maile_host',
        fullName: 'Lý Thị Mai',
        email: 'maile.host@anstay.vn',
        normalizedEmail: 'maile.host@anstay.vn',
        passwordHash: seedPassHash,
        role: 'HOST',
        oauthAccounts: [],
        createdAt: now,
        updatedAt: now,
      },
      {
        id: 'usr_seed_host_03',
        username: 'nampham_host',
        normalizedUsername: 'nampham_host',
        fullName: 'Phạm Hoàng Nam',
        email: 'nampham.host@anstay.vn',
        normalizedEmail: 'nampham.host@anstay.vn',
        passwordHash: seedPassHash,
        role: 'HOST',
        oauthAccounts: [],
        createdAt: now,
        updatedAt: now,
      },
      {
        id: 'usr_seed_guest_01',
        username: 'minhanh_guest',
        normalizedUsername: 'minhanh_guest',
        fullName: 'Nguyễn Minh Anh',
        email: 'minhanh.guest@anstay.vn',
        normalizedEmail: 'minhanh.guest@anstay.vn',
        passwordHash: seedPassHash,
        role: 'GUEST',
        oauthAccounts: [],
        createdAt: now,
        updatedAt: now,
      },
      {
        id: 'usr_seed_guest_02',
        username: 'thanhha_guest',
        normalizedUsername: 'thanhha_guest',
        fullName: 'Lê Thanh Hà',
        email: 'thanhha.guest@anstay.vn',
        normalizedEmail: 'thanhha.guest@anstay.vn',
        passwordHash: seedPassHash,
        role: 'GUEST',
        oauthAccounts: [],
        createdAt: now,
        updatedAt: now,
      },
    ];

    // 2. Homestays: 8 curated showcase + 202 regional catalog = 210 items (>=200 for pagination)
    const curated = buildCuratedHomestays(now);
    const catalog = buildCatalogHomestays(202, nowMs - 86_400_000);
    const homestays = [...curated, ...catalog];

    // 3. Bookings (covering PAID, PAY_AT_PROPERTY, UNPAID, REFUNDED)
    const bookings = [
      {
        id: 'bkg_seed_001',
        bookingCode: 'AS-2026-DL001',
        homestayId: 'hst_dalat_01',
        homestayTitle: 'Nhà Gỗ Thông Reo',
        homestayCity: 'Đà Lạt',
        homestayGradient: 'from-emerald-800 via-teal-700 to-emerald-600',
        hostId: 'usr_seed_host_01',
        guestId: 'usr_seed_guest_01',
        guestName: 'Nguyễn Minh Anh',
        guestPhone: '0901234567',
        checkIn: daysFromNowIsoDate(7),
        checkOut: daysFromNowIsoDate(9),
        checkInTime: '14:30',
        guests: 2,
        note: 'Nhờ chuẩn bị thêm bộ bếp nướng BBQ buổi tối.',
        status: 'CONFIRMED',
        paymentStatus: 'PAID',
        paymentMethod: 'VIETQR',
        paymentId: 'pay_seed_001',
        paidAt: now,
        pricing: {
          nights: 2,
          pricePerNight: 950000,
          subtotal: 1900000,
          cleaningFee: 120000,
          serviceFee: 152000,
          totalPrice: 2172000,
          currency: 'VND',
        },
        createdAt: now,
        updatedAt: now,
      },
      {
        id: 'bkg_seed_002',
        bookingCode: 'AS-2026-HA002',
        homestayId: 'hst_hoian_02',
        homestayTitle: 'An Nhiên Riverside Villa',
        homestayCity: 'Hội An',
        homestayGradient: 'from-amber-700 via-orange-600 to-rose-500',
        hostId: 'usr_seed_host_01',
        guestId: 'usr_seed_guest_02',
        guestName: 'Lê Thanh Hà',
        guestPhone: '0912345678',
        checkIn: daysFromNowIsoDate(12),
        checkOut: daysFromNowIsoDate(14),
        checkInTime: '15:00',
        guests: 4,
        note: 'Gia đình có 2 bé nhỏ, nhờ hỗ trợ xe đạp ghế trẻ em.',
        status: 'PENDING',
        paymentStatus: 'PAY_AT_PROPERTY',
        paymentMethod: 'CASH_ON_ARRIVAL',
        paymentId: 'pay_seed_002',
        pricing: {
          nights: 2,
          pricePerNight: 1850000,
          subtotal: 3700000,
          cleaningFee: 200000,
          serviceFee: 296000,
          totalPrice: 4196000,
          currency: 'VND',
        },
        createdAt: now,
        updatedAt: now,
      },
      {
        id: 'bkg_seed_003',
        bookingCode: 'AS-2026-SP003',
        homestayId: 'hst_sapa_03',
        homestayTitle: 'Mây Trắng Cloud House',
        homestayCity: 'Sa Pa',
        homestayGradient: 'from-slate-700 via-sky-700 to-cyan-600',
        hostId: 'usr_seed_host_02',
        guestId: 'usr_seed_guest_01',
        guestName: 'Nguyễn Minh Anh',
        guestPhone: '0901234567',
        checkIn: daysFromNowIsoDate(18),
        checkOut: daysFromNowIsoDate(20),
        checkInTime: '14:00',
        guests: 2,
        status: 'CONFIRMED',
        paymentStatus: 'PAID',
        paymentMethod: 'MOMO',
        paymentId: 'pay_seed_003',
        paidAt: now,
        pricing: {
          nights: 2,
          pricePerNight: 1250000,
          subtotal: 2500000,
          cleaningFee: 100000,
          serviceFee: 200000,
          totalPrice: 2800000,
          currency: 'VND',
        },
        createdAt: now,
        updatedAt: now,
      },
    ];

    // 4. Payments
    const payments = [
      {
        id: 'pay_seed_001',
        transactionCode: 'PAY-2026-DL001',
        bookingId: 'bkg_seed_001',
        bookingCode: 'AS-2026-DL001',
        homestayId: 'hst_dalat_01',
        homestayTitle: 'Nhà Gỗ Thông Reo',
        guestId: 'usr_seed_guest_01',
        guestName: 'Nguyễn Minh Anh',
        hostId: 'usr_seed_host_01',
        amount: 2172000,
        currency: 'VND',
        method: 'VIETQR',
        status: 'PAID',
        paidAt: now,
        vietQr: {
          bankCode: 'MB',
          bankName: 'Ngân hàng TMCP Quân Đội (MB Bank)',
          accountNumber: '090123456789',
          accountName: 'CONG TY TNHH ANSTAY',
          amount: 2172000,
          transferContent: 'ANSTAY AS-2026-DL001',
          qrImageUrl:
            'https://img.vietqr.io/image/MB-090123456789-compact2.png?amount=2172000&addInfo=ANSTAY%20AS-2026-DL001&accountName=CONG%20TY%20TNHH%20ANSTAY',
        },
        createdAt: now,
        updatedAt: now,
      },
      {
        id: 'pay_seed_002',
        transactionCode: 'PAY-2026-HA002',
        bookingId: 'bkg_seed_002',
        bookingCode: 'AS-2026-HA002',
        homestayId: 'hst_hoian_02',
        homestayTitle: 'An Nhiên Riverside Villa',
        guestId: 'usr_seed_guest_02',
        guestName: 'Lê Thanh Hà',
        hostId: 'usr_seed_host_01',
        amount: 4196000,
        currency: 'VND',
        method: 'CASH_ON_ARRIVAL',
        status: 'PAY_AT_PROPERTY',
        createdAt: now,
        updatedAt: now,
      },
      {
        id: 'pay_seed_003',
        transactionCode: 'PAY-2026-SP003',
        bookingId: 'bkg_seed_003',
        bookingCode: 'AS-2026-SP003',
        homestayId: 'hst_sapa_03',
        homestayTitle: 'Mây Trắng Cloud House',
        guestId: 'usr_seed_guest_01',
        guestName: 'Nguyễn Minh Anh',
        hostId: 'usr_seed_host_02',
        amount: 2800000,
        currency: 'VND',
        method: 'MOMO',
        status: 'PAID',
        paidAt: now,
        wallet: {
          provider: 'MOMO',
          walletName: 'Ví MoMo',
          partnerOrderId: 'MOMO-AS-2026-SP003',
          amount: 2800000,
          description: 'Thanh toán đặt phòng AnStay AS-2026-SP003',
          sandboxNote: 'Môi trường Sandbox mô phỏng giao dịch Ví MoMo.',
        },
        createdAt: now,
        updatedAt: now,
      },
    ];

    // 5. Reviews
    const reviews = [
      {
        id: 'rev_seed_001',
        homestayId: 'hst_dalat_01',
        homestayTitle: 'Nhà Gỗ Thông Reo',
        guestId: 'usr_seed_guest_01',
        guestName: 'Nguyễn Minh Anh',
        overallRating: 5.0,
        criteria: { cleanliness: 5, location: 5, communication: 5, value: 5 },
        comment:
          'Căn nhà gỗ thơm mùi thông, sạch sẽ và ấm cúng. Sáng ngồi ban công săn mây uống cà phê cực kỳ thư giãn.',
        hostReply: {
          hostId: 'usr_seed_host_01',
          hostName: 'Trần Quốc Bảo',
          content:
            'Cảm ơn Minh Anh đã ghé thăm Nhà Gỗ Thông Reo! Rất mong được đón bạn quay lại Đà Lạt vào dịp gần nhất.',
          repliedAt: new Date(nowMs - 86_400_000).toISOString(),
        },
        createdAt: new Date(nowMs - 3 * 86_400_000).toISOString(),
        updatedAt: new Date(nowMs - 86_400_000).toISOString(),
      },
      {
        id: 'rev_seed_002',
        homestayId: 'hst_dalat_01',
        homestayTitle: 'Nhà Gỗ Thông Reo',
        guestId: 'usr_seed_guest_02',
        guestName: 'Lê Thanh Hà',
        overallRating: 4.8,
        criteria: { cleanliness: 5, location: 4, communication: 5, value: 5 },
        comment:
          'Không gian yên tĩnh, bếp đầy đủ gia vị và dụng cụ nấu ăn. Đáng tiền cho kỳ nghỉ cuối tuần.',
        createdAt: new Date(nowMs - 5 * 86_400_000).toISOString(),
        updatedAt: new Date(nowMs - 5 * 86_400_000).toISOString(),
      },
      {
        id: 'rev_seed_003',
        homestayId: 'hst_hoian_02',
        homestayTitle: 'An Nhiên Riverside Villa',
        guestId: 'usr_seed_guest_01',
        guestName: 'Nguyễn Minh Anh',
        overallRating: 5.0,
        criteria: { cleanliness: 5, location: 5, communication: 5, value: 5 },
        comment:
          'Hồ bơi nước mặn siêu sạch, chiều đạp xe ra phố cổ chỉ vài phút rất tiện cho cả gia đình.',
        createdAt: new Date(nowMs - 4 * 86_400_000).toISOString(),
        updatedAt: new Date(nowMs - 4 * 86_400_000).toISOString(),
      },
      {
        id: 'rev_seed_004',
        homestayId: 'hst_sapa_03',
        homestayTitle: 'Mây Trắng Cloud House',
        guestId: 'usr_seed_guest_02',
        guestName: 'Lê Thanh Hà',
        overallRating: 4.8,
        criteria: { cleanliness: 5, location: 5, communication: 5, value: 4 },
        comment:
          'Mở rèm buổi sáng thấy mây bay ngang cửa kính, bồn tắm lá thuốc người Dao rất thư giãn.',
        createdAt: new Date(nowMs - 2 * 86_400_000).toISOString(),
        updatedAt: new Date(nowMs - 2 * 86_400_000).toISOString(),
      },
    ];

    // 6. Conversations, Messages & Notifications
    const conversations = [
      {
        id: 'conv_seed_001',
        homestayId: 'hst_dalat_01',
        homestayTitle: 'Nhà Gỗ Thông Reo',
        participants: [
          { userId: 'usr_seed_guest_01', name: 'Nguyễn Minh Anh', role: 'GUEST' },
          { userId: 'usr_seed_host_01', name: 'Trần Quốc Bảo', role: 'HOST' },
        ],
        lastMessagePreview:
          'Dạ anh chuẩn bị sẵn bếp than BBQ cho gia đình mình vào buổi tối nhé!',
        lastMessageAt: new Date(nowMs - 1800_000).toISOString(),
        createdAt: new Date(nowMs - 7200_000).toISOString(),
      },
    ];

    const messages = [
      {
        id: 'msg_seed_001',
        conversationId: 'conv_seed_001',
        senderId: 'usr_seed_guest_01',
        senderName: 'Nguyễn Minh Anh',
        content:
          'Chào anh Bảo, Nhà Gỗ Thông Reo có sẵn bếp nướng BBQ ngoài sân vườn không ạ?',
        createdAt: new Date(nowMs - 3600_000).toISOString(),
      },
      {
        id: 'msg_seed_002',
        conversationId: 'conv_seed_001',
        senderId: 'usr_seed_host_01',
        senderName: 'Trần Quốc Bảo',
        content:
          'Dạ anh chuẩn bị sẵn bếp than BBQ cho gia đình mình vào buổi tối nhé!',
        createdAt: new Date(nowMs - 1800_000).toISOString(),
      },
    ];

    const notifications = [
      {
        id: 'noti_seed_001',
        userId: 'usr_seed_guest_01',
        type: 'PAYMENT_SUCCESS',
        title: 'Thanh toán thành công AS-2026-DL001',
        message:
          'Đã thanh toán 2,172,000đ qua VietQR cho Nhà Gỗ Thông Reo. Đơn đặt phòng đã được xác nhận.',
        link: '/bookings',
        read: false,
        createdAt: new Date(nowMs - 3600_000).toISOString(),
      },
      {
        id: 'noti_seed_002',
        userId: 'usr_seed_host_01',
        type: 'NEW_REVIEW',
        title: 'Đánh giá 5★ mới cho Nhà Gỗ Thông Reo',
        message:
          'Nguyễn Minh Anh vừa để lại đánh giá 5 sao cho không gian nghỉ dưỡng của bạn.',
        link: '/homestays/hst_dalat_01',
        read: false,
        createdAt: new Date(nowMs - 7200_000).toISOString(),
      },
    ];

    const uCount = await upsertMany(conn.collection('users'), users);
    const hCount = await upsertMany(conn.collection('homestays'), homestays);
    const bCount = await upsertMany(conn.collection('bookings'), bookings);
    const pCount = await upsertMany(conn.collection('payments'), payments);
    const rCount = await upsertMany(conn.collection('reviews'), reviews);
    const cCount = await upsertMany(
      conn.collection('conversations'),
      conversations
    );
    const mCount = await upsertMany(conn.collection('messages'), messages);
    const nCount = await upsertMany(
      conn.collection('notifications'),
      notifications
    );

    console.log('Seed MongoDB thành công (không ảnh hưởng tài khoản ADMIN):');
    console.log(`- users (HOST/GUEST): ${uCount}`);
    console.log(`- homestays: ${hCount} (8 nổi bật + 202 danh mục phân trang)`);
    console.log(`- bookings: ${bCount}`);
    console.log(`- payments: ${pCount}`);
    console.log(`- reviews: ${rCount}`);
    console.log(`- conversations: ${cCount}, messages: ${mCount}`);
    console.log(`- notifications: ${nCount}`);
  } finally {
    await conn.close();
  }
}

main().catch((err) => {
  console.error('Lỗi khi tạo dữ liệu mẫu trong MongoDB:', err.message);
  process.exit(1);
});
