-- CreateEnum
CREATE TYPE "UserRole" AS ENUM ('ADMIN', 'MOD');

-- CreateEnum
CREATE TYPE "ProductStatus" AS ENUM ('active', 'draft', 'archived');

-- CreateTable
CREATE TABLE "User" (
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "passwordHash" TEXT NOT NULL,
    "role" "UserRole" NOT NULL,
    "createdById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Session" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "tokenHash" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Session_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Product" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "line" TEXT NOT NULL DEFAULT 'creacion',
    "categoryId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "materials" TEXT[],
    "availableColors" JSONB NOT NULL,
    "priceCop" INTEGER NOT NULL,
    "imageUrl" TEXT,
    "imageAlt" TEXT NOT NULL,
    "status" "ProductStatus" NOT NULL DEFAULT 'active',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Product_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");

-- CreateIndex
CREATE UNIQUE INDEX "Session_tokenHash_key" ON "Session"("tokenHash");

-- CreateIndex
CREATE INDEX "Session_userId_idx" ON "Session"("userId");

-- CreateIndex
CREATE INDEX "Session_expiresAt_idx" ON "Session"("expiresAt");

-- CreateIndex
CREATE UNIQUE INDEX "Product_slug_key" ON "Product"("slug");

-- CreateIndex
CREATE INDEX "Product_line_status_idx" ON "Product"("line", "status");

-- CreateIndex
CREATE INDEX "Product_categoryId_idx" ON "Product"("categoryId");

-- CreateIndex
CREATE INDEX "OrderItem_productId_idx" ON "OrderItem"("productId");

-- AddForeignKey
ALTER TABLE "User" ADD CONSTRAINT "User_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Session" ADD CONSTRAINT "Session_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Backfill products from known catalog IDs so existing inventory rows satisfy the FK.
INSERT INTO "Product" ("id","slug","line","categoryId","name","description","materials","availableColors","priceCop","imageUrl","imageAlt","status","createdAt","updatedAt")
VALUES
('ka-cre-001','mochila-tejida-sabana','creacion','bolsos-mochilas','Mochila tejida Sabana','Mochila de hombro tejida a mano con tirantes reforzados y cierre de botón.',ARRAY['Algodón','Cuerina vegana','Botón de coco'],'[{"name":"Terracota","hex":"#b55a2a"},{"name":"Crema","hex":"#f3e3d0"},{"name":"Espresso","hex":"#3b2313"}]'::jsonb,185000,NULL,'Mochila tejida Sabana','active',CURRENT_TIMESTAMP,CURRENT_TIMESTAMP),
('ka-cre-002','bolso-crochet-ancora','creacion','bolsos-mochilas','Bolso crochet Ancora','Bolso de crochet con base firme, forro interior y asa trenzada.',ARRAY['Hilo de algodón','Forro de lino','Cuerina vegana'],'[{"name":"Ocre","hex":"#d49a3a"},{"name":"Verde salvia","hex":"#c7cebe"}]'::jsonb,142000,NULL,'Bolso crochet Ancora','active',CURRENT_TIMESTAMP,CURRENT_TIMESTAMP),
('ka-cre-003','chaqueta-tejida-raiz','creacion','ropa-tejida','Chaqueta tejida Raíz','Chaqueta ligera de punto con calado abierto y terminaciones manuales.',ARRAY['Algodón reciclado','Lino'],'[{"name":"Crema","hex":"#f3e3d0"},{"name":"Terracota","hex":"#b55a2a"}]'::jsonb,320000,NULL,'Chaqueta tejida Raíz','active',CURRENT_TIMESTAMP,CURRENT_TIMESTAMP),
('ka-cre-004','top-punto-caribe','creacion','ropa-tejida','Top de punto Caribe','Top de punto elástico con espalda abierta y lazo ajustable.',ARRAY['Algodón','Elástano'],'[{"name":"Azul profundo","hex":"#28435d"},{"name":"Coral","hex":"#d66a4b"},{"name":"Negro","hex":"#211a16"}]'::jsonb,118000,NULL,'Top de punto Caribe','active',CURRENT_TIMESTAMP,CURRENT_TIMESTAMP),
('ka-cre-005','cinturon-macrame-onda','creacion','accesorios','Cinturón macramé Onda','Cinturón anudado a mano con broche metálico y ajuste sin tallaje fijo.',ARRAY['Cuerda de algodón','Broche de latón'],'[{"name":"Natural","hex":"#d8c4a6"},{"name":"Espresso","hex":"#3b2313"}]'::jsonb,76000,NULL,'Cinturón macramé Onda','active',CURRENT_TIMESTAMP,CURRENT_TIMESTAMP),
('ka-cre-006','arete-tejido-solar','creacion','accesorios','Arete tejido Solar','Par de aretes ligeros tejidos en mini crochet con cierre hipoalergénico.',ARRAY['Hilo de algodón','Cierre hipoalergénico'],'[{"name":"Amarillo","hex":"#e0aa3a"},{"name":"Terracota","hex":"#b55a2a"},{"name":"Crema","hex":"#f3e3d0"}]'::jsonb,48000,NULL,'Arete tejido Solar','active',CURRENT_TIMESTAMP,CURRENT_TIMESTAMP),
('ka-cre-007','turbante-trenzado-mar','creacion','turbantes','Turbante trenzado Mar','Turbante tejido con caída suave y detalle frontal inspirado en las trenzas.',ARRAY['Viscosa','Algodón'],'[{"name":"Azul profundo","hex":"#28435d"},{"name":"Crema","hex":"#f3e3d0"},{"name":"Verde salvia","hex":"#c7cebe"}]'::jsonb,92000,NULL,'Turbante trenzado Mar','active',CURRENT_TIMESTAMP,CURRENT_TIMESTAMP),
('ka-cre-008','turbante-tejido-duna','creacion','turbantes','Turbante tejido Duna','Turbante de punto elástico con textura irregular y terminación cosida a mano.',ARRAY['Algodón','Modal'],'[{"name":"Arena","hex":"#c2a47f"},{"name":"Espresso","hex":"#3b2313"}]'::jsonb,88000,NULL,'Turbante tejido Duna','active',CURRENT_TIMESTAMP,CURRENT_TIMESTAMP),
('ka-cre-009','mantel-macrame-raices','creacion','piezas-decorativas','Mantel macramé Raíces','Mantel decorativo de macramé con flecos largos y patrón geométrico.',ARRAY['Algodón','Flecos de yute'],'[{"name":"Natural","hex":"#d8c4a6"},{"name":"Crema","hex":"#f3e3d0"}]'::jsonb,265000,NULL,'Mantel macramé Raíces','active',CURRENT_TIMESTAMP,CURRENT_TIMESTAMP),
('ka-cre-010','panel-textil-memoria','creacion','piezas-decorativas','Panel textil Memoria','Panel textil para pared trenzado a mano con soporte de madera.',ARRAY['Hilo de algodón','Madera de guayacán'],'[{"name":"Terracota","hex":"#b55a2a"},{"name":"Ocre","hex":"#d49a3a"},{"name":"Verde salvia","hex":"#c7cebe"}]'::jsonb,310000,NULL,'Panel textil Memoria','active',CURRENT_TIMESTAMP,CURRENT_TIMESTAMP),
('ka-cre-011','bolsa-crochet-flor','creacion','crochet-macramer','Bolsa crochet Flor','Bolsa pequeña de crochet con motivo floral y asa larga tejida.',ARRAY['Hilo de algodón','Forro de satén'],'[{"name":"Coral","hex":"#d66a4b"},{"name":"Amarillo","hex":"#e0aa3a"},{"name":"Crema","hex":"#f3e3d0"}]'::jsonb,98000,NULL,'Bolsa crochet Flor','active',CURRENT_TIMESTAMP,CURRENT_TIMESTAMP),
('ka-cre-012','tapiz-macrame-marea','creacion','crochet-macramer','Tapiz macramé Marea','Tapiz de macramé con nudos en capas y varilla de madera natural.',ARRAY['Cuerda de algodón','Madera de pino'],'[{"name":"Natural","hex":"#d8c4a6"},{"name":"Azul profundo","hex":"#28435d"}]'::jsonb,235000,NULL,'Tapiz macramé Marea','active',CURRENT_TIMESTAMP,CURRENT_TIMESTAMP)
ON CONFLICT ("id") DO NOTHING;

-- Ensure any pre-existing inventory rows have a product record before FK.
INSERT INTO "Product" ("id","slug","line","categoryId","name","description","materials","availableColors","priceCop","imageUrl","imageAlt","status","createdAt","updatedAt")
SELECT i."productId", i."productId", 'creacion', 'bolsos-mochilas', i."productId", 'Producto migrado automáticamente.', ARRAY[]::TEXT[], '[]'::jsonb, 0, NULL, i."productId", 'draft', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
FROM "InventoryItem" i
LEFT JOIN "Product" p ON p."id" = i."productId"
WHERE p."id" IS NULL;

-- AddForeignKey
ALTER TABLE "InventoryItem" ADD CONSTRAINT "InventoryItem_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product"("id") ON DELETE CASCADE ON UPDATE CASCADE;
