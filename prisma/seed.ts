import { PrismaClient } from "@prisma/client";
import { makeThumb } from "../lib/images";
import bcrypt from "bcryptjs";
import { readFileSync } from "node:fs";
import path from "node:path";
import { ZONES } from "../lib/constants";

const prisma = new PrismaClient();

const PASSWORD = process.env.SEED_PASSWORD ?? "password123";
const DAY = 24 * 60 * 60 * 1000;

/** Every seeded student gets a couple of the suggested campus pickup spots. */
const SPOT_POOL = ZONES.map((z) => ({ label: z.name, lat: z.lat, lng: z.lng }));

type Seed = {
  email: string;
  name: string;
  role: "STUDENT" | "MODERATOR";
};

const USERS: Seed[] = [
  { email: "xuanjie.yin@connect.polyu.hk", name: "YIN Xuanjie", role: "STUDENT" },
  { email: "kai.man.kwan@connect.polyu.hk", name: "KWAN Kai Man", role: "STUDENT" },
  { email: "demo.student@connect.polyu.hk", name: "Demo Student", role: "STUDENT" },
  { email: "demo.seller@connect.polyu.hk", name: "Demo Seller", role: "STUDENT" },
  { email: "demo.buyer@connect.polyu.hk", name: "Demo Buyer", role: "STUDENT" },
  { email: "moderator@connect.polyu.hk", name: "Campus Moderator", role: "MODERATOR" },
];

type ListingSeed = {
  title: string;
  description: string;
  price: number;
  category: string;
  condition: string;
  /** PNG in prisma/demo-photos, without the extension. */
  photoFile: string;
};

const LISTINGS: ListingSeed[] = [
  {
    title: "Calculus: Early Transcendentals, 8th ed.",
    description: "Used for COMP1013. A few pencil notes in chapters 3–5, otherwise clean. Free study guide included.",
    price: 180, category: "textbook", condition: "good", photoFile: "calculus-textbook",
  },
  {
    title: "M1 MacBook Air 13\", 8/256",
    description: "Bought last year, battery health 92%. Comes with the original charger and a sleeve. Selling because I switched to a desktop.",
    price: 4200, category: "electronics", condition: "like-new", photoFile: "macbook-air",
  },
  {
    title: "Mini fridge for hall room",
    description: "45L, works fine, quiet at night. You need to carry it — it is heavy. Pickup only from Homantin.",
    price: 350, category: "furniture", condition: "good", photoFile: "mini-fridge",
  },
  {
    title: "Lab coat, size M",
    description: "Worn for one semester of lab sessions. Washed and ironed. No stains.",
    price: 60, category: "clothes", condition: "good", photoFile: "lab-coat",
  },
  {
    title: "Desk lamp with clamp",
    description: "Warm white LED, clamps onto a desk edge. Perfect for a hall desk.",
    price: 80, category: "furniture", condition: "like-new", photoFile: "desk-lamp",
  },
  {
    title: "Engineering Mathematics, 7th ed.",
    description: "Stroud. Cover is a bit worn, pages are intact. Good for revision.",
    price: 120, category: "textbook", condition: "fair", photoFile: "engineering-mathematics",
  },
  {
    title: "Xiaomi power bank 20000mAh",
    description: "Charges a phone about four times. One USB-C port, one USB-A.",
    price: 90, category: "electronics", condition: "good", photoFile: "power-bank",
  },
  {
    title: "Foldable chair, two of them",
    description: "Metal frame, canvas seat. Used for a semester in a study room. Selling as a pair.",
    price: 100, category: "furniture", condition: "fair", photoFile: "folding-chair",
  },
  {
    title: "Scientific calculator fx-991EX",
    description: "Allowed in exams. Works perfectly, new battery.",
    price: 110, category: "electronics", condition: "like-new", photoFile: "scientific-calculator",
  },
  {
    title: "Hoodie, PolyU red, size L",
    description: "Official PolyU hoodie, worn twice. Too big for me.",
    price: 150, category: "clothes", condition: "like-new", photoFile: "hoodie",
  },
  {
    title: "Kettle 1.5L",
    description: "Stainless steel, auto shut-off. Descaling done last month.",
    price: 70, category: "other", condition: "good", photoFile: "kettle",
  },
  {
    title: "Speaking of Chinese culture: reader",
    description: "Required for the Chinese culture course. No writing inside.",
    price: 40, category: "textbook", condition: "good", photoFile: "chinese-culture-book",
  },
];

const PHOTO_DIR = path.join(__dirname, "demo-photos");
const photoCache = new Map<string, { data: Buffer; type: string }>();

/** Reads a demo PNG once and keeps it in memory. */
function loadPhoto(slug: string) {
  let photo = photoCache.get(slug);
  if (!photo) {
    photo = { data: readFileSync(path.join(PHOTO_DIR, `${slug}.png`)), type: "image/png" };
    photoCache.set(slug, photo);
  }
  return photo;
}

async function main() {
  console.log("Seeding Campus Swap…");
  const passwordHash = await bcrypt.hash(PASSWORD, 10);

  const users = [];
  for (const u of USERS) {
    users.push(
      await prisma.user.upsert({
        where: { email: u.email },
        update: { name: u.name, passwordHash, role: u.role },
        create: { email: u.email, name: u.name, passwordHash, role: u.role },
      }),
    );
  }
  console.log(`  ${users.length} users (password: ${PASSWORD})`);

  const sellers = users.filter((u) => u.role === "STUDENT");

  for (let i = 0; i < sellers.length; i++) {
    const seller = sellers[i];
    const spots = await prisma.pickupSpot.count({ where: { userId: seller.id } });
    if (spots > 0) continue;
    await prisma.pickupSpot.createMany({
      data: [SPOT_POOL[i % SPOT_POOL.length], SPOT_POOL[(i + 2) % SPOT_POOL.length]].map((spot) => ({
        ...spot,
        userId: seller.id,
      })),
    });
  }
  console.log(`  ${sellers.length} sellers with pickup spots`);

  let created = 0;
  let photoAdded = 0;
  for (let i = 0; i < LISTINGS.length; i++) {
    const { photoFile, ...item } = LISTINGS[i];
    const photo = loadPhoto(photoFile);
    const thumb = await makeThumb(photo.data);
    const photoData = {
      photo: new Uint8Array(photo.data),
      photoType: photo.type,
      thumb: thumb.bytes,
      thumbType: thumb.type,
    };

    // Re-running the seed adds photos to the demo listings already in the database
    // without touching a photo the seller uploaded themselves.
    const existing = await prisma.listing.findFirst({
      where: { title: item.title },
      select: { id: true, photo: true },
    });
    if (existing) {
      if (!existing.photo) {
        await prisma.listing.update({ where: { id: existing.id }, data: photoData });
        photoAdded++;
      }
      continue;
    }

    await prisma.listing.create({
      data: {
        ...item,
        ...photoData,
        sellerId: sellers[i % sellers.length].id,
        createdAt: new Date(Date.now() - (i + 1) * DAY),
        expiresAt: new Date(Date.now() + 30 * DAY),
      },
    });
    created++;
  }
  console.log(`  ${created} listings created, ${photoAdded} photos added to existing listings`);

  // One demo conversation so the chat inbox is not empty on a fresh run.
  if (sellers.length >= 5) {
    const buyer = sellers[4];
    const chatListing = await prisma.listing.findFirst({
      where: { title: LISTINGS[1].title },
      select: { id: true, sellerId: true },
    });
    if (chatListing && chatListing.sellerId !== buyer.id) {
      const existingConversation = await prisma.conversation.findUnique({
        where: {
          listingId_buyerId: { listingId: chatListing.id, buyerId: buyer.id },
        },
        select: { id: true },
      });
      if (!existingConversation) {
        await prisma.conversation.create({
          data: {
            listingId: chatListing.id,
            buyerId: buyer.id,
            messages: {
              create: [
                {
                  senderId: buyer.id,
                  body: "Hi! Is the MacBook still available? Does it come with the charger?",
                  createdAt: new Date(Date.now() - 2 * 60 * 60 * 1000),
                  readAt: new Date(Date.now() - 90 * 60 * 1000),
                },
                {
                  senderId: chatListing.sellerId,
                  body: "Yes, still available. Original charger and sleeve included.",
                  createdAt: new Date(Date.now() - 80 * 60 * 1000),
                },
              ],
            },
          },
        });
        console.log("  1 demo chat with 2 messages");
      }
    }
  }

  // One completed deal + review so profiles are not empty on a fresh demo.
  const completed = await prisma.deal.findFirst({ where: { status: "COMPLETED" } });
  if (!completed && sellers.length >= 2) {
    const listing = await prisma.listing.findFirst({
      where: { sellerId: sellers[0].id },
    });
    if (listing) {
      const deal = await prisma.deal.create({
        data: {
          listingId: listing.id,
          buyerId: sellers[1].id,
          windowStart: new Date(Date.now() - 3 * DAY),
          windowEnd: new Date(Date.now() - 2 * DAY),
          note: "Met at the library entrance.",
          status: "COMPLETED",
        },
      });
      await prisma.review.create({
        data: {
          dealId: deal.id,
          authorId: sellers[1].id,
          targetId: sellers[0].id,
          rating: 5,
          comment: "Item was exactly as described, on time, easy to deal with.",
        },
      });
      await prisma.notification.create({
        data: {
          userId: sellers[0].id,
          type: "REVIEW_RECEIVED",
          message: `${sellers[1].name} rated you 5/5 for “${listing.title}”.`,
          href: `/u/${sellers[0].id}`,
          createdAt: new Date(Date.now() - 2 * DAY),
        },
      });
      await prisma.user.update({
        where: { id: sellers[0].id },
        data: { score: 5, scoreCount: 1 },
      });
      await prisma.listing.update({
        where: { id: listing.id },
        data: { status: "SOLD" },
      });
      console.log("  1 completed deal + review");
    }
  }

  console.log("Done.");
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
