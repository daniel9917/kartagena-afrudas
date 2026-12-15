import "dotenv/config";
import { PrismaClient } from "@prisma/client";
import { initialInventory, mockProducts } from "../src/lib/commerce/mock-data";
import { hashPassword } from "./hash-password";

const prisma = new PrismaClient();

async function main() {
  const adminEmail = "admin@user.com";
  const adminPassword = "12345678";

  await prisma.user.upsert({
    where: { email: adminEmail },
    update: {},
    create: {
      email: adminEmail,
      passwordHash: hashPassword(adminPassword),
      role: "ADMIN",
    },
  });

  for (const product of mockProducts) {
    await prisma.product.upsert({
      where: { id: product.id },
      update: {},
      create: {
        id: product.id,
        slug: product.slug,
        line: product.line,
        categoryId: product.categoryId,
        name: product.name,
        description: product.description,
        materials: product.materials,
        availableColors: product.availableColors,
        priceCop: product.priceCop,
        imageUrl: product.image,
        imageAlt: product.imageAlt,
        status: product.status,
      },
    });
  }

  const result = await prisma.inventoryItem.createMany({
    data: initialInventory.map((item) => ({
      productId: item.productId,
      quantityAvailable: item.quantityAvailable,
      version: item.version,
      updatedAt: new Date(item.updatedAt),
    })),
    skipDuplicates: true,
  });

  console.log(`Seed listo: admin ${adminEmail}, ${mockProducts.length} productos, ${result.count} inventarios nuevos.`);
}

main()
  .catch((error) => {
    console.error("No se pudo inicializar la base de datos.", error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
