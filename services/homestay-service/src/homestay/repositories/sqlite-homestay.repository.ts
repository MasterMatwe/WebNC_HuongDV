import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { randomUUID } from 'crypto';
import { Homestay } from '@homestay/shared-types';
import { SqliteMap } from '@homestay/shared-database';
import {
  CreateHomestayRecordInput,
  IHomestayRepository,
} from './homestay.repository.interface';

const GRADIENTS = [
  'from-emerald-800 via-teal-700 to-emerald-600',
  'from-amber-700 via-orange-600 to-rose-500',
  'from-slate-700 via-sky-700 to-cyan-600',
  'from-cyan-800 via-teal-600 to-amber-500',
  'from-lime-800 via-emerald-700 to-teal-600',
  'from-indigo-800 via-slate-700 to-sky-600',
];

@Injectable()
export class SqliteHomestayRepository
  implements IHomestayRepository, OnModuleInit
{
  private readonly logger = new Logger(SqliteHomestayRepository.name);
  private readonly store = new SqliteMap<Homestay>(
    'homestays',
    ['slug', 'hostId', 'city', 'active', 'createdAt'],
    ['slug'],
    ['active']
  );

  onModuleInit(): void {
    this.seedInitialHomestays();
  }

  getDriverName(): string {
    return 'SQLite';
  }

  async findAllActive(): Promise<Homestay[]> {
    return Array.from(this.store.values()).filter((h) => h.active);
  }

  async findByHostId(hostId: string): Promise<Homestay[]> {
    return Array.from(this.store.values()).filter((h) => h.hostId === hostId);
  }

  async findByIdOrSlug(idOrSlug: string): Promise<Homestay | null> {
    const direct = this.store.get(idOrSlug);
    if (direct) return direct;
    for (const item of this.store.values()) {
      if (item.slug === idOrSlug) return item;
    }
    return null;
  }

  async create(input: CreateHomestayRecordInput): Promise<Homestay> {
    const now = new Date().toISOString();
    const id = `hst_${randomUUID().slice(0, 10)}`;
    const slugBase = input.title
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 48);

    const cleanImages = Array.isArray(input.images)
      ? input.images.filter((url) => typeof url === 'string' && url.trim().length > 0)
      : [];
    const resolvedCover =
      input.coverImageUrl && cleanImages.includes(input.coverImageUrl)
        ? input.coverImageUrl
        : input.coverImageUrl || cleanImages[0] || undefined;

    const record: Homestay = {
      id,
      slug: `${slugBase}-${id.slice(-4)}`,
      hostId: input.hostId,
      hostName: input.hostName,
      title: input.title,
      subtitle: input.subtitle,
      description: input.description,
      city: input.city,
      address: input.address,
      location: input.location,
      category: input.category,
      pricePerNight: input.pricePerNight,
      cleaningFee: input.cleaningFee,
      maxGuests: input.maxGuests,
      bedrooms: input.bedrooms,
      bathrooms: input.bathrooms,
      amenities: input.amenities,
      rating: 5.0,
      reviewCount: 0,
      highlightTag: input.highlightTag || 'Mới đăng',
      coverGradient: GRADIENTS[this.store.size % GRADIENTS.length],
      coverImageUrl: resolvedCover,
      images: cleanImages,
      houseRules: input.houseRules,
      active: true,
      createdAt: now,
      updatedAt: now,
    };

    this.store.set(id, record);
    return record;
  }

  async update(id: string, patch: Partial<Homestay>): Promise<Homestay | null> {
    const existing = this.store.get(id);
    if (!existing) return null;
    const updated: Homestay = {
      ...existing,
      ...patch,
      id: existing.id,
      hostId: existing.hostId,
      updatedAt: new Date().toISOString(),
    };
    this.store.set(id, updated);
    return updated;
  }

  async delete(id: string): Promise<boolean> {
    return this.store.delete(id);
  }

  async count(): Promise<number> {
    return this.store.size;
  }

  private seedInitialHomestays(): void {
    if (this.store.size > 0) return;

    const now = new Date().toISOString();
    const seeds: Homestay[] = [
      {
        id: 'hst_dalat_01',
        slug: 'nha-go-thong-reo-da-lat',
        hostId: 'usr_demo_host_01',
        hostName: 'Trần Quốc Bảo',
        title: 'Nhà Gỗ Thông Reo',
        subtitle: 'Căn gỗ ấm cúng giữa đồi thông yên tĩnh, ban công săn mây sáng sớm',
        description:
          'Nằm trên triền đồi cách trung tâm Đà Lạt chỉ 10 phút di chuyển, Nhà Gỗ Thông Reo mang phong cách Bắc Âu kết hợp gỗ thông tự nhiên. Phòng khách rộng có lò sưởi, bếp đủ dụng cụ nấu lẩu nướng BBQ ngoài sân vườn và góc làm việc nhìn thẳng ra thung lũng.',
        city: 'Đà Lạt',
        address: 'Đường Đống Đa, Phường 3, TP. Đà Lạt, Lâm Đồng',
        location: { lat: 11.9267, lng: 108.4455 },
        category: 'cabin',
        pricePerNight: 950000,
        cleaningFee: 120000,
        maxGuests: 4,
        bedrooms: 2,
        bathrooms: 2,
        amenities: ['wifi', 'kitchen', 'parking', 'bbq', 'mountain_view', 'workspace'],
        rating: 4.92,
        reviewCount: 68,
        highlightTag: 'View rừng thông',
        coverGradient: 'from-emerald-800 via-teal-700 to-emerald-600',
        houseRules: [
          'Nhận phòng từ 14:00, trả phòng trước 12:00',
          'Giữ yên tĩnh khu vực sân vườn sau 22:00',
          'Hỗ trợ tổ chức tiệc BBQ sân vườn theo yêu cầu',
        ],
        active: true,
        createdAt: now,
        updatedAt: now,
      },
      {
        id: 'hst_hoian_02',
        slug: 'an-nhien-riverside-villa-hoi-an',
        hostId: 'usr_demo_host_01',
        hostName: 'Trần Quốc Bảo',
        title: 'An Nhiên Riverside Villa',
        subtitle: 'Biệt thự sân vườn có hồ bơi riêng, cách phố cổ Hội An 5 phút đạp xe',
        description:
          'An Nhiên Riverside Villa sở hữu hồ bơi nước ngọt riêng biệt, không gian mở đón gió sông Thu Bồn cùng kiến trúc mái ngói truyền thống. Miễn phí xe đạp dạo phố cổ, phòng bếp lớn cho gia đình hoặc nhóm bạn 6 người.',
        city: 'Hội An',
        address: 'Cẩm Thanh, TP. Hội An, Quảng Nam',
        location: { lat: 15.8758, lng: 108.3621 },
        category: 'villa',
        pricePerNight: 1450000,
        cleaningFee: 150000,
        maxGuests: 6,
        bedrooms: 3,
        bathrooms: 3,
        amenities: ['wifi', 'pool', 'kitchen', 'ac', 'parking', 'bbq'],
        rating: 4.96,
        reviewCount: 112,
        highlightTag: 'Hồ bơi riêng',
        coverGradient: 'from-amber-700 via-orange-600 to-rose-500',
        houseRules: [
          'Nhận phòng từ 14:00, trả phòng trước 12:00',
          'Miễn phí 4 xe đạp tham quan phố cổ',
          'Không mang thú cưng xuống khu vực hồ bơi',
        ],
        active: true,
        createdAt: now,
        updatedAt: now,
      },
      {
        id: 'hst_sapa_03',
        slug: 'may-trang-cloud-house-sa-pa',
        hostId: 'usr_demo_host_01',
        hostName: 'Trần Quốc Bảo',
        title: 'Mây Trắng Cloud House',
        subtitle: 'Bungalow kính toàn cảnh thung lũng Mường Hoa, lý tưởng cho cặp đôi',
        description:
          'Thức dậy giữa biển mây tại bản Tả Van, Mây Trắng Cloud House có cửa kính tràn viền 180 độ nhìn xuống ruộng bậc thang. Trang bị điều hòa 2 chiều, máy sưởi, bồn tắm gỗ pơ mu và trà nóng miễn phí.',
        city: 'Sa Pa',
        address: 'Bản Tả Van, Thị xã Sa Pa, Lào Cai',
        location: { lat: 22.3016, lng: 103.8965 },
        category: 'bungalow',
        pricePerNight: 820000,
        cleaningFee: 80000,
        maxGuests: 2,
        bedrooms: 1,
        bathrooms: 1,
        amenities: ['wifi', 'ac', 'mountain_view', 'parking'],
        rating: 4.89,
        reviewCount: 54,
        highlightTag: 'Săn mây sáng sớm',
        coverGradient: 'from-slate-700 via-sky-700 to-cyan-600',
        houseRules: [
          'Nhận phòng từ 14:00, trả phòng trước 11:30',
          'Bao gồm bữa sáng địa phương cho 2 khách',
        ],
        active: true,
        createdAt: now,
        updatedAt: now,
      },
      {
        id: 'hst_phuquoc_04',
        slug: 'nang-bien-bungalow-phu-quoc',
        hostId: 'usr_demo_host_01',
        hostName: 'Trần Quốc Bảo',
        title: 'Nắng Biển Bungalow',
        subtitle: 'Bungalow sát biển ngắm hoàng hôn rực rỡ, vài bước chân ra cát trắng',
        description:
          'Tọa lạc tại khu vực Ông Lang yên bình, Nắng Biển Bungalow mang hơi thở nhiệt đới với mái lá, hiên nhà rộng và hồ bơi chung view biển. Thích hợp cho kỳ nghỉ thư giãn tránh xa ồn ào đô thị.',
        city: 'Phú Quốc',
        address: 'Bãi Ông Lang, Cửa Dương, TP. Phú Quốc, Kiên Giang',
        location: { lat: 10.2709, lng: 103.9277 },
        category: 'bungalow',
        pricePerNight: 1150000,
        cleaningFee: 100000,
        maxGuests: 4,
        bedrooms: 2,
        bathrooms: 2,
        amenities: ['wifi', 'pool', 'ac', 'sea_view', 'parking'],
        rating: 4.91,
        reviewCount: 83,
        highlightTag: 'Sát bãi biển',
        coverGradient: 'from-cyan-800 via-teal-600 to-amber-500',
        houseRules: [
          'Nhận phòng từ 14:00, trả phòng trước 12:00',
          'Hỗ trợ đặt xe đón tiễn sân bay Phú Quốc',
        ],
        active: true,
        createdAt: now,
        updatedAt: now,
      },
      {
        id: 'hst_ninhbinh_05',
        slug: 'sen-xanh-farmstay-ninh-binh',
        hostId: 'usr_demo_host_01',
        hostName: 'Trần Quốc Bảo',
        title: 'Sen Xanh Farmstay',
        subtitle: 'Nhà vườn bên đầm sen và núi đá vôi Tràng An, thân thiện thú cưng',
        description:
          'Không gian xanh mướt rộng 2.000m² nằm ngay gần Tam Cốc — Bích Động. Du khách có thể câu cá, nướng BBQ dưới tán cây, đạp xe qua cánh đồng lúa và tận hưởng không khí trong lành cùng thú cưng.',
        city: 'Ninh Bình',
        address: 'Ninh Hải, Hoa Lư, Ninh Bình',
        location: { lat: 20.2156, lng: 105.9369 },
        category: 'farmstay',
        pricePerNight: 750000,
        cleaningFee: 80000,
        maxGuests: 5,
        bedrooms: 2,
        bathrooms: 2,
        amenities: ['wifi', 'kitchen', 'ac', 'parking', 'bbq', 'mountain_view', 'pet_friendly'],
        rating: 4.87,
        reviewCount: 41,
        highlightTag: 'Thân thiện thú cưng',
        coverGradient: 'from-lime-800 via-emerald-700 to-teal-600',
        houseRules: [
          'Nhận phòng từ 13:30, trả phòng trước 12:00',
          'Chào đón thú cưng (vui lòng báo trước khi đặt)',
        ],
        active: true,
        createdAt: now,
        updatedAt: now,
      },
      {
        id: 'hst_danang_06',
        slug: 'my-khe-sunlight-studio-da-nang',
        hostId: 'usr_demo_host_01',
        hostName: 'Trần Quốc Bảo',
        title: 'Mỹ Khê Sunlight Apartment',
        subtitle: 'Căn hộ hiện đại có bàn làm việc & Wi-Fi tốc độ cao, cách biển Mỹ Khê 300m',
        description:
          'Được thiết kế tối ưu cho khách đi công tác kết hợp nghỉ dưỡng (workation) và gia đình nhỏ. Ban công thoáng gió biển, bếp từ đầy đủ, máy giặt riêng và góc làm việc chuẩn ergonomic.',
        city: 'Đà Nẵng',
        address: 'Đường Võ Nguyên Giáp, Sơn Trà, Đà Nẵng',
        location: { lat: 16.0604, lng: 108.2469 },
        category: 'apartment',
        pricePerNight: 680000,
        cleaningFee: 70000,
        maxGuests: 3,
        bedrooms: 1,
        bathrooms: 1,
        amenities: ['wifi', 'kitchen', 'ac', 'sea_view', 'workspace'],
        rating: 4.85,
        reviewCount: 95,
        highlightTag: 'Chuẩn Workation',
        coverGradient: 'from-blue-800 via-cyan-700 to-sky-500',
        houseRules: [
          'Tự nhận phòng 24/7 bằng khóa thông minh',
          'Không hút thuốc trong căn hộ',
        ],
        active: true,
        createdAt: now,
        updatedAt: now,
      },
      {
        id: 'hst_dalat_07',
        slug: 'vuon-hoa-cuc-house-da-lat',
        hostId: 'usr_demo_host_01',
        hostName: 'Trần Quốc Bảo',
        title: 'Vườn Hoa Cúc Nguyên Căn',
        subtitle: 'Nhà nguyên căn sân vườn rộng cho đại gia đình hoặc nhóm bạn 8 người',
        description:
          'Căn nhà 4 phòng ngủ ngập tràn ánh sáng với khoảng sân trồng hoa cúc họa mi và khu vực nướng BBQ có mái che. Chỗ đậu xe ô tô 16 chỗ ngay trước cổng, gần hồ Tuyền Lâm.',
        city: 'Đà Lạt',
        address: 'Khu vực Hồ Tuyền Lâm, Phường 4, TP. Đà Lạt, Lâm Đồng',
        location: { lat: 11.9041, lng: 108.4316 },
        category: 'house',
        pricePerNight: 1850000,
        cleaningFee: 200000,
        maxGuests: 8,
        bedrooms: 4,
        bathrooms: 4,
        amenities: ['wifi', 'kitchen', 'parking', 'bbq', 'mountain_view', 'pet_friendly'],
        rating: 4.94,
        reviewCount: 37,
        highlightTag: 'Nguyên căn nhóm đông',
        coverGradient: 'from-amber-800 via-yellow-700 to-emerald-700',
        houseRules: [
          'Nhận phòng từ 14:00, trả phòng trước 12:00',
          'Chỗ đậu xe miễn phí cho tối đa 2 xe ô tô',
        ],
        active: true,
        createdAt: now,
        updatedAt: now,
      },
      {
        id: 'hst_vungtau_08',
        slug: 'bai-sau-pearl-villa-vung-tau',
        hostId: 'usr_demo_host_01',
        hostName: 'Trần Quốc Bảo',
        title: 'Bãi Sau Pearl Villa',
        subtitle: 'Villa hồ bơi rộng rãi cách biển Bãi Sau 5 phút đi bộ, khu BBQ ngoài trời',
        description:
          'Lựa chọn hoàn hảo cho kỳ nghỉ cuối tuần từ TP.HCM. Villa có hồ bơi lớn, phòng sinh hoạt chung rộng, bếp đầy đủ gia vị và khu tiệc tối ngoài trời riêng tư.',
        city: 'Vũng Tàu',
        address: 'Đường Thùy Vân, Phường Thắng Tam, TP. Vũng Tàu',
        location: { lat: 10.3364, lng: 107.0928 },
        category: 'villa',
        pricePerNight: 2200000,
        cleaningFee: 250000,
        maxGuests: 10,
        bedrooms: 4,
        bathrooms: 5,
        amenities: ['wifi', 'pool', 'kitchen', 'ac', 'parking', 'bbq', 'sea_view'],
        rating: 4.9,
        reviewCount: 74,
        highlightTag: 'Cuối tuần lý tưởng',
        coverGradient: 'from-indigo-800 via-sky-700 to-teal-600',
        houseRules: [
          'Nhận phòng từ 14:00, trả phòng trước 12:00',
          'Không sử dụng loa công suất lớn sau 22:00',
        ],
        active: true,
        createdAt: now,
        updatedAt: now,
      },
    ];

    for (const h of seeds) {
      this.store.set(h.id, h);
    }

    // Generate 210 additional regional listings (total 218 >= 200 items) to demonstrate
    // real-world pagination & performance optimization across Search/Explore while keeping
    // the 8 curated featured homestays ranked first.
    const regionalTemplates = [
      { city: 'Đà Lạt', area: 'Phường 10, TP. Đà Lạt', lat: 11.9404, lng: 108.4583, tag: 'Đồi thông yên bình', cat: 'cabin' as const },
      { city: 'Hội An', area: 'Cẩm Châu, TP. Hội An', lat: 15.8801, lng: 108.3485, tag: 'Gần phố cổ', cat: 'villa' as const },
      { city: 'Sa Pa', area: 'Lao Chải, Thị xã Sa Pa', lat: 22.3135, lng: 103.8742, tag: 'View ruộng bậc thang', cat: 'bungalow' as const },
      { city: 'Phú Quốc', area: 'Dương Tơ, TP. Phú Quốc', lat: 10.1725, lng: 103.9756, tag: 'Gần biển xanh', cat: 'bungalow' as const },
      { city: 'Ninh Bình', area: 'Gia Sinh, Gia Viễn, Ninh Bình', lat: 20.2896, lng: 105.8752, tag: 'Không gian đồng quê', cat: 'farmstay' as const },
      { city: 'Đà Nẵng', area: 'Ngũ Hành Sơn, Đà Nẵng', lat: 16.0175, lng: 108.2588, tag: 'Gần biển Mỹ Khê', cat: 'apartment' as const },
      { city: 'Vũng Tàu', area: 'Phường 2, TP. Vũng Tàu', lat: 10.3318, lng: 107.0815, tag: 'Cuối tuần thư giãn', cat: 'house' as const },
      { city: 'Mộc Châu', area: 'Thị trấn Nông trường Mộc Châu', lat: 20.8444, lng: 104.6778, tag: 'Giữa đồi chè xanh', cat: 'farmstay' as const },
      { city: 'Nha Trang', area: 'Vĩnh Hải, TP. Nha Trang', lat: 12.2749, lng: 109.1986, tag: 'Gió biển dịu mát', cat: 'apartment' as const },
      { city: 'Huế', area: 'Thủy Biều, TP. Huế', lat: 16.4472, lng: 107.5528, tag: 'Nhà vườn xứ Huế', cat: 'house' as const },
    ];
    const prefixes = [
      'An Yên',
      'Mộc Miên',
      'Nắng Mai',
      'Bình Minh',
      'Lá Xanh',
      'Sương Sớm',
      'Thảo Nguyên',
      'Gió Biển',
      'Cỏ Mây',
      'Hương Tràm',
    ];
    const suffixes = ['Retreat', 'Homestay', 'Villa', 'Garden House', 'Hideaway', 'Lodge', 'Corner'];

    for (let i = 1; i <= 210; i++) {
      const tpl = regionalTemplates[i % regionalTemplates.length];
      const name = `${prefixes[i % prefixes.length]} ${suffixes[i % suffixes.length]} #${i}`;
      const id = `hst_cat_${String(i).padStart(3, '0')}`;
      const pricePerNight = 550_000 + ((i * 75_000) % 1_650_000);
      const maxGuests = 2 + (i % 7);
      const bedrooms = Math.max(1, Math.ceil(maxGuests / 2));
      const rating = Math.round((4.3 + ((i * 7) % 6) * 0.1) * 10) / 10;
      const reviewCount = 4 + (i % 28);
      const jitterLat = ((i % 15) - 7) * 0.002;
      const jitterLng = ((i % 13) - 6) * 0.002;

      this.store.set(id, {
        id,
        slug: `homestay-${i}-${id}`,
        hostId: 'usr_demo_host_01',
        hostName: 'Trần Quốc Bảo',
        title: name,
        subtitle: `Không gian nghỉ dưỡng thoáng mát tại ${tpl.city}, phù hợp nhóm ${maxGuests} khách`,
        description: `${name} tọa lạc tại ${tpl.area}, thiết kế gần gũi thiên nhiên với đầy đủ tiện nghi cơ bản cho kỳ nghỉ thư giãn.`,
        city: tpl.city,
        address: `Số ${10 + i}, ${tpl.area}`,
        location: {
          lat: Number((tpl.lat + jitterLat).toFixed(4)),
          lng: Number((tpl.lng + jitterLng).toFixed(4)),
        },
        category: tpl.cat,
        pricePerNight,
        cleaningFee: 80_000 + (i % 3) * 20_000,
        maxGuests,
        bedrooms,
        bathrooms: Math.max(1, Math.min(bedrooms, 3)),
        amenities:
          i % 3 === 0
            ? ['wifi', 'pool', 'ac', 'parking']
            : i % 3 === 1
              ? ['wifi', 'kitchen', 'bbq', 'mountain_view']
              : ['wifi', 'ac', 'workspace', 'sea_view'],
        rating,
        reviewCount,
        highlightTag: tpl.tag,
        coverGradient: GRADIENTS[i % GRADIENTS.length],
        houseRules: [
          'Nhận phòng từ 14:00, trả phòng trước 12:00',
          'Giữ gìn không gian chung yên tĩnh sau 22:00',
        ],
        active: true,
        createdAt: new Date(Date.now() - i * 3600_000).toISOString(),
        updatedAt: now,
      });
    }

    this.logger.log(
      `SQLite Homestay Repository initialized with ${this.store.size} homestays (8 curated + 210 catalog)`
    );
  }
}
