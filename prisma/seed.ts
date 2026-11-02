import { PrismaClient, DealStatus, ListingStatus, ReportStatus } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

const DAY = 24 * 60 * 60 * 1000;

function daysFromNow(days: number) {
  return new Date(Date.now() + days * DAY);
}

function hash(password: string) {
  return bcrypt.hashSync(password, 10);
}

async function main() {
  // Child rows first so the seed can run repeatedly against the same database.
  await prisma.review.deleteMany();
  await prisma.deal.deleteMany();
  await prisma.report.deleteMany();
  await prisma.listing.deleteMany();
  await prisma.user.deleteMany();

  const [moderator, xuanjie, kaaiman, buyer] = await Promise.all([
    prisma.user.create({
      data: {
        email: "moderator@connect.polyu.hk",
        name: "Student Moderator",
        passwordHash: hash("Moderator#1"),
        role: "MODERATOR",
      },
    }),
    prisma.user.create({
      data: {
        email: "xuanjie@connect.polyu.hk",
        name: "YIN Xuanjie",
        passwordHash: hash("Student#1"),
      },
    }),
    prisma.user.create({
      data: {
        email: "kaaiman@connect.polyu.hk",
        name: "KWAN Kai Man",
        passwordHash: hash("Student#1"),
      },
    }),
    prisma.user.create({
      data: {
        email: "buyer@connect.polyu.hk",
        name: "Chan Tai Man",
        passwordHash: hash("Student#1"),
      },
    }),
  ]);

  const labCoat = await prisma.listing.create({
    data: {
      title: "White lab coat, size M",
      description:
        "Worn for one semester of chemistry labs. Washed, no stains, all buttons intact.",
      price: 60,
      category: "Clothing",
      condition: "Good",
      zone: "Block Z Piazza",
      sellerId: xuanjie.id,
      expiresAt: daysFromNow(30),
    },
  });

  const textbook = await prisma.listing.create({
    data: {
      title: "COMP3421 Software Engineering notes + past papers",
      description: "Printed lecture notes, bound, with 2023 and 2024 past papers.",
      price: 80,
      category: "Textbooks",
      condition: "Like new",
      zone: "Paula Library Entrance",
      sellerId: kaaiman.id,
      expiresAt: daysFromNow(30),
    },
  });

  const lamp = await prisma.listing.create({
    data: {
      title: "IKEA desk lamp, warm white",
      description: "Hall furniture that did not fit in the suitcase. Bulb included.",
      price: 45,
      category: "Furniture",
      condition: "Like new",
      zone: "Student Halls Reception",
      sellerId: xuanjie.id,
      expiresAt: daysFromNow(30),
    },
  });

  const calculator = await prisma.listing.create({
    data: {
      title: "Casio FX-991EX calculator",
      description: "Allowed in exams. Battery replaced in September.",
      price: 120,
      category: "Electronics",
      condition: "Good",
      zone: "Core P Canteen",
      sellerId: kaaiman.id,
      expiresAt: daysFromNow(30),
    },
  });

  // No longer open to offers: withdrawn by the seller, taken down, and expired.
  await prisma.listing.create({
    data: {
      title: "Mini fridge (withdrawn)",
      description: "Decided to keep it after all.",
      price: 250,
      category: "Furniture",
      condition: "Good",
      zone: "Student Halls Reception",
      status: ListingStatus.WITHDRAWN,
      sellerId: xuanjie.id,
      expiresAt: daysFromNow(20),
    },
  });

  const removed = await prisma.listing.create({
    data: {
      title: "Free PDF of the whole textbook set",
      description: "Selling a scanned copy of the course textbook, all chapters.",
      price: 20,
      category: "Textbooks",
      condition: "New",
      zone: "Core A Podium",
      status: ListingStatus.REMOVED,
      sellerId: kaaiman.id,
      expiresAt: daysFromNow(10),
    },
  });

  await prisma.listing.create({
    data: {
      title: "Desk chair from hall (expired)",
      description: "Listed too late in the semester and never sold.",
      price: 100,
      category: "Furniture",
      condition: "Fair",
      zone: "Sports Ground Gate",
      status: ListingStatus.EXPIRED,
      sellerId: buyer.id,
      expiresAt: daysFromNow(-5),
    },
  });

  const completed = await prisma.deal.create({
    data: {
      listingId: labCoat.id,
      buyerId: buyer.id,
      windowStart: daysFromNow(-3),
      windowEnd: daysFromNow(-2),
      status: DealStatus.COMPLETED,
    },
  });

  await prisma.review.create({
    data: {
      dealId: completed.id,
      authorId: buyer.id,
      rating: 5,
      comment: "Exactly as described and on time at Block Z.",
    },
  });

  await prisma.deal.create({
    data: {
      listingId: textbook.id,
      buyerId: buyer.id,
      windowStart: daysFromNow(1),
      windowEnd: daysFromNow(2),
      status: DealStatus.PENDING,
    },
  });

  await prisma.deal.create({
    data: {
      listingId: calculator.id,
      buyerId: xuanjie.id,
      windowStart: daysFromNow(2),
      windowEnd: daysFromNow(3),
      status: DealStatus.ACCEPTED,
    },
  });

  await prisma.deal.create({
    data: {
      listingId: lamp.id,
      buyerId: kaaiman.id,
      windowStart: daysFromNow(-1),
      windowEnd: daysFromNow(1),
      status: DealStatus.DECLINED,
    },
  });

  await prisma.report.create({
    data: {
      listingId: removed.id,
      reporterId: buyer.id,
      reason: "This is a scanned copy of a copyrighted textbook.",
      status: ReportStatus.RESOLVED,
    },
  });

  await prisma.report.create({
    data: {
      listingId: calculator.id,
      reporterId: kaaiman.id,
      reason: "Buyer never turned up at the agreed zone.",
      status: ReportStatus.OPEN,
    },
  });

  // The one seeded review decided Xuanjie's score.
  await prisma.user.update({
    where: { id: xuanjie.id },
    data: { score: 5, scoreCount: 1 },
  });

  console.log(
    `Seeded ${await prisma.user.count()} users, ${await prisma.listing.count()} listings, ` +
      `${await prisma.deal.count()} deals, ${await prisma.report.count()} reports. ` +
      `Moderator login: ${moderator.email}`,
  );
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
