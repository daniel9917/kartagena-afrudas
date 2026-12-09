import "dotenv/config";
import { PrismaClient } from "@prisma/client";
import { initialInventory } from "../src/lib/commerce/mock-data";

const prisma = new PrismaClient();

async function main() {
  const result = await prisma.inventoryItem.createMany({
    data: initialInventory.map((item) => ({
      productId: item.productId,
      quantityAvailable: item.quantityAvailable,
      version: item.version,
      updatedAt: new Date(item.updatedAt),
    })),
    skipDuplicates: true,
  });

  console.log(
    `Inventario inicializado: ${result.count} productos nuevos de ${initialInventory.length}.`,
  );
}

main()
  .catch((error) => {
    console.error("No se pudo inicializar el inventario.", error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
