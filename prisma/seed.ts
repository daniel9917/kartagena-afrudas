import "dotenv/config";
import { PrismaClient } from "@prisma/client";
import { initialInventory, mockProducts } from "../src/lib/commerce/mock-data";
import { LINES, NOSOTRXS } from "../src/lib/content";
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

  for (const line of ["creacion", "cuidado"] as const) {
    const data = LINES[line];
    await prisma.homeLineSetting.upsert({
      where: { line },
      update: {},
      create: {
        line,
        description: data.description,
        tags: [...data.categories],
        imageAlt: `Imagen de ${data.title}`,
      },
    });
  }

  const serviceCount = await prisma.service.count();
  if (serviceCount === 0) {
    await prisma.service.createMany({
      data: LINES.cuidado.categories.map((title, index) => ({
        title,
        shortDescription: "Consulta disponibilidad y detalles de esta sesión por canal directo.",
        imageAlt: title,
        sortOrder: index,
      })),
    });
  }

  const teamCount = await prisma.teamMember.count();
  if (teamCount === 0) {
    await prisma.teamMember.createMany({
      data: NOSOTRXS.equipo.map((person, index) => ({
        name: person.name,
        role: person.role,
        aboutMe: person.aboutMe,
        imageAlt: `Retrato de ${person.name}`,
        sortOrder: index,
      })),
    });
  }

  await prisma.siteSetting.upsert({
    where: { key: "memoria.misionImage" },
    update: {},
    create: {
      key: "memoria.misionImage",
      imageAlt: "Arte principal de Kartagena Afrudas",
    },
  });

  console.log(`Seed listo: admin ${adminEmail}, ${mockProducts.length} productos, ${result.count} inventarios nuevos, personalización base lista.`); 
}

main()
  .catch((error) => {
    console.error("No se pudo inicializar la base de datos.", error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
