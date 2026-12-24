import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";

const connectionString = process.env.DATABASE_URL;
if (!connectionString) throw new Error("DATABASE_URL is not set.");
const adapter = new PrismaPg(connectionString);
const prisma = new PrismaClient({ adapter });

async function main() {
  const categories = ["Fasteners", "Tools", "Electrical", "Plumbing"];
  for (const name of categories) {
    await prisma.category.upsert({
      where: { name },
      update: {},
      create: { name },
    });
  }

  const supplier = await prisma.supplier.upsert({
    where: { id: 1 },
    update: {},
    create: { name: "Local Supplier", phone: "0000000000" },
  });

  const fasteners = await prisma.category.findUnique({ where: { name: "Fasteners" } });

  await prisma.product.upsert({
    where: { sku: "BOLT-001" },
    update: {},
    create: {
      sku: "BOLT-001",
      name: "Steel Bolt M8",
      categoryId: fasteners.id,
      supplierId: supplier.id,
      unit: "piece",
      costPrice: 2.5,
      sellingPrice: 5.0,
      stock: 100,
      minStock: 20,
    },
  });

  await prisma.product.upsert({
    where: { sku: "NUT-001" },
    update: {},
    create: {
      sku: "NUT-001",
      name: "Steel Nut M8",
      categoryId: fasteners.id,
      supplierId: supplier.id,
      unit: "piece",
      costPrice: 1.0,
      sellingPrice: 2.0,
      stock: 200,
      minStock: 50,
    },
  });

  await prisma.customer.upsert({
    where: { id: 1 },
    update: {},
    create: { name: "Walk-in Customer", phone: "0000000000" },
  });

  console.log("Seed complete.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
