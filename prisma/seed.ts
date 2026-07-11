import { DocumentRole, PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

const DEMO_PASSWORD = "demo123";
const SALT_ROUNDS = 12;

const DEMO_USERS = [
  { email: "owner@demo.com", name: "Demo Owner" },
  { email: "editor@demo.com", name: "Demo Editor" },
  { email: "viewer@demo.com", name: "Demo Viewer" },
] as const;

async function main() {
  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, SALT_ROUNDS);

  const users = await Promise.all(
    DEMO_USERS.map((user) =>
      prisma.user.upsert({
        where: { email: user.email },
        update: { name: user.name },
        create: {
          email: user.email,
          name: user.name,
          passwordHash,
        },
      }),
    ),
  );

  const owner = users.find((user) => user.email === "owner@demo.com");
  const editor = users.find((user) => user.email === "editor@demo.com");
  const viewer = users.find((user) => user.email === "viewer@demo.com");

  if (!owner || !editor || !viewer) {
    throw new Error("Failed to create demo users");
  }

  let document = await prisma.document.findFirst({
    where: {
      ownerId: owner.id,
      title: "Welcome to DocSync",
    },
  });

  if (!document) {
    document = await prisma.document.create({
      data: {
        title: "Welcome to DocSync",
        ownerId: owner.id,
      },
    });
  }

  await prisma.documentCollaborator.upsert({
    where: {
      documentId_userId: {
        documentId: document.id,
        userId: editor.id,
      },
    },
    update: { role: DocumentRole.EDITOR },
    create: {
      documentId: document.id,
      userId: editor.id,
      role: DocumentRole.EDITOR,
    },
  });

  await prisma.documentCollaborator.upsert({
    where: {
      documentId_userId: {
        documentId: document.id,
        userId: viewer.id,
      },
    },
    update: { role: DocumentRole.VIEWER },
    create: {
      documentId: document.id,
      userId: viewer.id,
      role: DocumentRole.VIEWER,
    },
  });

  console.log("Seed complete:");
  console.log("- owner@demo.com / demo123");
  console.log("- editor@demo.com / demo123");
  console.log("- viewer@demo.com / demo123");
  console.log(`- Sample document: "${document.title}"`);
}

main()
  .catch((error: unknown) => {
    console.error("Seed failed:", error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
